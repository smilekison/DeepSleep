import AVFoundation
import Foundation

/// iOS-owned microphone lifecycle. Mirrors the Android service contract: PCM never reaches
/// JavaScript; audio is converted to 16 kHz mono, classified on-device, optionally persisted as
/// encrypted ten-second chunks, and state is exposed as a snapshot dictionary.
///
/// Threading: every mutable field is touched only on `queue`. The tap callback does a bounded
/// format conversion and hands the samples to `queue`; if processing falls behind, samples are
/// dropped and counted as a gap rather than blocking the audio thread.
final class CaptureController {
  static let shared = CaptureController()

  private enum Status: String {
    case idle, preparing, recording, paused, interrupted, finalising, completed, failed
  }

  private static let sampleRate = 16_000.0
  private static let chunkSamples = 16_000 * 10
  private static let maxBacklogBuffers = 64  // ~ 64 x 85 ms of audio
  private static let defaultsSuite = "deepsleep_native_capture"

  private let queue = DispatchQueue(label: "com.smilekisan.deepsleep.capture", qos: .userInitiated)
  private let defaults = UserDefaults(suiteName: CaptureController.defaultsSuite) ?? .standard
  /// Distinguishes this process from a previous one, so a persisted "recording" state left by a
  /// terminated app is reported as interrupted instead of being trusted.
  private let processToken = UUID().uuidString

  private var status: Status = .idle
  private var reason: String?
  private var sessionId: String?
  private var startedAt: Date?
  private var lastCommittedAtUtc: String?
  private var capturedSamples = 0
  private var gapCount = 0
  private var chunkIndex = 0
  private var chunk = Data()
  private var window = [Float]()
  private var windowEndSamples = 0

  private var engine: AVAudioEngine?
  private var converter: AVAudioConverter?
  private let outputFormat = AVAudioFormat(commonFormat: .pcmFormatInt16, sampleRate: 16_000, channels: 1, interleaved: true)!
  private var backlog = 0
  private let backlogLock = NSLock()

  private var classifier: YamnetClassifier?
  private var detectionStatus = "unavailable"
  private var detectionReason: String? = "Sound analysis has not started."
  private var tracker = SoundEventTracker()
  private var gate: SnoreResponseGate?
  private var store: SessionStore?
  private var persistAudio = false

  private var responseEnabled = false
  private var responseSettings = SnoreResponseSettings.defaults
  private let responsePlayer = ResponsePlayer()
  private var observers: [NSObjectProtocol] = []

  private init() {
    responseEnabled = defaults.bool(forKey: "snoreResponseEnabled")
    if let json = defaults.string(forKey: "snoreResponseSettings"),
      let settings = try? JSONDecoder().decode(SnoreResponseSettings.self, from: Data(json.utf8)),
      let valid = try? settings.validated()
    {
      responseSettings = valid
    }
  }

  // MARK: Public API (called from the Expo module on arbitrary threads)

  func snapshot() -> [String: Any?] {
    queue.sync { snapshotLocked() }
  }

  func setResponseEnabled(_ enabled: Bool) {
    queue.sync {
      responseEnabled = enabled
      defaults.set(enabled, forKey: "snoreResponseEnabled")
      rebuildGateIfActive()
    }
  }

  func setResponseSettings(json: String) throws {
    let settings = try JSONDecoder().decode(SnoreResponseSettings.self, from: Data(json.utf8)).validated()
    queue.sync {
      responseSettings = settings
      defaults.set(json, forKey: "snoreResponseSettings")
      rebuildGateIfActive()
    }
  }

