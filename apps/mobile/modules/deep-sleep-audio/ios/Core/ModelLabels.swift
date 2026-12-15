import Foundation

/// Reads the class-label list that TensorFlow Lite Metadata appends to a `.tflite` file as a ZIP archive.
/// The bundled YAMNet model stores `yamnet_label_list.txt` uncompressed (521 labels; "Snoring" is index 38).
/// Reading labels from the model avoids hard-coding a class index that could silently drift from the model.
enum ModelLabels {
  struct LabelError: Error, CustomStringConvertible {
    let description: String
  }

  static func read(from url: URL) throws -> [String] {
    let data = try Data(contentsOf: url, options: .mappedIfSafe)
    return try read(from: data)
  }

  static func read(from data: Data) throws -> [String] {
    func u16(_ o: Int) -> Int { Int(data[o]) | Int(data[o + 1]) << 8 }
    func u32(_ o: Int) -> Int { u16(o) | u16(o + 2) << 16 }

    // End-of-central-directory record: signature PK\x05\x06, at most 64 KiB + 22 bytes from the end.
    guard data.count >= 22 else { throw LabelError(description: "Model file is too small.") }
    var eocd = -1
    var offset = data.count - 22
    let lowest = max(0, data.count - 22 - 65_535)
    while offset >= lowest {
      if data[offset] == 0x50, data[offset + 1] == 0x4b, data[offset + 2] == 0x05, data[offset + 3] == 0x06 {
        eocd = offset
        break
      }
      offset -= 1
    }
    guard eocd >= 0 else { throw LabelError(description: "Model has no embedded label archive.") }

    let entryCount = u16(eocd + 10)
    let directorySize = u32(eocd + 12)
    let directoryOffset = u32(eocd + 16)
    // The archive is appended to the flatbuffer, so offsets are relative to where it begins.
    let prefix = eocd - directorySize - directoryOffset
    guard prefix >= 0 else { throw LabelError(description: "Model label archive is malformed.") }

    var cursor = directoryOffset + prefix
    for _ in 0..<entryCount {
      guard cursor + 46 <= data.count, u32(cursor) == 0x0201_4b50 else {
        throw LabelError(description: "Model label archive directory is malformed.")
      }
      let method = u16(cursor + 10)
      let size = u32(cursor + 20)
      let nameLength = u16(cursor + 28)
      let extraLength = u16(cursor + 30)
      let commentLength = u16(cursor + 32)
      let localOffset = u32(cursor + 42) + prefix
      let nameEnd = cursor + 46 + nameLength
      guard nameEnd <= data.count else { throw LabelError(description: "Model label archive is truncated.") }
      let name = String(decoding: data[(cursor + 46)..<nameEnd], as: UTF8.self)
      if name.hasSuffix(".txt") {
        guard method == 0 else { throw LabelError(description: "Compressed label files are not supported.") }
        guard localOffset + 30 <= data.count, u32(localOffset) == 0x0403_4b50 else {
          throw LabelError(description: "Model label entry is malformed.")
        }
        let start = localOffset + 30 + u16(localOffset + 26) + u16(localOffset + 28)
        guard start + size <= data.count else { throw LabelError(description: "Model label entry is truncated.") }
        let text = String(decoding: data[start..<(start + size)], as: UTF8.self)
        var labels = text.split(separator: "\n", omittingEmptySubsequences: false).map { $0.trimmingCharacters(in: .whitespacesAndNewlines) }
        while labels.last?.isEmpty == true { labels.removeLast() }
        return labels
      }
      cursor = nameEnd + extraLength + commentLength
    }
    throw LabelError(description: "Model has no embedded label list.")
  }
}
