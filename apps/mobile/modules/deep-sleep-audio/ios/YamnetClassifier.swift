import Foundation
import TensorFlowLite

/// Offline YAMNet classifier using the TensorFlow Lite interpreter. Same model file as Android
/// (SHA-256 verified at prebuild). Input: 15,600 float samples in [-1, 1] at 16 kHz (975 ms).
/// Not thread-safe: call from one serial queue.
final class YamnetClassifier {
  static let windowSamples = 15_600
  static let modelName = "yamnet.tflite"

  struct Result {
    let snoring: Double
    let environmental: [(label: String, score: Double)]
  }

  struct ClassifierError: Error, CustomStringConvertible {
    let description: String
  }

  private let interpreter: Interpreter
  private let labels: [String]
  private let snoringIndex: Int
  private let environmentalIndices: [(label: String, index: Int)]

  init(modelURL: URL) throws {
    var options = Interpreter.Options()
    options.threadCount = 1  // Battery-conscious: one inference per ~1 s window.
    interpreter = try Interpreter(modelPath: modelURL.path, options: options)
    try interpreter.allocateTensors()

    let input = try interpreter.input(at: 0)
    guard input.dataType == .float32, input.shape.dimensions.reduce(1, *) == Self.windowSamples else {
      throw ClassifierError(description: "Unexpected YAMNet input tensor \(input.shape.dimensions).")
    }
    labels = try ModelLabels.read(from: modelURL)
    let output = try interpreter.output(at: 0)
    guard output.dataType == .float32, output.shape.dimensions.reduce(1, *) == labels.count else {
      throw ClassifierError(description: "YAMNet output size does not match its label list.")
    }
    guard let snoring = labels.firstIndex(where: { $0.caseInsensitiveCompare("Snoring") == .orderedSame }) else {
      throw ClassifierError(description: "The model has no Snoring class.")
    }
    snoringIndex = snoring
    environmentalIndices = labels.enumerated()
      .filter { SoundEventTracker.environmentalLabels.contains($0.element) }
      .map { (label: $0.element, index: $0.offset) }
  }

  /// `samples` must contain exactly `windowSamples` values.
  func classify(_ samples: [Float]) throws -> Result {
    guard samples.count == Self.windowSamples else { throw ClassifierError(description: "Wrong window length.") }
    try interpreter.copy(samples.withUnsafeBufferPointer { Data(buffer: $0) }, toInputAt: 0)
    try interpreter.invoke()
    let data = try interpreter.output(at: 0).data
    let scores = data.withUnsafeBytes { Array($0.bindMemory(to: Float.self)) }
    guard scores.count == labels.count else { throw ClassifierError(description: "Unexpected output length.") }
    return Result(
      snoring: Double(scores[snoringIndex]),
      environmental: environmentalIndices.map { (label: $0.label, score: Double(scores[$0.index])) })
  }
}
