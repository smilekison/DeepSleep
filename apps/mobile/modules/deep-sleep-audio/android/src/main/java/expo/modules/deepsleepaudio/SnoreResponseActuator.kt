package expo.modules.deepsleepaudio

import android.content.Context
import android.os.Build
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.util.Log

/**
 * Plays the configured cue (quiet generated ambient pad and/or gentle vibration pulses).
 * Always call from a worker thread that is not the microphone capture thread.
 */
internal class SnoreResponseActuator(context: Context) : AutoCloseable {
  data class Outcome(val started: List<String>, val skipped: List<String>) {
    val anyStarted get() = started.isNotEmpty()
    val detail
      get() = "started=${started.joinToString("+").ifEmpty { "none" }}" +
        (if (skipped.isEmpty()) "" else "; skipped=${skipped.joinToString(", ")}")
  }

  private val appContext = context.applicationContext
  private val lock = Any()
  private var ambient: GentleAmbientPlayer? = null
  private val vibrator: Vibrator? by lazy {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
      appContext.getSystemService(VibratorManager::class.java)?.defaultVibrator
    } else {
      @Suppress("DEPRECATION") appContext.getSystemService(Context.VIBRATOR_SERVICE) as? Vibrator
    }
  }

  val hasVibrator: Boolean get() = try { vibrator?.hasVibrator() == true } catch (_: Throwable) { false }

  /** `shouldProceed` is checked under the lock so a stop/pause that raced with this call wins. */
  fun start(settings: SnoreResponseSettings, shouldProceed: () -> Boolean = { true }): Outcome? = synchronized(lock) {
    if (!shouldProceed()) return null
    val started = mutableListOf<String>()
    val skipped = mutableListOf<String>()
    if (settings.mode.usesAmbient) {
      try {
        val player = ambient ?: GentleAmbientPlayer().also { ambient = it }
        if (player.play(settings.durationSeconds * 1000L, settings.intensity)) started += "ambient"
        else skipped += "ambient is already playing"
      } catch (error: Throwable) {
        Log.e(LOG_TAG, "Unable to play the ambient snore response.", error)
        skipped += "ambient failed: ${error.message}"
      }
    }
    if (settings.mode.usesVibration) {
      if (vibrate(settings)) started += "vibration" else skipped += "vibration is unsupported or failed on this device"
    }
    Outcome(started, skipped)
  }

  private fun vibrate(settings: SnoreResponseSettings): Boolean = try {
    val device = vibrator
    if (device == null || !device.hasVibrator()) {
      false
    } else {
      // Gentle repeating pulses: 0.4 s on, 1.6 s off, for the configured duration.
      val cycles = (settings.durationSeconds / 2).coerceAtLeast(1)
      val amplitude = (255 * settings.intensity).toInt().coerceIn(1, 255)
      val timings = LongArray(cycles * 2) { if (it % 2 == 0) (if (it == 0) 0L else 1_600L) else 400L }
      val effect = if (device.hasAmplitudeControl()) {
        VibrationEffect.createWaveform(timings, IntArray(timings.size) { if (it % 2 == 0) 0 else amplitude }, -1)
      } else {
        VibrationEffect.createWaveform(timings, -1)
      }
      device.vibrate(effect)
      true
    }
  } catch (error: Throwable) {
    Log.e(LOG_TAG, "Unable to vibrate for the snore response.", error)
    false
  }

  /** Immediate and idempotent; safe from any thread. */
  fun stop() {
    ambient?.stop()
    try { vibrator?.cancel() } catch (_: Throwable) { }
  }

  override fun close() {
    stop()
    ambient?.close()
    ambient = null
  }

  private companion object {
    const val LOG_TAG = "DeepSleepAudio"
  }
}