  /// Audible/haptic test. If a session is recording, the response goes through the same path
  /// (and is recorded on the timeline as a test); otherwise a short standalone playback session is used.
  func testResponse(json: String?) throws -> [String: Any] {
    var settings = responseSettings
    if let json, !json.isEmpty {
      settings = try JSONDecoder().decode(SnoreResponseSettings.self, from: Data(json.utf8)).validated()
    }
    settings.durationSeconds = min(settings.durationSeconds, 5)
    if settings.mode == .detectionOnly { return ["started": false, "detail": "Detection-only mode has no response to test."] }
    let active = queue.sync { status == .recording }
    if !active {
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
      try session.setActive(true)
    }
    let outcome = responsePlayer.start(settings: settings) { [weak self] in
      guard let self else { return }
      self.queue.async {
        if self.status != .recording { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
      }
    }
    switch outcome {
    case .started(let ambient, let vibration):
      return ["started": true, "ambient": ambient, "vibration": vibration]
    case .skipped(let why):
      if !active { try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation) }
      return ["started": false, "detail": why]
    }
  }

  func start(sessionId requested: String, consentVersion: String, saveAudio: Bool) throws {
    try queue.sync {
      guard SessionStore.isValid(sessionId: requested) else { throw CaptureError("Invalid session identifier.") }
      guard !consentVersion.isEmpty else { throw CaptureError("A recording consent version is required.") }
      if status == .recording || status == .paused || status == .preparing || status == .interrupted {
        if sessionId == requested { return }
        throw CaptureError("A different native session is already active.")
      }
      guard Self.microphoneGranted() else { throw CaptureError("Microphone permission is required.") }

      sessionId = requested
      startedAt = Date()
      lastCommittedAtUtc = nil
      capturedSamples = 0
      lastPersistedSamples = 0
      gapCount = 0
      chunkIndex = 0
      chunk.removeAll(keepingCapacity: true)
      window.removeAll(keepingCapacity: true)
      windowEndSamples = 0
      tracker = SoundEventTracker()
      persistAudio = saveAudio
      reason = nil
      setStatus(.preparing)

      do {
        store = try SessionStore()
        prepareClassifier()
        rebuildGateIfActive(forceActive: true)
        try configureSession()
        try startEngine()
        installObservers()
        setStatus(.recording)
      } catch {
        teardownEngine()
        removeObservers()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
        reason = "\(error)"
        setStatus(.failed)
        throw error
      }
    }
  }

  func pause() throws {
    try queue.sync {
      guard status == .recording else { throw CaptureError("Only a recording session can be paused.") }
      responsePlayer.stop()
      flush(final: true)
      teardownEngine()
      gate?.resetConfirmation()
      setStatus(.paused)
    }
  }

  func resume() throws {
    try queue.sync {
      guard status == .paused || status == .interrupted else { throw CaptureError("There is no paused session to resume.") }
      do {
        try configureSession()
        try startEngine()
        if status == .interrupted { gapCount += 1 }
        reason = nil
        setStatus(.recording)
      } catch {
        reason = "Unable to resume microphone capture: \(error)"
        setStatus(.interrupted)
        throw error
      }
    }
  }

  func stop() {
    queue.sync {
      guard status != .idle, status != .completed, status != .failed else { return }
      setStatus(.finalising)
      responsePlayer.stop()
      flush(final: true)
      teardownEngine()
      removeObservers()
      classifier = nil
      gate = nil
      try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
      setStatus(.completed)
    }
  }

  func soundEvents(sessionId: String) throws -> [[String: Any]] {
    try queue.sync { try (store ?? SessionStore()).readEvents(sessionId: sessionId) }
  }

  func updateReview(sessionId: String, eventId: String, state: String) throws -> [[String: Any]] {
    try queue.sync { try (store ?? SessionStore()).updateReview(sessionId: sessionId, eventId: eventId, state: state) }
  }

  func deleteSessionAudio(_ id: String) throws {
    try queue.sync {
      if sessionId == id, [.recording, .paused, .preparing, .finalising, .interrupted].contains(status) {
        throw CaptureError("Stop this session before deleting its audio.")
      }
      guard try (store ?? SessionStore()).deleteSessionAudio(id) else {
        throw CaptureError("Unable to delete all encrypted audio chunks for this session.")
      }
    }
  }

  func deleteSession(_ id: String) throws {
    try queue.sync {
      if sessionId == id, [.recording, .paused, .preparing, .finalising, .interrupted].contains(status) {
        throw CaptureError("Stop this session before deleting its audio.")
      }
      guard try (store ?? SessionStore()).deleteSession(id) else {
        throw CaptureError("Unable to delete all encrypted audio chunks for this session.")
      }
    }
  }

