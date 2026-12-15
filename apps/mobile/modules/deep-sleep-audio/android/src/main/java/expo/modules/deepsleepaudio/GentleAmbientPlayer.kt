package expo.modules.deepsleepaudio

import android.media.AudioAttributes
import android.media.AudioFormat
import android.media.AudioTrack
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.sin

/**
 * Generates a short, original slow ambient chord pad in memory.
 * No music files, network access, or additional runtime dependencies are required.
 */
internal class GentleAmbientPlayer : AutoCloseable {
  @Volatile private var stopRequested = false
  @Volatile var isPlaying: Boolean = false
    private set

  private var playbackThread: Thread? = null
  private var audioTrack: AudioTrack? = null

  @Synchronized
  fun play(durationMs: Long, intensity: Double = 0.3): Boolean {
    if (isPlaying) return false
    val bufferBytes = AudioTrack.getMinBufferSize(
      SAMPLE_RATE,
      AudioFormat.CHANNEL_OUT_MONO,
      AudioFormat.ENCODING_PCM_16BIT
    )
    if (bufferBytes <= 0) throw IllegalStateException("Audio output is unavailable on this device.")

    val track = AudioTrack.Builder()
      .setAudioAttributes(
        AudioAttributes.Builder()
          .setUsage(AudioAttributes.USAGE_MEDIA)
          .setContentType(AudioAttributes.CONTENT_TYPE_MUSIC)
          .build()
      )
      .setAudioFormat(
        AudioFormat.Builder()
          .setSampleRate(SAMPLE_RATE)
          .setChannelMask(AudioFormat.CHANNEL_OUT_MONO)
          .setEncoding(AudioFormat.ENCODING_PCM_16BIT)
          .build()
      )
      .setBufferSizeInBytes(maxOf(bufferBytes, BLOCK_SAMPLES * 2))
      .setTransferMode(AudioTrack.MODE_STREAM)
      .build()

    check(track.state == AudioTrack.STATE_INITIALIZED) {
      track.release()
      "Unable to initialise ambient audio playback."
    }
    // intensity 0.3 reproduces the original fixed volume (0.18); the cue stays deliberately quiet.
    track.setVolume((OUTPUT_VOLUME * (intensity / 0.3)).toFloat().coerceIn(0.02f, 0.6f))
    audioTrack = track
    stopRequested = false
    isPlaying = true
    playbackThread = Thread({ render(track, durationMs.coerceIn(5_000L, 120_000L)) }, "DeepSleep-Ambient")
      .also { it.start() }
    return true
  }

  private fun render(track: AudioTrack, durationMs: Long) {
    val samples = ShortArray(BLOCK_SAMPLES)
    val totalFrames = durationMs * SAMPLE_RATE / 1000L
    var frame = 0L
    try {
      track.play()
      while (!stopRequested && frame < totalFrames) {
        for (index in samples.indices) {
          val elapsed = (frame + index).toDouble() / SAMPLE_RATE
          val chord = CHORDS[((elapsed / CHORD_SECONDS).toInt()) % CHORDS.size]
          val fadeIn = (elapsed / FADE_SECONDS).coerceIn(0.0, 1.0)
          val fadeOut = ((durationMs / 1000.0 - elapsed) / FADE_SECONDS).coerceIn(0.0, 1.0)
          val envelope = min(fadeIn, fadeOut)
          val modulation = 0.82 + 0.18 * sin(2.0 * PI * MODULATION_HZ * elapsed)
          val tone = sin(2.0 * PI * chord[0] * elapsed) * 0.48 +
            sin(2.0 * PI * chord[1] * elapsed) * 0.32 +
            sin(2.0 * PI * chord[2] * elapsed) * 0.20
          samples[index] = (tone * envelope * modulation * SAMPLE_AMPLITUDE * Short.MAX_VALUE)
            .toInt().coerceIn(Short.MIN_VALUE.toInt(), Short.MAX_VALUE.toInt()).toShort()
        }
        var writtenTotal = 0
        while (writtenTotal < samples.size && !stopRequested) {
          val written = track.write(samples, writtenTotal, samples.size - writtenTotal, AudioTrack.WRITE_BLOCKING)
          if (written <= 0) break
          writtenTotal += written
        }
        if (writtenTotal <= 0) break
        frame += writtenTotal
        if (writtenTotal < samples.size) break
      }
    } finally {
      try {
        if (track.playState == AudioTrack.PLAYSTATE_PLAYING) track.stop()
      } catch (_: IllegalStateException) { }
      track.release()
      synchronized(this) {
        if (audioTrack === track) audioTrack = null
        isPlaying = false
        playbackThread = null
      }
    }
  }

  @Synchronized
  fun stop() {
    stopRequested = true
    try {
      if (audioTrack?.playState == AudioTrack.PLAYSTATE_PLAYING) audioTrack?.stop()
    } catch (_: IllegalStateException) { }
  }

  override fun close() {
    stop()
  }

  companion object {
    private const val SAMPLE_RATE = 22_050
    private const val BLOCK_SAMPLES = 1_024
    private const val CHORD_SECONDS = 10.0
    private const val FADE_SECONDS = 5.0
    private const val MODULATION_HZ = 0.035
    private const val SAMPLE_AMPLITUDE = 0.035
    private const val OUTPUT_VOLUME = 0.18f
    private val CHORDS = arrayOf(
      doubleArrayOf(130.81, 164.81, 196.00),
      doubleArrayOf(110.00, 146.83, 174.61),
      doubleArrayOf(98.00, 130.81, 164.81),
      doubleArrayOf(116.54, 146.83, 174.61)
    )
  }
}
