import Foundation

// Swift port of packages/domain/src/detection/snore-response.ts.
// Behaviour is pinned by packages/domain/src/detection/snore-response.vectors.json
// (see Tests/SnoreResponseGateTests.swift). Change both together.

enum SnoreResponseMode: String, Codable {
  case vibration
  case ambient
  case vibrationAndAmbient = "vibration_and_ambient"
  case detectionOnly = "detection_only"

  var usesVibration: Bool { self == .vibration || self == .vibrationAndAmbient }
  var usesAmbient: Bool { self == .ambient || self == .vibrationAndAmbient }
}

struct QuietHours: Codable, Equatable {
  var enabled: Bool = false
  var startMinute: Int = 7 * 60
  var endMinute: Int = 22 * 60

  func contains(minuteOfDay: Int) -> Bool {
    guard enabled else { return false }
    if startMinute == endMinute { return true }
    return startMinute < endMinute
      ? (minuteOfDay >= startMinute && minuteOfDay < endMinute)
      : (minuteOfDay >= startMinute || minuteOfDay < endMinute)
  }
}

struct SnoreResponseSettings: Codable, Equatable {
  var mode: SnoreResponseMode = .ambient
  var intensity: Double = 0.3
  var durationSeconds: Int = 20
  var minConfidence: Double = 0.35
  var consecutiveWindows: Int = 2
  var cooldownSeconds: Int = 600
  var maxResponsesPerSession: Int = 8
  var quietHours = QuietHours()

  static let defaults = SnoreResponseSettings()

  init() {}

  /// Missing keys take the same defaults as the TypeScript parser.
  init(from decoder: Decoder) throws {
    let c = try decoder.container(keyedBy: CodingKeys.self)
    let d = SnoreResponseSettings.defaults
    mode = try c.decodeIfPresent(SnoreResponseMode.self, forKey: .mode) ?? d.mode
    intensity = try c.decodeIfPresent(Double.self, forKey: .intensity) ?? d.intensity
    durationSeconds = try c.decodeIfPresent(Int.self, forKey: .durationSeconds) ?? d.durationSeconds
    minConfidence = try c.decodeIfPresent(Double.self, forKey: .minConfidence) ?? d.minConfidence
    consecutiveWindows = try c.decodeIfPresent(Int.self, forKey: .consecutiveWindows) ?? d.consecutiveWindows
    cooldownSeconds = try c.decodeIfPresent(Int.self, forKey: .cooldownSeconds) ?? d.cooldownSeconds
    maxResponsesPerSession = try c.decodeIfPresent(Int.self, forKey: .maxResponsesPerSession) ?? d.maxResponsesPerSession
    quietHours = try c.decodeIfPresent(QuietHours.self, forKey: .quietHours) ?? d.quietHours
  }

  struct ValidationError: Error, CustomStringConvertible {
    let description: String
  }

  /// Same ranges as `parseSnoreResponseSettings`; throws instead of clamping.
  func validated() throws -> SnoreResponseSettings {
    func check(_ ok: Bool, _ name: String) throws {
      if !ok { throw ValidationError(description: "\(name) is outside its permitted range.") }
    }
    try check(intensity >= 0.1 && intensity <= 1, "intensity")
    try check(durationSeconds >= 5 && durationSeconds <= 120, "durationSeconds")
    try check(minConfidence >= 0.2 && minConfidence <= 0.95, "minConfidence")
    try check(consecutiveWindows >= 1 && consecutiveWindows <= 6, "consecutiveWindows")
    try check(cooldownSeconds >= 30 && cooldownSeconds <= 3600, "cooldownSeconds")
    try check(maxResponsesPerSession >= 1 && maxResponsesPerSession <= 50, "maxResponsesPerSession")
    try check((0...1439).contains(quietHours.startMinute) && (0...1439).contains(quietHours.endMinute), "quietHours")
    return self
  }
}

enum SnoreResponseReason: String {
  case respond
  case disabled
  case detectionOnly = "detection_only"
  case sessionInactive = "session_inactive"
  case belowThreshold = "below_threshold"
  case confirming
  case quietHours = "quiet_hours"
  case responseActive = "response_active"
  case cooldown
  case maxResponses = "max_responses"
}

/// Evaluated once per classified window. Not thread-safe: call from one serial queue.
final class SnoreResponseGate {
  private let settings: SnoreResponseSettings
  private let enabled: Bool
  private var consecutive = 0
  private var lastResponseAtMs: Int64?
  private var responseEndsAtMs: Int64 = 0
  private(set) var responseCount = 0

  init(settings: SnoreResponseSettings, enabled: Bool) {
    self.settings = settings
    self.enabled = enabled
  }

  func resetConfirmation() { consecutive = 0 }

  func observe(atMs: Int64, snoreScore: Double, sessionActive: Bool, minuteOfDay: Int) -> SnoreResponseReason {
    guard sessionActive else { consecutive = 0; return .sessionInactive }
    guard snoreScore >= settings.minConfidence else { consecutive = 0; return .belowThreshold }
    consecutive += 1
    guard consecutive >= settings.consecutiveWindows else { return .confirming }
    guard enabled else { return .disabled }
    guard settings.mode != .detectionOnly else { return .detectionOnly }
    guard !settings.quietHours.contains(minuteOfDay: minuteOfDay) else { return .quietHours }
    guard atMs >= responseEndsAtMs else { return .responseActive }
    if let last = lastResponseAtMs, atMs - last < Int64(settings.cooldownSeconds) * 1000 { return .cooldown }
    guard responseCount < settings.maxResponsesPerSession else { return .maxResponses }
    responseCount += 1
    lastResponseAtMs = atMs
    responseEndsAtMs = atMs + Int64(settings.durationSeconds) * 1000
    consecutive = 0
    return .respond
  }
}