  func capabilities() -> [String: Any] {
    let vibration = ResponsePlayer.vibrationSupport()
    return [
      "platform": "ios",
      "detection": queue.sync { detectionStatus },
      "detectionReason": queue.sync { detectionReason } as Any,
      "vibrationSupported": vibration.supported,
      "vibrationReason": vibration.reason as Any,
      // Deliberately not claimed: requires physical-device validation (docs/DEVICE-TESTING-PLAN.md).
      "vibrationWhileBackgrounded": false,
      "ambientResponse": true,
      "backgroundMonitoring": "requires_device_validation",
    ]
  }

  // MARK: Session and engine (call on `queue`)

  private func configureSession() throws {
    let session = AVAudioSession.sharedInstance()
    // playAndRecord lets the response play while the microphone keeps capturing. Without
    // .defaultToSpeaker, output would go to the quiet earpiece receiver.
    try session.setCategory(.playAndRecord, mode: .default, options: [.defaultToSpeaker, .mixWithOthers])
    try session.setPreferredSampleRate(Self.sampleRate)
    try session.setActive(true)
    if let builtIn = session.availableInputs?.first(where: { $0.portType == .builtInMic }) {
      try? session.setPreferredInput(builtIn)  // Bedside capture should use the phone, not a headset mic.
    }
  }

  private func startEngine() throws {
    teardownEngine()
    let engine = AVAudioEngine()
    let input = engine.inputNode
    let format = input.outputFormat(forBus: 0)
    guard format.sampleRate > 0, format.channelCount > 0 else {
      throw CaptureError("The microphone is unavailable (no input format).")
    }
    guard let converter = AVAudioConverter(from: format, to: outputFormat) else {
      throw CaptureError("The device does not support the required microphone format.")
    }
    self.converter = converter
    input.installTap(onBus: 0, bufferSize: 4096, format: format) { [weak self] buffer, _ in
      self?.handleTap(buffer)
    }
    engine.prepare()
    try engine.start()
    self.engine = engine
  }

  private func teardownEngine() {
    if let engine {
      engine.inputNode.removeTap(onBus: 0)
      engine.stop()
    }
    engine = nil
    converter = nil
    backlogLock.lock(); backlog = 0; backlogLock.unlock()
  }

  /// Audio thread: convert only, then hand off.
  private func handleTap(_ buffer: AVAudioPCMBuffer) {
    backlogLock.lock()
    let overloaded = backlog >= Self.maxBacklogBuffers
    if !overloaded { backlog += 1 }
    backlogLock.unlock()
    if overloaded {
      queue.async { [weak self] in self?.gapCount += 1 }
      return
    }
    guard let converter else { return }
    let ratio = Self.sampleRate / buffer.format.sampleRate
    let capacity = AVAudioFrameCount(Double(buffer.frameLength) * ratio) + 32
    guard let out = AVAudioPCMBuffer(pcmFormat: outputFormat, frameCapacity: capacity) else { return }
    var supplied = false
    var error: NSError?
    converter.convert(to: out, error: &error) { _, inputStatus in
      if supplied { inputStatus.pointee = .noDataNow; return nil }
      supplied = true
      inputStatus.pointee = .haveData
      return buffer
    }
    guard error == nil, out.frameLength > 0, let channel = out.int16ChannelData?[0] else {
      backlogLock.lock(); backlog -= 1; backlogLock.unlock()
      return
    }
    let samples = Array(UnsafeBufferPointer(start: channel, count: Int(out.frameLength)))
    queue.async { [weak self] in
      guard let self else { return }
      self.backlogLock.lock(); self.backlog -= 1; self.backlogLock.unlock()
      guard self.status == .recording else { return }
      self.process(samples)
    }
  }

