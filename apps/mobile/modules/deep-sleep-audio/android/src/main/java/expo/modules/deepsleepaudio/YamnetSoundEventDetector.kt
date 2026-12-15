package expo.modules.deepsleepaudio

import android.content.Context
import com.google.mediapipe.tasks.audio.audioclassifier.AudioClassifier
import com.google.mediapipe.tasks.audio.audioclassifier.AudioClassifier.AudioClassifierOptions
import com.google.mediapipe.tasks.audio.core.RunningMode
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.components.containers.AudioData
import com.google.mediapipe.tasks.components.containers.AudioData.AudioDataFormat
import java.time.Instant

/**
 * Offline YAMNet sound-event classifier. The model is bundled into the APK at
 * prebuild time and inference runs locally in the Android capture worker.
 * Scores are model outputs, not calibrated medical probabilities.
 */
internal class YamnetSoundEventDetector(context: Context, private val onWindowScore: (endMs: Long, snoreScore: Double) -> Unit = { _, _ -> }) : AutoCloseable {
  data class Event(
    val id: String,
    val type: String,
    val label: String,
    val startedAtUtc: String,
    val endedAtUtc: String,
    val durationMs: Long,
    val score: Double,
    val detector: String = "yamnet-audioset",
    val detectorVersion: String = "yamnet-1",
  )

  private data class ActiveEvent(
    val type: String,
    val label: String,
    val startedAtMs: Long,
    var endedAtMs: Long,
    var frames: Int,
    var scoreTotal: Double,
    var missingFrames: Int = 0,
  )

  private val classifier = AudioClassifier.createFromOptions(
    context,
    AudioClassifierOptions.builder()
      .setBaseOptions(BaseOptions.builder().setModelAssetPath(MODEL_ASSET).build())
      .setRunningMode(RunningMode.AUDIO_CLIPS)
      .setMaxResults(5)
      .build()
  )
  private val format = AudioDataFormat.builder()
    .setNumOfChannels(1)
    .setSampleRate(SAMPLE_RATE.toFloat())
    .build()
  private val window = FloatArray(WINDOW_SAMPLES)
  private var windowCount = 0
  private val activeEvents = linkedMapOf<String, ActiveEvent>()
  private var eventSequence = 0

  /** Accept little-endian mono PCM16 and return sound events that have ended. */
  fun accept(bytes: ByteArray, length: Int, readEndEpochMs: Long): List<Event> {
    val completed = mutableListOf<Event>()
    val safeLength = length.coerceIn(0, bytes.size - (length % 2))
    var byteOffset = 0
    while (byteOffset + 1 < safeLength) {
      val sample = ((bytes[byteOffset + 1].toInt() shl 8) or (bytes[byteOffset].toInt() and 0xff)).toShort()
      window[windowCount++] = sample.toFloat() / 32768.0f
      byteOffset += 2
      if (windowCount == WINDOW_SAMPLES) {
        val frameEnd = readEndEpochMs - ((safeLength - byteOffset).toLong() * 1000L / (SAMPLE_RATE * 2L))
        completed.addAll(classifyWindow(frameEnd))
        windowCount = 0
      }
    }
    return completed
  }

  fun finish(): List<Event> {
    val completed = activeEvents.keys.toList().mapNotNull { closeEvent(it) }
    windowCount = 0
    return completed
  }

  private fun classifyWindow(endMs: Long): List<Event> {
    val audioData = AudioData.create(format, WINDOW_SAMPLES)
    audioData.load(window)
    val categories = classifier.classify(audioData).classificationResults()
      .flatMap { result -> result.classifications().flatMap { head -> head.categories() } }

    val current = linkedMapOf<String, Pair<String, Double>>()
    val snoringScore = categories.firstOrNull { it.categoryName().equals("Snoring", ignoreCase = true) }?.score()?.toDouble()
    if (snoringScore != null && snoringScore >= SNORING_THRESHOLD) {
      current["Snoring"] = "snoring_candidate" to snoringScore
    }
    // The response gate (SnoreResponseGate) owns thresholds and confirmation; it needs every window.
    // MaxResults(5) can omit a low Snoring score, which is correctly treated as 0.
    onWindowScore(endMs, snoringScore ?: 0.0)

    categories
      .filter { it.categoryName() in ENVIRONMENTAL_LABELS && it.score().toDouble() >= ENVIRONMENTAL_THRESHOLD }
      .sortedByDescending { it.score() }
      .take(MAX_ENVIRONMENTAL_EVENTS_PER_WINDOW)
      .forEach { category ->
        val label = category.categoryName()
        current.putIfAbsent(label, "environmental_sound_candidate" to category.score().toDouble())
      }

    val completed = mutableListOf<Event>()
    activeEvents.keys.toList().forEach { key ->
      val active = activeEvents[key] ?: return@forEach
      val score = current[key]?.second
      if (score != null) {
        active.endedAtMs = endMs
        active.frames += 1
        active.scoreTotal += score
        active.missingFrames = 0
      } else {
        active.missingFrames += 1
        if (active.missingFrames >= MAX_MISSING_FRAMES) closeEvent(key)?.let(completed::add)
      }
    }

    current.forEach { (label, classification) ->
      if (label !in activeEvents) {
        activeEvents[label] = ActiveEvent(
          type = classification.first,
          label = label,
          startedAtMs = endMs - WINDOW_MILLIS,
          endedAtMs = endMs,
          frames = 1,
          scoreTotal = classification.second,
        )
      }
    }
    return completed
  }

  private fun closeEvent(key: String): Event? {
    val active = activeEvents.remove(key) ?: return null
    val minimumFrames = if (active.type == "snoring_candidate") MIN_SNORE_FRAMES else MIN_ENVIRONMENT_FRAMES
    val duration = (active.endedAtMs - active.startedAtMs).coerceAtLeast(0L)
    if (active.frames < minimumFrames || duration < minimumFrames * WINDOW_MILLIS) return null
    eventSequence += 1
    return Event(
      id = "event-$eventSequence",
      type = active.type,
      label = active.label,
      startedAtUtc = Instant.ofEpochMilli(active.startedAtMs).toString(),
      endedAtUtc = Instant.ofEpochMilli(active.endedAtMs).toString(),
      durationMs = duration,
      score = (active.scoreTotal / active.frames).coerceIn(0.0, 1.0),
    )
  }

  override fun close() {
    classifier.close()
    activeEvents.clear()
    windowCount = 0
  }

  companion object {
    const val MODEL_ASSET = "yamnet.tflite"
    private const val SAMPLE_RATE = 16_000
    private const val WINDOW_MILLIS = 975L
    private const val WINDOW_SAMPLES = 15_600
    private const val SNORING_THRESHOLD = 0.25
    private const val ENVIRONMENTAL_THRESHOLD = 0.50
    private const val MAX_ENVIRONMENTAL_EVENTS_PER_WINDOW = 1
    private const val MIN_SNORE_FRAMES = 2
    private const val MIN_ENVIRONMENT_FRAMES = 1
    private const val MAX_MISSING_FRAMES = 2
    private val ENVIRONMENTAL_LABELS = setOf(
      "Speech", "Conversation", "Music", "Dog", "Bark", "Cat", "Door", "Doorbell",
      "Alarm", "Siren", "Rain", "Wind", "Thunder", "Vehicle", "Car", "Traffic noise, roadway noise",
      "Walk, footsteps", "Cough", "Wheeze", "Breathing", "Gasp", "Snort", "Baby cry, infant cry",
      "Knock", "Glass", "Fire", "Water", "Applause", "Laughter", "Crying, sobbing"
    )
  }
}
