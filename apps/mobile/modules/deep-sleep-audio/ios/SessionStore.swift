import CryptoKit
import Foundation
import Security

/// App-private storage for one device: encrypted audio chunks (format-compatible with Android:
/// "DSA1" + 12-byte nonce + ciphertext + 16-byte tag, AES-256-GCM, AAD "<session>:<chunk>"),
/// a manifest, and sound-event metadata. Not thread-safe: use from the capture queue.
final class SessionStore {
  static let sessionIdPattern = try! NSRegularExpression(pattern: "^[A-Za-z0-9_-]{1,80}$")
  static let eventIdPattern = try! NSRegularExpression(pattern: "^[A-Za-z0-9_-]{1,100}$")
  private static let magic = Data([0x44, 0x53, 0x41, 0x31])
  private static let keyService = "com.smilekisan.deepsleep.audio"
  private static let keyAccount = "chunk-key-v1"

  struct StoreError: Error, CustomStringConvertible {
    let description: String
  }

  static func isValid(sessionId: String) -> Bool {
    sessionIdPattern.firstMatch(in: sessionId, range: NSRange(sessionId.startIndex..., in: sessionId)) != nil
  }

  private let root: URL

  init() throws {
    let support = try FileManager.default.url(
      for: .applicationSupportDirectory, in: .userDomainMask, appropriateFor: nil, create: true)
    var directory = support.appendingPathComponent("sleep-audio", isDirectory: true)
    try FileManager.default.createDirectory(
      at: directory, withIntermediateDirectories: true,
      attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
    var values = URLResourceValues()
    values.isExcludedFromBackup = true  // Overnight audio must not be copied into iCloud/iTunes backups.
    try directory.setResourceValues(values)
    root = directory
  }

  func directory(for sessionId: String) throws -> URL {
    guard Self.isValid(sessionId: sessionId) else { throw StoreError(description: "Invalid session identifier.") }
    let url = root.appendingPathComponent(sessionId, isDirectory: true)
    guard url.standardizedFileURL.path.hasPrefix(root.standardizedFileURL.path + "/") else {
      throw StoreError(description: "Refusing to access outside the audio storage directory.")
    }
    return url
  }

  private func ensureDirectory(for sessionId: String) throws -> URL {
    let url = try directory(for: sessionId)
    try FileManager.default.createDirectory(
      at: url, withIntermediateDirectories: true,
      attributes: [.protectionKey: FileProtectionType.completeUntilFirstUserAuthentication])
    return url
  }

  // MARK: Key

  /// Key is readable after the first unlock so overnight writes work while the screen is locked.
  private func chunkKey() throws -> SymmetricKey {
    let query: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: Self.keyService,
      kSecAttrAccount as String: Self.keyAccount,
      kSecReturnData as String: true,
    ]
    var item: CFTypeRef?
    let status = SecItemCopyMatching(query as CFDictionary, &item)
    if status == errSecSuccess, let data = item as? Data, data.count == 32 { return SymmetricKey(data: data) }
    guard status == errSecItemNotFound else { throw StoreError(description: "Keychain read failed (\(status)).") }
    let key = SymmetricKey(size: .bits256)
    let data = key.withUnsafeBytes { Data($0) }
    let add: [String: Any] = [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: Self.keyService,
      kSecAttrAccount as String: Self.keyAccount,
      kSecAttrAccessible as String: kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly,
      kSecValueData as String: data,
    ]
    let addStatus = SecItemAdd(add as CFDictionary, nil)
    guard addStatus == errSecSuccess else { throw StoreError(description: "Keychain write failed (\(addStatus)).") }
    return key
  }

  // MARK: Chunks

