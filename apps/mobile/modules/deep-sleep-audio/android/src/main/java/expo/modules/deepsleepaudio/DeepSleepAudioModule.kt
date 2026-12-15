package expo.modules.deepsleepaudio

import android.content.Intent
import android.os.Build
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class DeepSleepAudioModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DeepSleepAudio")

    AsyncFunction("getSnapshot") {
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.snapshot(context)
    }

    AsyncFunction("start") { sessionId: String, consentVersion: String ->
      require(sessionId.isNotBlank()) { "A session identifier is required." }
      require(consentVersion.isNotBlank()) { "A recording consent version is required." }
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      check(context.checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) == android.content.pm.PackageManager.PERMISSION_GRANTED) {
        "Microphone permission is required."
      }
      val intent = Intent(context, DeepSleepAudioService::class.java).apply {
        action = DeepSleepAudioService.ACTION_START
        putExtra(DeepSleepAudioService.EXTRA_SESSION_ID, sessionId)
        putExtra(DeepSleepAudioService.EXTRA_CONSENT_VERSION, consentVersion)
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent) else context.startService(intent)
      awaitServiceState("recording")
    }

    AsyncFunction("pause") {
      command(DeepSleepAudioService.ACTION_PAUSE)
      awaitServiceState("paused")
    }
    AsyncFunction("resume") {
      command(DeepSleepAudioService.ACTION_RESUME)
      awaitServiceState("recording")
    }
    AsyncFunction("stop") {
      val status = currentStatus()
      if (status != "idle" && status != "completed" && status != "failed" && status != "interrupted") {
        command(DeepSleepAudioService.ACTION_STOP)
        awaitServiceState("completed")
      }
    }
    AsyncFunction("updateSoundEventReview") { sessionId: String, eventId: String, reviewState: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.updateSoundEventReview(context, sessionId, eventId, reviewState)
    }

    AsyncFunction("setSnoreResponseEnabled") { enabled: Boolean ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.setSnoreResponseEnabled(context, enabled)
    }

    AsyncFunction("setAudioRetention") { enabled: Boolean ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.setAudioRetention(context, enabled)
    }

    AsyncFunction("setSnoreResponseSettings") { json: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.storeResponseSettings(context, json)
    }

    AsyncFunction("getCapabilities") {
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      val snapshot = DeepSleepAudioService.snapshot(context)
      val vibration = testActuator(context).hasVibrator
      mapOf(
        "platform" to "android",
        "detection" to (snapshot["detectionStatus"] ?: "unavailable"),
        "detectionReason" to snapshot["detectionReason"],
        "vibrationSupported" to vibration,
        "vibrationReason" to (if (vibration) null else "This device reports no vibrator."),
        // Not claimed until verified on physical handsets (docs/DEVICE-TESTING-PLAN.md).
        "vibrationWhileBackgrounded" to false,
        "ambientResponse" to true,
        "backgroundMonitoring" to "requires_device_validation"
      )
    }

    AsyncFunction("testSnoreResponse") { json: String? ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      val base = if (json.isNullOrEmpty()) {
        DeepSleepAudioService.loadResponseSettings(
          context.getSharedPreferences("deepsleep_native_capture", android.content.Context.MODE_PRIVATE)
            .getString("snoreResponseSettings", null))
      } else {
        SnoreResponseSettings.fromJson(org.json.JSONObject(json))
      }
      if (base.mode == SnoreResponseMode.DETECTION_ONLY) {
        return@AsyncFunction mapOf("started" to false, "detail" to "Detection-only mode has no response to test.")
      }
      val outcome = testActuator(context).start(base.copy(durationSeconds = minOf(base.durationSeconds, 5)))
        ?: return@AsyncFunction mapOf("started" to false, "detail" to "The test could not start.")
      mapOf(
        "started" to outcome.anyStarted,
        "ambient" to outcome.started.contains("ambient"),
        "vibration" to outcome.started.contains("vibration"),
        "detail" to outcome.detail
      )
    }

    AsyncFunction("getSoundEvents") { sessionId: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      DeepSleepAudioService.readSoundEvents(context, sessionId)
    }

    AsyncFunction("deleteSessionAudio") { sessionId: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      val snapshot = DeepSleepAudioService.snapshot(context)
      if (snapshot["sessionId"] == sessionId) {
        require(snapshot["status"] != "recording" && snapshot["status"] != "paused" &&
          snapshot["status"] != "preparing" && snapshot["status"] != "finalising") {
          "Stop this session before deleting its audio."
        }
      }
      check(DeepSleepAudioService.deleteSessionAudio(context, sessionId)) {
        "Unable to delete all encrypted audio chunks for this session."
      }
    }

    AsyncFunction("deleteSession") { sessionId: String ->
      val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
      val snapshot = DeepSleepAudioService.snapshot(context)
      if (snapshot["sessionId"] == sessionId) {
        require(snapshot["status"] != "recording" && snapshot["status"] != "paused" &&
          snapshot["status"] != "preparing" && snapshot["status"] != "finalising") {
          "Stop this session before deleting its audio."
        }
      }
      check(DeepSleepAudioService.deleteSession(context, sessionId)) {
        "Unable to delete all encrypted audio chunks for this session."
      }
    }
  }

  private var actuator: SnoreResponseActuator? = null

  /** Standalone actuator for capability checks and the settings-screen test button. */
  @Synchronized
  private fun testActuator(context: android.content.Context): SnoreResponseActuator =
    actuator ?: SnoreResponseActuator(context).also { actuator = it }

  private fun currentStatus(): String {
    val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
    return DeepSleepAudioService.snapshot(context)["status"] as? String ?: "idle"
  }

  private fun awaitServiceState(expected: String) {
    val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
    repeat(100) {
      val snapshot = DeepSleepAudioService.snapshot(context)
      val status = snapshot["status"] as? String
      if (status == expected) return
      if (status == "failed" || status == "interrupted") {
        val reason = snapshot["reason"] as? String
        throw IllegalStateException(reason ?: "Native audio service entered $status.")
      }
      Thread.sleep(50)
    }
    throw IllegalStateException("Native audio service did not reach $expected before the command deadline.")
  }

  private fun command(action: String) {
    val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
    context.startService(Intent(context, DeepSleepAudioService::class.java).setAction(action))
  }
}