  private func process(_ samples: [Int16]) {
    capturedSamples += samples.count
    if persistAudio {
      samples.withUnsafeBufferPointer { chunk.append(contentsOf: UnsafeRawBufferPointer($0)) }
      if chunk.count >= Self.chunkSamples * 2 { flush(final: false) }
    } else {
      lastCommittedAtUtc = Self.iso(Date())
    }
    guard classifier != nil else { return }
    for sample in samples {
      window.append(Float(sample) / 32768.0)
      if window.count == YamnetClassifier.windowSamples {
        classifyWindow()
        window.removeAll(keepingCapacity: true)
      }
    }
    // Persist about every 5 s of audio (not every buffer) to keep storage writes and battery use low.
    if capturedSamples - lastPersistedSamples >= Int(Self.sampleRate) * 5 {
      lastPersistedSamples = capturedSamples
      persistSnapshot()
    }
  }

  private var lastPersistedSamples = 0

  private func classifyWindow() {
    guard let classifier, let sessionId else { return }
    let nowMs = Int64(Date().timeIntervalSince1970 * 1000)
    do {
      let result = try classifier.classify(window)
      for event in tracker.accept(endMs: nowMs, snoring: result.snoring, environmental: result.environmental) {
        record(event, sessionId: sessionId)
      }
      let minute = Calendar.current.component(.hour, from: Date()) * 60 + Calendar.current.component(.minute, from: Date())
      let reason = gate?.observe(atMs: nowMs, snoreScore: result.snoring, sessionActive: status == .recording, minuteOfDay: minute)
      if reason == .respond { triggerResponse(sessionId: sessionId, atMs: nowMs, score: result.snoring) }
    } catch {
      self.classifier = nil
      detectionStatus = "unavailable"
      detectionReason = "On-device sound classification stopped unexpectedly: \(error)"
      defaults.set(detectionStatus, forKey: "detectionStatus")
      defaults.set(detectionReason, forKey: "detectionReason")
    }
  }

  private func triggerResponse(sessionId: String, atMs: Int64, score: Double) {
    let settings = responseSettings
    // Playback is started off the capture queue so it can never delay microphone processing.
    DispatchQueue.global(qos: .userInitiated).async { [weak self] in
      guard let self else { return }
      let outcome = self.responsePlayer.start(settings: settings) { [weak self] in
        self?.queue.async { self?.recordResponse(sessionId: sessionId, atMs: Int64(Date().timeIntervalSince1970 * 1000), phase: "ended", detail: nil, mode: settings.mode, score: score) }
      }
      self.queue.async {
        // A stop or pause may have raced with playback start; honour it immediately.
        guard self.status == .recording else { self.responsePlayer.stop(); return }
        switch outcome {
        case .started(let ambient, let vibration):
          self.recordResponse(sessionId: sessionId, atMs: atMs, phase: "started", detail: "ambient=\(ambient) vibration=\(vibration)", mode: settings.mode, score: score)
        case .skipped(let why):
          self.recordResponse(sessionId: sessionId, atMs: atMs, phase: "skipped", detail: why, mode: settings.mode, score: score)
        }
      }
    }
  }

  private func record(_ event: DetectedSoundEvent, sessionId: String) {
    try? store?.appendEvent(sessionId: sessionId, [
      "id": event.id, "type": event.type, "label": event.label,
      "startedAtUtc": Self.iso(Date(timeIntervalSince1970: Double(event.startedAtMs) / 1000)),
      "endedAtUtc": Self.iso(Date(timeIntervalSince1970: Double(event.endedAtMs) / 1000)),
      "durationMs": event.durationMs, "score": event.score,
      "detector": "yamnet-audioset", "detectorVersion": "yamnet-1",
      "coverage": event.coverage, "reviewState": "unreviewed",
    ])
  }

  private var responseSequence = 0
  private func recordResponse(sessionId: String, atMs: Int64, phase: String, detail: String?, mode: SnoreResponseMode, score: Double) {
    responseSequence += 1
    let at = Self.iso(Date(timeIntervalSince1970: Double(atMs) / 1000))
    var entry: [String: Any] = [
      "id": "response-\(responseSequence)", "type": "snore_response", "label": "\(mode.rawValue):\(phase)",
      "startedAtUtc": at, "endedAtUtc": at, "durationMs": 0, "score": score,
      "detector": "deepsleep-response", "detectorVersion": "1", "reviewState": "unreviewed",
    ]
    if let detail { entry["detail"] = detail }
    try? store?.appendEvent(sessionId: sessionId, entry)
  }

