import XCTest

@testable import DeepSleepCore

final class SnoreResponseGateTests: XCTestCase {
  private struct Vectors: Decodable {
    struct Case: Decodable {
      let name: String
      let enabled: Bool
      let settings: SnoreResponseSettings
      let windows: [Window]
      let expected: [String]
    }
    let cases: [Case]
  }

  /// JSON tuple: [atMs, snoreScore, sessionActive, minuteOfDay].
  private struct Window: Decodable {
    let atMs: Int64
    let score: Double
    let active: Bool
    let minute: Int
    init(from decoder: Decoder) throws {
      var c = try decoder.unkeyedContainer()
      atMs = try c.decode(Int64.self)
      score = try c.decode(Double.self)
      active = try c.decode(Bool.self)
      minute = try c.decode(Int.self)
    }
  }

  /// The shared vectors file lives in the domain package so TypeScript, Kotlin and Swift agree.
  func testSharedConformanceVectors() throws {
    // Tests/ -> ios/ -> deep-sleep-audio/ -> modules/ -> mobile/ -> apps/ -> repository root.
    var root = URL(fileURLWithPath: #filePath)
    for _ in 0..<7 { root.deleteLastPathComponent() }
    let url = root.appendingPathComponent("packages/domain/src/detection/snore-response.vectors.json")
    let vectors = try JSONDecoder().decode(Vectors.self, from: Data(contentsOf: url))
    XCTAssertFalse(vectors.cases.isEmpty)
    for testCase in vectors.cases {
      let gate = SnoreResponseGate(settings: try testCase.settings.validated(), enabled: testCase.enabled)
      let reasons = testCase.windows.map {
        gate.observe(atMs: $0.atMs, snoreScore: $0.score, sessionActive: $0.active, minuteOfDay: $0.minute).rawValue
      }
      XCTAssertEqual(reasons, testCase.expected, testCase.name)
    }
  }

  func testQuietHoursWrapMidnight() {
    let quiet = QuietHours(enabled: true, startMinute: 1380, endMinute: 360)
    XCTAssertTrue(quiet.contains(minuteOfDay: 1400))
    XCTAssertTrue(quiet.contains(minuteOfDay: 100))
    XCTAssertFalse(quiet.contains(minuteOfDay: 360))
  }

  func testSettingsRejectOutOfRangeValues() {
    var settings = SnoreResponseSettings.defaults
    settings.minConfidence = 0.01
    XCTAssertThrowsError(try settings.validated())
  }
}

final class SoundEventTrackerTests: XCTestCase {
  func testSingleSnoringWindowIsDiscardedButTwoAreReported() {
    let single = SoundEventTracker()
    _ = single.accept(endMs: 1_000, snoring: 0.9, environmental: [])
    XCTAssertTrue(single.finish().isEmpty)

    let double = SoundEventTracker()
    _ = double.accept(endMs: 1_000, snoring: 0.9, environmental: [])
    _ = double.accept(endMs: 1_975, snoring: 0.7, environmental: [])
    let events = double.finish()
    XCTAssertEqual(events.count, 1)
    XCTAssertEqual(events.first?.type, "snoring_candidate")
    XCTAssertEqual(events.first?.score ?? 0, 0.8, accuracy: 0.0001)
  }

  func testEventSurvivesOneMissingWindowThenCloses() {
    let tracker = SoundEventTracker()
    _ = tracker.accept(endMs: 1_000, snoring: 0.9, environmental: [])
    _ = tracker.accept(endMs: 1_975, snoring: 0.9, environmental: [])
    XCTAssertTrue(tracker.accept(endMs: 2_950, snoring: 0, environmental: []).isEmpty)
    XCTAssertEqual(tracker.accept(endMs: 3_925, snoring: 0, environmental: []).count, 1)
  }
}
