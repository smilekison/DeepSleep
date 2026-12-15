import Foundation

struct DetectedSoundEvent: Equatable {
  let id: String
  let type: String  // "snoring_candidate" | "environmental_sound_candidate"
  let label: String
  let startedAtMs: Int64
  let endedAtMs: Int64
  let score: Double
  /// Fraction of the event's span covered by classified windows, 0-1.
  let coverage: Double

  var durationMs: Int64 { max(0, endedAtMs - startedAtMs) }
}

/// Turns per-window classifier scores into debounced events. Port of the temporal logic in
/// the Android YamnetSoundEventDetector (same thresholds, so both platforms report alike).
/// Scores are model outputs, not calibrated or medical probabilities. Not thread-safe.
final class SoundEventTracker {
  static let windowMs: Int64 = 975
  static let snoringThreshold = 0.25
  static let environmentalThreshold = 0.50
  static let minSnoreWindows = 2
  static let minEnvironmentWindows = 1
  static let maxMissingWindows = 2
  static let maxEnvironmentalPerWindow = 1

  static let environmentalLabels: Set<String> = [
    "Speech", "Conversation", "Music", "Dog", "Bark", "Cat", "Door", "Doorbell",
    "Alarm", "Siren", "Rain", "Wind", "Thunder", "Vehicle", "Car", "Traffic noise, roadway noise",
    "Walk, footsteps", "Cough", "Wheeze", "Breathing", "Gasp", "Snort", "Baby cry, infant cry",
    "Knock", "Glass", "Fire", "Water", "Applause", "Laughter", "Crying, sobbing",
  ]

  private struct Active {
    let type: String
    let label: String
    let startedAtMs: Int64
    var endedAtMs: Int64
    var windows: Int
    var scoreTotal: Double
    var missing = 0
  }

  private var active: [String: Active] = [:]
  private var activeOrder: [String] = []
  private var sequence = 0

  /// - Parameters:
  ///   - endMs: wall-clock end of the classified window.
  ///   - snoring: score for the "Snoring" class.
  ///   - environmental: candidate (label, score) pairs, already restricted to `environmentalLabels`.
  func accept(endMs: Int64, snoring: Double, environmental: [(label: String, score: Double)]) -> [DetectedSoundEvent] {
    var current: [String: (type: String, score: Double)] = [:]
    var order: [String] = []
    if snoring >= Self.snoringThreshold {
      current["Snoring"] = ("snoring_candidate", snoring)
      order.append("Snoring")
    }
    environmental
      .filter { Self.environmentalLabels.contains($0.label) && $0.score >= Self.environmentalThreshold }
      .sorted { $0.score > $1.score }
      .prefix(Self.maxEnvironmentalPerWindow)
      .forEach { candidate in
        if current[candidate.label] == nil {
          current[candidate.label] = ("environmental_sound_candidate", candidate.score)
          order.append(candidate.label)
        }
      }

    var completed: [DetectedSoundEvent] = []
    for key in activeOrder {
      guard var event = active[key] else { continue }
      if let hit = current[key] {
        event.endedAtMs = endMs
        event.windows += 1
        event.scoreTotal += hit.score
        event.missing = 0
        active[key] = event
      } else {
        event.missing += 1
        active[key] = event
        if event.missing >= Self.maxMissingWindows, let closed = close(key) { completed.append(closed) }
      }
    }
    for label in order where active[label] == nil {
      let hit = current[label]!
      active[label] = Active(
        type: hit.type, label: label, startedAtMs: endMs - Self.windowMs, endedAtMs: endMs, windows: 1, scoreTotal: hit.score)
      activeOrder.append(label)
    }
    return completed
  }

  func finish() -> [DetectedSoundEvent] {
    activeOrder.compactMap { close($0) }
  }

  private func close(_ key: String) -> DetectedSoundEvent? {
    guard let event = active.removeValue(forKey: key) else { return nil }
    activeOrder.removeAll { $0 == key }
    let minimum = event.type == "snoring_candidate" ? Self.minSnoreWindows : Self.minEnvironmentWindows
    let duration = max(0, event.endedAtMs - event.startedAtMs)
    guard event.windows >= minimum, duration >= Int64(minimum) * Self.windowMs else { return nil }
    sequence += 1
    let covered = Double(event.windows) * Double(Self.windowMs)
    return DetectedSoundEvent(
      id: "event-\(sequence)", type: event.type, label: event.label,
      startedAtMs: event.startedAtMs, endedAtMs: event.endedAtMs,
      score: min(1, max(0, event.scoreTotal / Double(event.windows))),
      coverage: duration > 0 ? min(1, covered / Double(duration)) : 0)
  }
}