  /// Write the pending PCM as one encrypted chunk (only when the user enabled audio retention).
  private func flush(final: Bool) {
    if final, classifier != nil { for event in tracker.finish() { if let id = sessionId { record(event, sessionId: id) } } }
    guard persistAudio, !chunk.isEmpty, let sessionId, let store else { chunk.removeAll(keepingCapacity: true); persistSnapshot(); return }
    let seconds = chunk.count / Int(Self.sampleRate * 2)
    let committed = Self.iso(Date())
    do {
      try store.writeChunk(sessionId: sessionId, index: chunkIndex, pcm: chunk, seconds: seconds, committedAtUtc: committed)
      chunkIndex += 1
      lastCommittedAtUtc = committed
    } catch {
      reason = "Unable to commit audio data: \(error)"
      responsePlayer.stop()
      teardownEngine()
      setStatus(.failed)
    }
    chunk.removeAll(keepingCapacity: true)
    persistSnapshot()
  }

  private func prepareClassifier() {
    classifier = nil
    let bundle = Bundle(for: CaptureController.self)
    guard let resources = bundle.url(forResource: "DeepSleepAudioModel", withExtension: "bundle"),
      let model = Bundle(url: resources)?.url(forResource: "yamnet", withExtension: "tflite")
    else {
      detectionStatus = "unavailable"
      detectionReason = "The sound-analysis model is missing from this build. Recording is continuing, but snore detection is unavailable."
      persistDetection()
      return
    }
    do {
      classifier = try YamnetClassifier(modelURL: model)
      detectionStatus = "ready"
      detectionReason = nil
    } catch {
      detectionStatus = "unavailable"
      detectionReason = "Sound analysis could not start. Recording is continuing, but snore detection is unavailable."
    }
    persistDetection()
  }

  private func rebuildGateIfActive(forceActive: Bool = false) {
    guard forceActive || status == .recording || status == .paused || status == .preparing else { return }
    gate = SnoreResponseGate(settings: responseSettings, enabled: responseEnabled)
  }

  // MARK: Interruptions and route changes

  private func installObservers() {
    removeObservers()
    let center = NotificationCenter.default
    let session = AVAudioSession.sharedInstance()
    observers.append(center.addObserver(forName: AVAudioSession.interruptionNotification, object: session, queue: nil) { [weak self] note in
      self?.queue.async { self?.handleInterruption(note) }
    })
    observers.append(center.addObserver(forName: AVAudioSession.routeChangeNotification, object: session, queue: nil) { [weak self] note in
      self?.queue.async { self?.handleRouteChange(note) }
    })
    observers.append(center.addObserver(forName: .AVAudioEngineConfigurationChange, object: nil, queue: nil) { [weak self] _ in
      self?.queue.async { self?.handleConfigurationChange() }
    })
    observers.append(center.addObserver(forName: AVAudioSession.mediaServicesWereResetNotification, object: session, queue: nil) { [weak self] _ in
      self?.queue.async { self?.handleConfigurationChange() }
    })
  }

  private func removeObservers() {
    observers.forEach(NotificationCenter.default.removeObserver)
    observers.removeAll()
  }

  private func handleInterruption(_ note: Notification) {
    guard let raw = note.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt,
      let type = AVAudioSession.InterruptionType(rawValue: raw)
    else { return }
    switch type {
    case .began:
      guard status == .recording else { return }
      responsePlayer.stop()
      flush(final: true)
      teardownEngine()
      gate?.resetConfirmation()
      reason = "Microphone capture was interrupted by a call, alarm or another app."
      setStatus(.interrupted)
    case .ended:
      guard status == .interrupted else { return }
      let options = AVAudioSession.InterruptionOptions(rawValue: (note.userInfo?[AVAudioSessionInterruptionOptionKey] as? UInt) ?? 0)
      guard options.contains(.shouldResume) else {
        reason = "Another app is still using audio. Open DeepSleep and tap Resume to continue monitoring."
        persistSnapshot()
        return
      }
      do {
        try configureSession()
        try startEngine()
        gapCount += 1
        reason = nil
        setStatus(.recording)
      } catch {
        reason = "Monitoring could not restart after the interruption: \(error)"
        persistSnapshot()
      }
    @unknown default:
      break
    }
  }