  func writeChunk(sessionId: String, index: Int, pcm: Data, seconds: Int, committedAtUtc: String) throws {
    let directory = try ensureDirectory(for: sessionId)
    let aad = Data("\(sessionId):\(index)".utf8)
    let sealed = try AES.GCM.seal(pcm, using: try chunkKey(), nonce: AES.GCM.Nonce(), authenticating: aad)
    var file = Self.magic
    file.append(contentsOf: sealed.nonce)
    file.append(sealed.ciphertext)
    file.append(sealed.tag)
    let name = String(format: "chunk-%06d.dsa", index)
    let target = directory.appendingPathComponent(name)
    guard !FileManager.default.fileExists(atPath: target.path) else {
      throw StoreError(description: "Refusing to overwrite an existing encrypted chunk.")
    }
    try file.write(to: target, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    var manifest = try readJSONArray(directory.appendingPathComponent("manifest.json"))
    manifest.append([
      "file": name, "seconds": seconds, "bytes": pcm.count,
      "committedAtUtc": committedAtUtc, "format": "pcm_s16le_16000_mono_aesgcm_v1",
    ])
    try writeJSONArray(manifest, to: directory.appendingPathComponent("manifest.json"))
  }

  // MARK: Events

  func appendEvent(sessionId: String, _ event: [String: Any]) throws {
    let file = try ensureDirectory(for: sessionId).appendingPathComponent("events.json")
    var events = try readJSONArray(file)
    events.append(event)
    try writeJSONArray(events, to: file)
  }

  func readEvents(sessionId: String) throws -> [[String: Any]] {
    let file = try directory(for: sessionId).appendingPathComponent("events.json")
    return try readJSONArray(file)
  }

  func updateReview(sessionId: String, eventId: String, state: String) throws -> [[String: Any]] {
    guard Self.eventIdPattern.firstMatch(in: eventId, range: NSRange(eventId.startIndex..., in: eventId)) != nil else {
      throw StoreError(description: "Invalid event identifier.")
    }
    guard ["confirmed", "dismissed", "uncertain"].contains(state) else { throw StoreError(description: "Invalid review state.") }
    let file = try directory(for: sessionId).appendingPathComponent("events.json")
    var events = try readJSONArray(file)
    guard let index = events.firstIndex(where: { ($0["id"] as? String) == eventId }) else {
      throw StoreError(description: "The sound-event candidate was not found.")
    }
    events[index]["reviewState"] = state
    try writeJSONArray(events, to: file)
    return events
  }

  /// Returns false if anything remained after deletion.
  func deleteSession(_ sessionId: String) throws -> Bool {
    let url = try directory(for: sessionId)
    guard FileManager.default.fileExists(atPath: url.path) else { return true }
    try FileManager.default.removeItem(at: url)
    return !FileManager.default.fileExists(atPath: url.path)
  }

  /// Removes only encrypted audio (chunks, manifest) and keeps the event timeline.
  /// Returns false if any audio file remained.
  func deleteSessionAudio(_ sessionId: String) throws -> Bool {
    let url = try directory(for: sessionId)
    guard FileManager.default.fileExists(atPath: url.path) else { return true }
    let names = try FileManager.default.contentsOfDirectory(atPath: url.path)
    for name in names where name.hasPrefix("chunk-") || name == "manifest.json" || name == "manifest.json.tmp" {
      try FileManager.default.removeItem(at: url.appendingPathComponent(name))
    }
    let remaining = try FileManager.default.contentsOfDirectory(atPath: url.path)
    return !remaining.contains { $0.hasPrefix("chunk-") || $0 == "manifest.json" }
  }

  // MARK: JSON helpers

  private func readJSONArray(_ url: URL) throws -> [[String: Any]] {
    guard FileManager.default.fileExists(atPath: url.path) else { return [] }
    guard let value = try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [[String: Any]] else {
      throw StoreError(description: "\(url.lastPathComponent) is not a JSON array.")
    }
    return value
  }

  private func writeJSONArray(_ value: [[String: Any]], to url: URL) throws {
    let data = try JSONSerialization.data(withJSONObject: value)
    try data.write(to: url, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
  }
}
