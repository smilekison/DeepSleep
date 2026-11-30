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
    }

    AsyncFunction("pause") { command(DeepSleepAudioService.ACTION_PAUSE) }
    AsyncFunction("resume") { command(DeepSleepAudioService.ACTION_RESUME) }
    AsyncFunction("stop") { command(DeepSleepAudioService.ACTION_STOP) }
  }

  private fun command(action: String) {
    val context = appContext.reactContext ?: throw IllegalStateException("React context is unavailable.")
    context.startService(Intent(context, DeepSleepAudioService::class.java).setAction(action))
  }
}
