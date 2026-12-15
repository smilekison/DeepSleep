package expo.modules.deepsleepaudio

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.media.AudioFormat
import android.media.AudioRecord
import android.media.MediaRecorder
import android.os.Build
import android.os.IBinder
import android.os.Process
import android.util.Log
import androidx.core.app.NotificationCompat
import java.io.File
import java.io.FileOutputStream
import java.security.KeyStore
import java.time.Instant
import java.time.LocalTime
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import javax.crypto.spec.GCMParameterSpec
import org.json.JSONArray
import org.json.JSONObject

/**
 * Android-owned microphone lifecycle. Audio is read in bounded ten-second buffers and
 * encrypted before it is written to app-private storage. No PCM is sent to JavaScript.
 */
class DeepSleepAudioService : Service() {
  @Volatile private var running = false
  @Volatile private var paused = false
  @Volatile private var stopRequested = false
  @Volatile private var writeFailure: String? = null
  @Volatile private var firstChunkCommittedAtUtc: String? = null
  @Volatile private var recorder: AudioRecord? = null
  @Volatile private var worker: Thread? = null
  @Volatile private var workerPaused = false
  private val workerMonitor = Object()
  private var sessionId: String? = null
  private var startedAtUtc: String? = null
  private var capturedSeconds = 0L
  private var gapCount = 0
  private var chunkIndex = 0
  private var soundDetector: YamnetSoundEventDetector? = null
  private val actuator by lazy { SnoreResponseActuator(this) }
  private val gateLock = Any()
  private val eventsLock = Any()
  private var responseGate: SnoreResponseGate? = null
  private var responseSettings = SnoreResponseSettings.DEFAULTS
  private var saveAudio = false
  private var responseSequence = 0
  private val prefs by lazy { getSharedPreferences(PREFS, Context.MODE_PRIVATE) }

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    when (intent?.action) {
      ACTION_START -> startCapture(intent)
      ACTION_PAUSE -> pauseCapture()
      ACTION_RESUME -> resumeCapture()
      ACTION_STOP -> stopCapture()
    }
    return START_NOT_STICKY
  }

  private fun startCapture(intent: Intent) {
    if (running || paused) {
      if (sessionId == intent.getStringExtra(EXTRA_SESSION_ID)) return
      prefs.edit().putString("reason", "A different native session is already active.").apply()
      return
    }
    val requestedSession = intent.getStringExtra(EXTRA_SESSION_ID) ?: return
    val consentVersion = intent.getStringExtra(EXTRA_CONSENT_VERSION) ?: return
    if (!requestedSession.matches(Regex("[A-Za-z0-9_-]{1,80}")) || consentVersion.isBlank() ||
      checkSelfPermission(android.Manifest.permission.RECORD_AUDIO) != android.content.pm.PackageManager.PERMISSION_GRANTED) {
      stopSelf()
      return
    }
    sessionId = requestedSession
    startedAtUtc = Instant.now().toString()
    capturedSeconds = 0
    gapCount = 0
    chunkIndex = 0
    soundDetector?.close()
    soundDetector = null
    // Read once per session so a mid-night settings change cannot alter retention or the gate half-way.
    saveAudio = prefs.getBoolean(SAVE_AUDIO, false)
    responseSettings = loadResponseSettings(prefs.getString(RESPONSE_SETTINGS, null))
    synchronized(gateLock) {
      responseGate = SnoreResponseGate(responseSettings, prefs.getBoolean(SNORE_RESPONSE_ENABLED, false))
    }
    responseSequence = 0
    running = true
    paused = false
    stopRequested = false
    writeFailure = null
    firstChunkCommittedAtUtc = null
    persist("preparing", null)
    try {
      startAsForeground()
      try {
        soundDetector = YamnetSoundEventDetector(this) { endMs, snoreScore -> onClassifiedWindow(endMs, snoreScore) }
        prefs.edit().putString("detectionStatus", "ready").putString("detectionReason", null).apply()
      } catch (modelError: Throwable) {
        soundDetector = null
        // Preserve the full native cause in Logcat. Persist a short, actionable
        // message instead of exposing obfuscated implementation details in the UI.
        Log.e(LOG_TAG, "On-device sound analysis failed to initialise.", modelError)
        prefs.edit().putString("detectionStatus", "unavailable")
          .putString("detectionReason", "Sound analysis could not start. Recording is continuing, but snore detection is unavailable.")
          .apply()
      }
      val minimum = AudioRecord.getMinBufferSize(SAMPLE_RATE, CHANNEL, ENCODING)
      require(minimum > 0) { "The device does not support the required microphone format." }
      val bufferBytes = maxOf(minimum * 2, CHUNK_BYTES)
      val audio = AudioRecord(MediaRecorder.AudioSource.MIC, SAMPLE_RATE, CHANNEL, ENCODING, bufferBytes)
      check(audio.state == AudioRecord.STATE_INITIALIZED) { "Unable to initialise the microphone." }
      recorder = audio
      audio.startRecording()
      persist("recording", null)
      startWorker()
    } catch (error: Throwable) {
      running = false
      recorder?.release()
      recorder = null
      persist("failed", error.message ?: "Unable to start microphone capture.")
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
    }
  }

  private fun startAsForeground() {
    val channelId = "deepsleep_recording"
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(channelId, "Sleep recording", NotificationManager.IMPORTANCE_LOW).apply {
        description = "Visible while DeepSleep is recording overnight sounds."
        setShowBadge(false)
      }
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
    val stopIntent = Intent(this, DeepSleepAudioService::class.java).setAction(ACTION_STOP)
    val stopPending = PendingIntent.getService(this, 41, stopIntent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    val notification: Notification = NotificationCompat.Builder(this, channelId)
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setContentTitle("DeepSleep is recording")
      .setContentText("Tap Stop to end this sleep tracking session.")
      .setOngoing(true)
      .setCategory(NotificationCompat.CATEGORY_SERVICE)
      .addAction(android.R.drawable.ic_media_pause, "Stop", stopPending)
      .build()
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
  }

  private fun startWorker() {
    if (worker?.isAlive == true) throw IllegalStateException("An audio worker is already active.")
    worker = Thread({
      Process.setThreadPriority(Process.THREAD_PRIORITY_AUDIO)
      val audio = recorder ?: return@Thread
      val chunk = ByteArray(CHUNK_BYTES)
      val readBuffer = ByteArray(READ_BYTES)
      var used = 0
      try {
        while (running) {
          val count = audio.read(readBuffer, 0, readBuffer.size, AudioRecord.READ_BLOCKING)
          if (paused) {
            // Stop the active read before joining the worker; commit data up to this boundary.
            if (count > 0) {
              detectSoundEvents(readBuffer, count)
              val copy = minOf(count, chunk.size - used)
              System.arraycopy(readBuffer, 0, chunk, used, copy)
              used += copy
            }
            if (used > 0) {
              writeEncryptedChunk(chunk, used)
              java.util.Arrays.fill(chunk, 0)
              used = 0
            }
            synchronized(workerMonitor) {
              workerPaused = true
              workerMonitor.notifyAll()
              while (paused && running) workerMonitor.wait()
              workerPaused = false
            }
            continue
          }
          if (count > 0) {
            detectSoundEvents(readBuffer, count)
            var offset = 0
            while (offset < count) {
              val copy = minOf(count - offset, chunk.size - used)
              System.arraycopy(readBuffer, offset, chunk, used, copy)
              used += copy
              offset += copy
              if (used == chunk.size) {
                writeEncryptedChunk(chunk, used)
                java.util.Arrays.fill(chunk, 0)
                used = 0
              }
            }
          } else if (running && !paused) {
            gapCount += 1
            running = false
            persist("interrupted", "Microphone capture reported a read error ($count).")
          }
        }
        if (used > 0 && stopRequested && writeFailure == null) writeEncryptedChunk(chunk, used)
      } catch (error: Throwable) {
        running = false
        writeFailure = error.message ?: "Unable to commit audio data."
        persist("failed", writeFailure)
      } finally {
        java.util.Arrays.fill(chunk, 0)
        java.util.Arrays.fill(readBuffer, 0)
        audio.release()
        recorder = null
        if (prefs.getString("status", null) == "recording" || prefs.getString("status", null) == "finalising") {
          persist("interrupted", "The recording service stopped unexpectedly.")
        }
      }
    }, "DeepSleep-AudioRecord").also { it.start() }
  }

  private fun writeEncryptedChunk(buffer: ByteArray, length: Int) {
    val id = sessionId ?: return
    require(length in 1..CHUNK_BYTES) { "Audio chunk size is outside the permitted range." }
    if (!saveAudio) {
      // Process-only mode: PCM was classified and is discarded; only coverage metadata advances.
      val committedAtUtc = Instant.now().toString()
      capturedSeconds += length.toLong() / (SAMPLE_RATE * 2L)
      firstChunkCommittedAtUtc = firstChunkCommittedAtUtc ?: committedAtUtc
      chunkIndex += 1
      prefs.edit().putString("lastCommittedAudioAtUtc", committedAtUtc).apply()
      persist(if (paused) "paused" else "recording", null)
      return
    }
    require(id.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Invalid session identifier." }
    val directory = File(filesDir, "sleep-audio/$id")
    if (!directory.exists() && !directory.mkdirs()) throw IllegalStateException("Unable to create the private audio directory.")
    val nonce = ByteArray(12).also { java.security.SecureRandom().nextBytes(it) }
    val cipher = Cipher.getInstance("AES/GCM/NoPadding")
    cipher.init(Cipher.ENCRYPT_MODE, getOrCreateKey(), GCMParameterSpec(128, nonce))
    cipher.updateAAD("$id:$chunkIndex".toByteArray(Charsets.UTF_8))
    val encrypted = cipher.doFinal(buffer, 0, length)
    if (chunkIndex > 0 && firstChunkCommittedAtUtc == null) {
      throw IllegalStateException("Capture metadata is missing its first committed chunk time.")
    }
    val target = File(directory, "chunk-%06d.dsa".format(chunkIndex))
    val temporary = File(directory, target.name + ".tmp")
    if (target.exists() || temporary.exists()) throw IllegalStateException("Refusing to overwrite an existing encrypted chunk.")
    FileOutputStream(temporary).use { output ->
      output.write(MAGIC)
      output.write(nonce)
      output.write(encrypted)
      output.fd.sync()
    }
    if (!temporary.renameTo(target)) {
      temporary.delete()
      throw IllegalStateException("Unable to commit an encrypted audio chunk.")
    }
    val seconds = length.toLong() / (SAMPLE_RATE * 2L)
    val committedAtUtc = Instant.now().toString()
    appendManifest(target.name, seconds, length, committedAtUtc)
    capturedSeconds += seconds
    firstChunkCommittedAtUtc = firstChunkCommittedAtUtc ?: committedAtUtc
    chunkIndex += 1
    prefs.edit().putString("lastCommittedAudioAtUtc", committedAtUtc).apply()
    persist(if (paused) "paused" else "recording", null)
  }

  /** Runs on the capture worker once per classified window: gate only, never any I/O or playback. */
  private fun onClassifiedWindow(endMs: Long, snoreScore: Double) {
    val now = LocalTime.now()
    val reason = synchronized(gateLock) {
      responseGate?.observe(endMs, snoreScore, running && !paused, now.hour * 60 + now.minute)
    }
    if (reason == SnoreResponseReason.RESPOND) {
      val settings = responseSettings
      // Never create AudioTrack or touch the vibrator on the real-time microphone worker.
      Thread({ performResponse(settings, endMs, snoreScore) }, "DeepSleep-SnoreResponse").start()
    }
  }

  /** Starts the configured cue and records what actually happened on the session timeline. */
  private fun performResponse(settings: SnoreResponseSettings, atMs: Long, score: Double) {
    // A stop or pause may have raced with this thread; honour it before making any noise.
    val outcome = actuator.start(settings) { running && !paused } ?: return
    recordResponse(atMs, if (outcome.anyStarted) "started" else "skipped", outcome.detail, settings.mode, score)
  }

  private fun recordResponse(atMs: Long, phase: String, detail: String, mode: SnoreResponseMode, score: Double) {
    val id = sessionId ?: return
    val at = Instant.ofEpochMilli(atMs).toString()
    val sequence = synchronized(eventsLock) { ++responseSequence }
    try {
      appendTimelineEntry(id, JSONObject()
        .put("id", "response-$sequence").put("type", "snore_response").put("label", "${mode.wire}:$phase")
        .put("startedAtUtc", at).put("endedAtUtc", at).put("durationMs", 0).put("score", score)
        .put("detector", "deepsleep-response").put("detectorVersion", "1")
        .put("reviewState", "unreviewed").put("detail", detail))
    } catch (error: Throwable) {
      Log.e(LOG_TAG, "Unable to record the snore response on the timeline.", error)
    }
  }

  private fun detectSoundEvents(buffer: ByteArray, length: Int) {
    val detector = soundDetector ?: return
    try {
      detector.accept(buffer, length, System.currentTimeMillis()).forEach { appendSoundEvent(it) }
    } catch (error: Throwable) {
      try { detector.close() } catch (_: Throwable) { }
      soundDetector = null
      prefs.edit().putString("detectionStatus", "unavailable")
        .putString("detectionReason", error.message ?: "On-device sound classification stopped unexpectedly.")
        .apply()
    }
  }

  private fun finishSoundDetection() {
    val detector = soundDetector ?: return
    try {
      detector.finish().forEach { appendSoundEvent(it) }
    } catch (error: Throwable) {
      try { detector.close() } catch (_: Throwable) { }
      soundDetector = null
      prefs.edit().putString("detectionStatus", "unavailable")
        .putString("detectionReason", error.message ?: "Sound-event finalisation failed.")
        .apply()
    }
  }

  private fun appendSoundEvent(candidate: YamnetSoundEventDetector.Event) {
    val id = sessionId ?: return
    appendTimelineEntry(id, JSONObject()
      .put("id", candidate.id)
      .put("type", candidate.type)
      .put("label", candidate.label)
      .put("startedAtUtc", candidate.startedAtUtc)
      .put("endedAtUtc", candidate.endedAtUtc)
      .put("durationMs", candidate.durationMs)
      .put("score", candidate.score)
      .put("detector", candidate.detector)
      .put("detectorVersion", candidate.detectorVersion)
      .put("reviewState", "unreviewed"))
  }

  /** Detected events (capture worker) and response entries (response thread) share one file. */
  private fun appendTimelineEntry(id: String, entry: JSONObject) = synchronized(eventsLock) {
    val directory = File(filesDir, "sleep-audio/$id")
    if (!directory.exists() && !directory.mkdirs()) throw IllegalStateException("Unable to create the private event directory.")
    val target = File(directory, "events.json")
    val events = if (target.exists()) JSONArray(target.readText()) else JSONArray()
    events.put(entry)
    val temporary = File(directory, "events.json.tmp")
    FileOutputStream(temporary).use { output ->
      output.write(events.toString().toByteArray(Charsets.UTF_8))
      output.fd.sync()
    }
    if (!temporary.renameTo(target)) throw IllegalStateException("Unable to commit local sound-event metadata.")
  }

  private fun getOrCreateKey(): SecretKey {
    val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
    val alias = "deepsleep.audio.$packageName"
    (store.getKey(alias, null) as? SecretKey)?.let { return it }
    val generator = KeyGenerator.getInstance("AES", "AndroidKeyStore")
    generator.init(android.security.keystore.KeyGenParameterSpec.Builder(
      alias,
      android.security.keystore.KeyProperties.PURPOSE_ENCRYPT or android.security.keystore.KeyProperties.PURPOSE_DECRYPT
    ).setBlockModes(android.security.keystore.KeyProperties.BLOCK_MODE_GCM)
      .setEncryptionPaddings(android.security.keystore.KeyProperties.ENCRYPTION_PADDING_NONE)
      .setKeySize(256)
      .build())
    return generator.generateKey()
  }

  private fun appendManifest(fileName: String, seconds: Long, bytes: Int, committedAtUtc: String) {
    val directory = File(filesDir, "sleep-audio/$sessionId")
    val manifest = File(directory, "manifest.json")
    val entries = if (manifest.exists()) JSONArray(manifest.readText()) else JSONArray()
    entries.put(JSONObject().put("file", fileName).put("seconds", seconds).put("bytes", bytes)
      .put("committedAtUtc", committedAtUtc).put("format", "pcm_s16le_16000_mono_aesgcm_v1"))
    val temporary = File(directory, "manifest.json.tmp")
    FileOutputStream(temporary).use { output ->
      output.write(entries.toString().toByteArray(Charsets.UTF_8))
      output.fd.sync()
    }
    if (!temporary.renameTo(manifest)) throw IllegalStateException("Unable to commit the audio manifest.")
  }

  private fun pauseCapture() {
    if (!running || paused) return
    paused = true
    actuator.stop()
    synchronized(gateLock) { responseGate?.resetConfirmation() }
    try { recorder?.stop() } catch (_: Throwable) { }
    val deadline = System.currentTimeMillis() + 5_000L
    synchronized(workerMonitor) {
      workerMonitor.notifyAll()
      while (!workerPaused && worker?.isAlive == true && writeFailure == null) {
        val remaining = deadline - System.currentTimeMillis()
        if (remaining <= 0L) break
        workerMonitor.wait(remaining.coerceAtMost(100L))
      }
    }
    if (!workerPaused || writeFailure != null) {
      running = false
      synchronized(workerMonitor) { workerMonitor.notifyAll() }
      persist("interrupted", writeFailure ?: "The audio worker did not reach a safe pause boundary.")
      return
    }
    finishSoundDetection()
    persist("paused", null)
  }

  private fun resumeCapture() {
    if (!running || !paused) return
    try {
      val audio = recorder ?: throw IllegalStateException("The microphone recorder is unavailable.")
      // Restart AudioRecord before waking the parked worker so it cannot read
      // from a stopped recorder during the pause/resume hand-off.
      synchronized(gateLock) { responseGate?.resetConfirmation() }
      audio.startRecording()
      synchronized(workerMonitor) {
        paused = false
        workerPaused = false
        workerMonitor.notifyAll()
      }
      persist("recording", null)
    } catch (error: Throwable) {
      running = false
      persist("interrupted", error.message ?: "Unable to resume microphone capture.")
      stopSelf()
    }
  }

  private fun stopCapture() {
    val currentStatus = prefs.getString("status", null)
    if (!running && currentStatus != "paused" && currentStatus != "preparing" && currentStatus != "finalising") {
      soundDetector?.close()
      soundDetector = null
      stopForeground(STOP_FOREGROUND_REMOVE)
      stopSelf()
      return
    }
    persist("finalising", null)
    stopRequested = true
    running = false
    paused = false
    actuator.stop()
    synchronized(workerMonitor) { workerMonitor.notifyAll() }
    try { recorder?.stop() } catch (_: Throwable) { }
    worker?.join(10_000)
    if (worker?.isAlive != true) {
      soundDetector?.finish()?.forEach { appendSoundEvent(it) }
    }
    if (writeFailure != null) {
      persist("failed", writeFailure)
    } else if (worker?.isAlive == true) {
      persist("interrupted", "The audio writer did not finish before the stop deadline.")
    } else {
      worker = null
      persist("completed", null)
    }
    soundDetector?.close()
    soundDetector = null
    actuator.stop()
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun persist(status: String, reason: String?) {
    prefs.edit()
      .putString("status", status)
      .putString("sessionId", sessionId)
      .putString("startedAtUtc", startedAtUtc)
      .putLong("capturedSeconds", capturedSeconds)
      .putInt("gapCount", gapCount)
      .putString("reason", reason)
      .apply()
  }

  override fun onDestroy() {
    if (running || paused) {
      running = false
      paused = false
      try { recorder?.stop() } catch (_: Throwable) { }
      synchronized(workerMonitor) { workerMonitor.notifyAll() }
      worker?.join(2_000)
      persist("interrupted", "Android stopped the recording service.")
    }
    soundDetector?.close()
    soundDetector = null
    actuator.close()
    super.onDestroy()
  }

  companion object {
    const val ACTION_START = "expo.modules.deepsleepaudio.START"
    const val ACTION_PAUSE = "expo.modules.deepsleepaudio.PAUSE"
    const val ACTION_RESUME = "expo.modules.deepsleepaudio.RESUME"
    const val ACTION_STOP = "expo.modules.deepsleepaudio.STOP"
    const val EXTRA_SESSION_ID = "sessionId"
    const val EXTRA_CONSENT_VERSION = "consentVersion"
    private const val PREFS = "deepsleep_native_capture"
    private const val LOG_TAG = "DeepSleepAudio"
    private const val SNORE_RESPONSE_ENABLED = "snoreResponseEnabled"
    private const val SAVE_AUDIO = "saveAudio"
    private const val RESPONSE_SETTINGS = "snoreResponseSettings"
    private const val NOTIFICATION_ID = 7301
    private const val SAMPLE_RATE = 16_000
    private const val CHANNEL = AudioFormat.CHANNEL_IN_MONO
    private const val ENCODING = AudioFormat.ENCODING_PCM_16BIT
    private const val READ_BYTES = 8_192
    private const val CHUNK_BYTES = SAMPLE_RATE * 2 * 10
    private val MAGIC = byteArrayOf(0x44, 0x53, 0x41, 0x31)

    fun setSnoreResponseEnabled(context: Context, enabled: Boolean) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        .edit()
        .putBoolean(SNORE_RESPONSE_ENABLED, enabled)
        .apply()
    }

    fun setAudioRetention(context: Context, enabled: Boolean) {
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putBoolean(SAVE_AUDIO, enabled).apply()
    }

    /** Validates before storing so a bad payload can never reach an overnight session. */
    internal fun storeResponseSettings(context: Context, json: String) {
      val parsed = SnoreResponseSettings.fromJson(JSONObject(json))
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(RESPONSE_SETTINGS, json).apply()
      Log.i(LOG_TAG, "Snore response settings updated (mode=${parsed.mode.wire}).")
    }

    internal fun loadResponseSettings(json: String?): SnoreResponseSettings = try {
      if (json == null) SnoreResponseSettings.DEFAULTS else SnoreResponseSettings.fromJson(JSONObject(json))
    } catch (error: Throwable) {
      Log.e(LOG_TAG, "Stored snore response settings are invalid; using defaults.", error)
      SnoreResponseSettings.DEFAULTS
    }

    fun updateSoundEventReview(context: Context, id: String, eventId: String, reviewState: String): List<Map<String, Any?>> {
      require(id.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Invalid session identifier." }
      require(eventId.matches(Regex("[A-Za-z0-9_-]{1,100}"))) { "Invalid event identifier." }
      require(reviewState in setOf("confirmed", "dismissed", "uncertain")) { "Invalid review state." }
      val directory = File(context.filesDir, "sleep-audio/$id")
      if (!directory.exists()) return emptyList()
      val target = File(directory, "events.json")
      if (!target.exists()) return emptyList()
      val events = JSONArray(target.readText())
      var updated = false
      for (index in 0 until events.length()) {
        val event = events.getJSONObject(index)
        if (event.optString("id") == eventId) {
          event.put("reviewState", reviewState)
          updated = true
          break
        }
      }
      require(updated) { "The sound-event candidate was not found." }
      val temporary = File(directory, "events.json.tmp")
      FileOutputStream(temporary).use { output ->
        output.write(events.toString().toByteArray(Charsets.UTF_8))
        output.fd.sync()
      }
      if (!temporary.renameTo(target)) {
        temporary.delete()
        throw IllegalStateException("Unable to save the event review.")
      }
      return readSoundEvents(context, id)
    }
  
    fun readSoundEvents(context: Context, id: String): List<Map<String, Any?>> {
      require(id.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Invalid session identifier." }
      val directory = File(context.filesDir, "sleep-audio/$id")
      if (!directory.exists()) return emptyList()
      val root = File(context.filesDir, "sleep-audio")
      if (!directory.canonicalPath.startsWith(root.canonicalPath + File.separator)) {
        throw SecurityException("Refusing to read outside the audio storage directory.")
      }
      val file = File(directory, "events.json")
      if (!file.exists()) return emptyList()
      val events = JSONArray(file.readText())
      return (0 until events.length()).map { index ->
        val event = events.getJSONObject(index)
        mapOf(
          "id" to event.optString("id"),
          "type" to event.optString("type"),
          "label" to event.optString("label"),
          "startedAtUtc" to event.optString("startedAtUtc"),
          "endedAtUtc" to event.optString("endedAtUtc"),
          "durationMs" to event.optLong("durationMs"),
          "score" to event.optDouble("score"),
          "detector" to event.optString("detector"),
          "detectorVersion" to event.optString("detectorVersion"),
          "reviewState" to event.optString("reviewState"),
          "detail" to event.optString("detail").ifEmpty { null }
        )
      }
    }

    /**
     * Removes only the encrypted audio (chunks, temporary files, manifest) and keeps the sound-event
     * timeline. Returns false if any audio file remained.
     */
    fun deleteSessionAudio(context: Context, id: String): Boolean {
      require(id.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Invalid session identifier." }
      val directory = File(context.filesDir, "sleep-audio/$id")
      if (!directory.exists()) return true
      if (!directory.canonicalPath.startsWith(File(context.filesDir, "sleep-audio").canonicalPath + File.separator)) {
        throw SecurityException("Refusing to delete outside the audio storage directory.")
      }
      val audioFiles = directory.listFiles { file ->
        file.isFile && (file.name.startsWith("chunk-") || file.name == "manifest.json" || file.name == "manifest.json.tmp")
      } ?: return false
      return audioFiles.map { it.delete() }.all { it }
    }

    fun deleteSession(context: Context, id: String): Boolean {
      require(id.matches(Regex("[A-Za-z0-9_-]{1,80}"))) { "Invalid session identifier." }
      val directory = File(context.filesDir, "sleep-audio/$id")
      if (!directory.exists()) return true
      if (!directory.canonicalPath.startsWith(File(context.filesDir, "sleep-audio").canonicalPath + File.separator)) {
        throw SecurityException("Refusing to delete outside the audio storage directory.")
      }
      return directory.deleteRecursively()
    }

    fun snapshot(context: Context): Map<String, Any?> {
      val prefs = context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
      return mapOf(
        "status" to (prefs.getString("status", "idle") ?: "idle"),
        "sessionId" to prefs.getString("sessionId", null),
        "startedAtUtc" to prefs.getString("startedAtUtc", null),
        "lastCommittedAudioAtUtc" to prefs.getString("lastCommittedAudioAtUtc", null),
        "capturedSeconds" to prefs.getLong("capturedSeconds", 0L),
        "gapCount" to prefs.getInt("gapCount", 0),
        "reason" to prefs.getString("reason", null),
        "detectionStatus" to (prefs.getString("detectionStatus", "unavailable") ?: "unavailable"),
        "detectionReason" to prefs.getString("detectionReason", null)
      )
    }
  }
}
