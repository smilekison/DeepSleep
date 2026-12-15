import ExpoModulesCore

/// Expo bridge for the iOS capture controller. Same function names and shapes as the Android module,
/// plus capability reporting and response settings. No PCM crosses this boundary.
public class DeepSleepAudioModule: Module {
  public func definition() -> ModuleDefinition {
    Name("DeepSleepAudio")

    AsyncFunction("getSnapshot") { () -> [String: Any] in
      Self.bridge(CaptureController.shared.snapshot())
    }

    AsyncFunction("getCapabilities") { () -> [String: Any] in
      CaptureController.shared.capabilities()
    }

    AsyncFunction("start") { (sessionId: String, consentVersion: String) in
      // Raw audio is not persisted unless the user opts in; opt-in wiring lives in setAudioRetention.
      try CaptureController.shared.start(
        sessionId: sessionId, consentVersion: consentVersion, saveAudio: Self.saveAudio)
    }

    AsyncFunction("pause") { try CaptureController.shared.pause() }
    AsyncFunction("resume") { try CaptureController.shared.resume() }
    AsyncFunction("stop") { CaptureController.shared.stop() }

    AsyncFunction("setAudioRetention") { (enabled: Bool) in
      Self.saveAudio = enabled
    }

    AsyncFunction("setSnoreResponseEnabled") { (enabled: Bool) in
      CaptureController.shared.setResponseEnabled(enabled)
    }

    AsyncFunction("setSnoreResponseSettings") { (json: String) in
      try CaptureController.shared.setResponseSettings(json: json)
    }

    AsyncFunction("testSnoreResponse") { (json: String?) -> [String: Any] in
      try CaptureController.shared.testResponse(json: json)
    }

    AsyncFunction("getSoundEvents") { (sessionId: String) -> [[String: Any]] in
      try CaptureController.shared.soundEvents(sessionId: sessionId)
    }

    AsyncFunction("updateSoundEventReview") { (sessionId: String, eventId: String, reviewState: String) -> [[String: Any]] in
      try CaptureController.shared.updateReview(sessionId: sessionId, eventId: eventId, state: reviewState)
    }

    AsyncFunction("deleteSessionAudio") { (sessionId: String) in
      try CaptureController.shared.deleteSessionAudio(sessionId)
    }

    AsyncFunction("deleteSession") { (sessionId: String) in
      try CaptureController.shared.deleteSession(sessionId)
    }
  }

  private static var saveAudio = false

  /// Optionals become NSNull so JavaScript receives explicit nulls.
  private static func bridge(_ value: [String: Any?]) -> [String: Any] {
    value.mapValues { $0 ?? NSNull() }
  }
}