  private func handleRouteChange(_ note: Notification) {
    guard status == .recording else { return }
    let session = AVAudioSession.sharedInstance()
    if let builtIn = session.availableInputs?.first(where: { $0.portType == .builtInMic }),
      session.currentRoute.inputs.first?.portType != .builtInMic
    {
      try? session.setPreferredInput(builtIn)
    }
    if engine?.isRunning != true { handleConfigurationChange() }
  }

  /// Hardware format or media services changed: rebuild the tap, counting the gap.
  private func handleConfigurationChange() {
    guard status == .recording else { return }
    do {
      try configureSession()
      try startEngine()
      gapCount += 1
    } catch {
      teardownEngine()
      reason = "Microphone capture stopped after an audio route change: \(error)"
      setStatus(.interrupted)
    }
  }

  // MARK: State persistence

  private func setStatus(_ new: Status) {
    status = new
    persistSnapshot()
  }

  private func persistSnapshot() {
    defaults.set(status.rawValue, forKey: "status")
    defaults.set(sessionId, forKey: "sessionId")
    defaults.set(startedAt.map(Self.iso), forKey: "startedAtUtc")
    defaults.set(lastCommittedAtUtc, forKey: "lastCommittedAudioAtUtc")
    defaults.set(capturedSamples / Int(Self.sampleRate), forKey: "capturedSeconds")
    defaults.set(gapCount, forKey: "gapCount")
    defaults.set(reason, forKey: "reason")
    defaults.set(processToken, forKey: "processToken")
  }

  private func persistDetection() {
    defaults.set(detectionStatus, forKey: "detectionStatus")
    defaults.set(detectionReason, forKey: "detectionReason")
  }

  private func snapshotLocked() -> [String: Any?] {
    var current = status.rawValue
    var why = reason
    // A previous process died mid-session (force-quit, crash, jetsam, reboot): do not trust the stale state.
    if status == .idle, let stored = defaults.string(forKey: "status"),
      ["preparing", "recording", "paused", "finalising", "interrupted"].contains(stored),
      defaults.string(forKey: "processToken") != processToken
    {
      current = "interrupted"
      why = "DeepSleep was closed or restarted while monitoring. Audio between then and now was not captured."
    }
    let persistedAudio = status == .idle && current == "interrupted"
    return [
      "status": current,
      "sessionId": persistedAudio ? defaults.string(forKey: "sessionId") : sessionId,
      "startedAtUtc": persistedAudio ? defaults.string(forKey: "startedAtUtc") : startedAt.map(Self.iso),
      "lastCommittedAudioAtUtc": persistedAudio ? defaults.string(forKey: "lastCommittedAudioAtUtc") : lastCommittedAtUtc,
      "capturedSeconds": persistedAudio ? defaults.integer(forKey: "capturedSeconds") : capturedSamples / Int(Self.sampleRate),
      "gapCount": persistedAudio ? defaults.integer(forKey: "gapCount") : gapCount,
      "reason": why,
      "detectionStatus": detectionStatus == "ready" || status != .idle ? detectionStatus : (defaults.string(forKey: "detectionStatus") ?? "unavailable"),
      "detectionReason": detectionReason,
    ]
  }

  // MARK: Helpers

  struct CaptureError: Error, CustomStringConvertible {
    let description: String
    init(_ description: String) { self.description = description }
  }

  private static func microphoneGranted() -> Bool {
    if #available(iOS 17.0, *) { return AVAudioApplication.shared.recordPermission == .granted }
    return AVAudioSession.sharedInstance().recordPermission == .granted
  }

  private static let isoFormatter: ISO8601DateFormatter = {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter
  }()

  private static func iso(_ date: Date) -> String {
    isoFormatter.string(from: date)
  }
}
