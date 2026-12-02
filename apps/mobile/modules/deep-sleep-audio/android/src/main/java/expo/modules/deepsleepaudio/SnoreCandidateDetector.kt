package expo.modules.deepsleepaudio

import kotlin.math.abs
import kotlin.math.sqrt

/**
 * Conservative, explainable acoustic candidate detector. This is not a trained
 * snoring model and must never be presented as a diagnosis or verified snore.
 *
 * It looks for sustained, moderately loud, quasi-periodic low-frequency sound.
 * The result is deliberately named a "snore-like candidate"; speech, fans,
 * engines and other rhythmic sounds can produce false positives.
 */
internal class SnoreCandidateDetector(
  private val sampleRate: Int = 16_000,
  private val frameMillis: Int = 500,
) {
  data class Candidate(
    val startedAtUtc: String,
    val endedAtUtc: String,
    val durationMs: Long,
    val confidence: Double,
    val detector: String = "periodic-low-frequency-heuristic",
    val detectorVersion: String = "1.0.0",
  )

  private val frameSamples = sampleRate * frameMillis / 1000
  private val pending = ShortArray(frameSamples)
  private var pendingCount = 0
  private var activeStartMs: Long? = null
  private var activeEndMs: Long? = null
  private var activeFrames = 0
  private var confidenceTotal = 0.0
  private var quietFrames = 0

  fun reset() {
    pendingCount = 0
    activeStartMs = null
    activeEndMs = null
    activeFrames = 0
    confidenceTotal = 0.0
    quietFrames = 0
  }

  /** Accept little-endian PCM16 mono bytes and return candidates that just ended. */
  fun accept(bytes: ByteArray, length: Int, frameEndEpochMs: Long): List<Candidate> {
    val completed = mutableListOf<Candidate>()
    var byteOffset = 0
    val safeLength = length.coerceIn(0, bytes.size - (length % 2))
    while (byteOffset + 1 < safeLength) {
      val value = ((bytes[byteOffset + 1].toInt() shl 8) or (bytes[byteOffset].toInt() and 0xff)).toShort()
      pending[pendingCount++] = value
      byteOffset += 2
      if (pendingCount == frameSamples) {
        val frameEnd = frameEndEpochMs - ((safeLength - byteOffset).toLong() * 1000L / (sampleRate * 2L))
        val result = analyseFrame(pending, frameEnd)
        if (result != null) completed.add(result)
        pendingCount = 0
      }
    }
    return completed
  }

  /** Flush an active candidate at the session stop boundary. */
  fun finish(atEpochMs: Long): Candidate? = closeCandidate(atEpochMs)

  private fun analyseFrame(samples: ShortArray, endMs: Long): Candidate? {
    var energy = 0.0
    var crossings = 0
    var previous = samples[0].toInt()
    for (sample in samples) {
      val value = sample.toInt()
      energy += value.toDouble() * value.toDouble()
      if ((previous < 0 && value >= 0) || (previous >= 0 && value < 0)) crossings++
      previous = value
    }
    val rms = sqrt(energy / samples.size) / 32768.0
    val dbfs = 20.0 * kotlin.math.log10(rms.coerceAtLeast(1e-7))
    val zeroCrossingRate = crossings.toDouble() / samples.size
    val periodicity = maxAutocorrelation(samples)
    val candidate = dbfs in -48.0..-8.0 && zeroCrossingRate in 0.008..0.24 && periodicity >= 0.22

    if (candidate) {
      if (activeStartMs == null) activeStartMs = endMs - frameMillis
      activeEndMs = endMs
      activeFrames++
      quietFrames = 0
      confidenceTotal += (0.45 + (periodicity.coerceAtMost(0.8) - 0.22) * 0.55).coerceIn(0.45, 0.8)
      return null
    }

    if (activeStartMs != null) {
      quietFrames++
      if (quietFrames > 1) return closeCandidate(endMs)
    }
    return null
  }

  private fun maxAutocorrelation(samples: ShortArray): Double {
    val minLag = sampleRate / 250
    val maxLag = sampleRate / 40
    var best = 0.0
    var sampleEnergy = 0.0
    for (i in 0 until samples.size) {
      val value = samples[i].toDouble()
      sampleEnergy += value * value
    }
    if (sampleEnergy <= 1.0) return 0.0
    for (lag in minLag..maxLag step 4) {
      var cross = 0.0
      var leftEnergy = 0.0
      var rightEnergy = 0.0
      var i = 0
      while (i + lag < samples.size) {
        val left = samples[i].toDouble()
        val right = samples[i + lag].toDouble()
        cross += left * right
        leftEnergy += left * left
        rightEnergy += right * right
        i += 4
      }
      val denominator = sqrt(leftEnergy * rightEnergy)
      if (denominator > 0.0) best = maxOf(best, abs(cross / denominator))
    }
    return best
  }

  private fun closeCandidate(endMs: Long): Candidate? {
    val start = activeStartMs
    val lastEnd = activeEndMs
    val frames = activeFrames
    val confidence = if (frames == 0) 0.0 else confidenceTotal / frames
    reset()
    if (start == null || lastEnd == null || frames < 3) return null
    val end = maxOf(lastEnd, endMs - frameMillis)
    val duration = end - start
    if (duration < 1_500L) return null
    return Candidate(
      startedAtUtc = java.time.Instant.ofEpochMilli(start).toString(),
      endedAtUtc = java.time.Instant.ofEpochMilli(end).toString(),
      durationMs = duration,
      confidence = confidence.coerceIn(0.0, 1.0),
    )
  }
}
