import AVFoundation
import CoreHaptics
import UIKit

/// Plays the anti-snore response. Owns a *separate* AVAudioEngine from capture so starting or
/// stopping playback can never stall or restart the microphone engine; both share the app's
/// AVAudioSession (.playAndRecord). `stop()` is immediate and safe from any queue.
final class ResponsePlayer {
  enum Outcome: Equatable {
    case started(ambient: Bool, vibration: Bool)
    case skipped(String)
  }

  struct VibrationSupport {
    let supported: Bool
    let reason: String?
  }

  private let lock = NSLock()
  private var engine: AVAudioEngine?
  private var node: AVAudioPlayerNode?
  private var haptics: CHHapticEngine?
  private var hapticPlayer: CHHapticPatternPlayer?
  private var endTimer: DispatchSourceTimer?
  private var generation = 0
  /// Updated from main-thread notifications; CoreHaptics is not relied on while backgrounded.
  private var appIsActive = true
  private var observers: [NSObjectProtocol] = []

  init() {
    let center = NotificationCenter.default
    observers.append(center.addObserver(forName: UIApplication.didBecomeActiveNotification, object: nil, queue: nil) { [weak self] _ in
      self?.setActive(true)
    })
    observers.append(center.addObserver(forName: UIApplication.didEnterBackgroundNotification, object: nil, queue: nil) { [weak self] _ in
      self?.setActive(false)
    })
    DispatchQueue.main.async { [weak self] in
      self?.setActive(UIApplication.shared.applicationState == .active)
    }
  }

  deinit {
    observers.forEach(NotificationCenter.default.removeObserver)
    stop()
  }

  private func setActive(_ value: Bool) {
    lock.lock(); appIsActive = value; lock.unlock()
  }

  static func vibrationSupport() -> VibrationSupport {
    guard CHHapticEngine.capabilitiesForHardware().supportsHaptics else {
      return VibrationSupport(supported: false, reason: "This device does not support Core Haptics (for example iPad or older iPhone).")
    }
    return VibrationSupport(supported: true, reason: nil)
  }

  var isPlaying: Bool {
    lock.lock(); defer { lock.unlock() }
    return node?.isPlaying == true || hapticPlayer != nil
  }

  /// Start a response. Returns what was actually started so the timeline never overstates it.
  func start(settings: SnoreResponseSettings, onFinished: @escaping () -> Void) -> Outcome {
    stop()
    lock.lock()
    generation += 1
    let current = generation
    let foreground = appIsActive
    lock.unlock()

    var ambient = false
    var vibration = false
    var skipped: [String] = []

    if settings.mode.usesAmbient {
      if startAmbient(intensity: settings.intensity, seconds: settings.durationSeconds) { ambient = true }
      else { skipped.append("ambient sound could not start") }
    }
    if settings.mode.usesVibration {
      if !foreground {
        // CoreHaptics engines are stopped by the system when the app is not active; do not pretend otherwise.
        skipped.append("vibration is not available while the app is in the background or the screen is locked")
      } else if startVibration(intensity: settings.intensity, seconds: settings.durationSeconds) { vibration = true }
      else { skipped.append("vibration is unsupported or failed on this device") }
    }
    guard ambient || vibration else { return .skipped(skipped.joined(separator: "; ")) }

    let timer = DispatchSource.makeTimerSource(queue: DispatchQueue.global(qos: .utility))
    timer.schedule(deadline: .now() + .seconds(settings.durationSeconds))
    timer.setEventHandler { [weak self] in
      guard let self else { return }
      self.lock.lock(); let stale = self.generation != current; self.lock.unlock()
      if stale { return }
      self.stop()
      onFinished()
    }
    lock.lock(); endTimer = timer; lock.unlock()
    timer.resume()
    return .started(ambient: ambient, vibration: vibration)
  }

  /// Immediate stop; idempotent.
  func stop() {
    lock.lock()
    generation += 1
    let timer = endTimer; endTimer = nil
    let node = self.node; self.node = nil
    let engine = self.engine; self.engine = nil
    let hapticPlayer = self.hapticPlayer; self.hapticPlayer = nil
    let haptics = self.haptics; self.haptics = nil
    lock.unlock()
    timer?.cancel()
    try? hapticPlayer?.stop(atTime: CHHapticTimeImmediate)
    haptics?.stop(completionHandler: nil)
    node?.stop()
    engine?.stop()
  }

  // MARK: Ambient

  private func startAmbient(intensity: Double, seconds: Int) -> Bool {
    let sampleRate = 22_050.0
    guard let format = AVAudioFormat(standardFormatWithSampleRate: sampleRate, channels: 1),
      let buffer = Self.brownNoise(format: format, seconds: 4)
    else { return false }
    let engine = AVAudioEngine()
    let node = AVAudioPlayerNode()
    engine.attach(node)
    engine.connect(node, to: engine.mainMixerNode, format: format)
    // Soft ceiling: the cue is intentionally quiet (user's device volume still applies).
    node.volume = Float(min(1, max(0.05, intensity)) * 0.6)
    do {
      try engine.start()
    } catch {
      return false
    }
    node.scheduleBuffer(buffer, at: nil, options: .loops, completionHandler: nil)
    node.play()
    lock.lock(); self.engine = engine; self.node = node; lock.unlock()
    return true
  }

  /// Brown (red) noise, low-passed by integration, with short edge fades so the loop seam is inaudible.
  private static func brownNoise(format: AVAudioFormat, seconds: Int) -> AVAudioPCMBuffer? {
    let frames = AVAudioFrameCount(format.sampleRate * Double(seconds))
    guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames),
      let channel = buffer.floatChannelData?[0]
    else { return nil }
    buffer.frameLength = frames
    var last: Float = 0
    var peak: Float = 0.0001
    for i in 0..<Int(frames) {
      let white = Float.random(in: -1...1)
      last = (last + 0.02 * white) / 1.02
      channel[i] = last
      peak = max(peak, abs(last))
    }
    let fade = Int(format.sampleRate * 0.02)
    for i in 0..<Int(frames) {
      var gain = 0.8 / peak
      if i < fade { gain *= Float(i) / Float(fade) }
      if i >= Int(frames) - fade { gain *= Float(Int(frames) - i) / Float(fade) }
      channel[i] *= gain
    }
    return buffer
  }

  // MARK: Vibration

  private func startVibration(intensity: Double, seconds: Int) -> Bool {
    guard Self.vibrationSupport().supported else { return false }
    do {
      let engine = try CHHapticEngine()
      engine.isAutoShutdownEnabled = true
      try engine.start()
      // Gentle repeating pulses rather than one long buzz; capped so the pattern stays small.
      let pulses = min(max(seconds / 2, 1), 20)
      let events = (0..<pulses).map { index in
        CHHapticEvent(
          eventType: .hapticContinuous,
          parameters: [
            CHHapticEventParameter(parameterID: .hapticIntensity, value: Float(min(1, max(0.1, intensity)))),
            CHHapticEventParameter(parameterID: .hapticSharpness, value: 0.2),
          ],
          relativeTime: TimeInterval(index) * 2.0, duration: 0.6)
      }
      let pattern = try CHHapticPattern(events: events, parameters: [])
      let player = try engine.makePlayer(with: pattern)
      try player.start(atTime: CHHapticTimeImmediate)
      lock.lock(); self.haptics = engine; self.hapticPlayer = player; lock.unlock()
      return true
    } catch {
      return false
    }
  }
}
