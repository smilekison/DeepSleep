package expo.modules.deepsleepaudio

import org.json.JSONObject

// Kotlin port of packages/domain/src/detection/snore-response.ts (same as ios/Core/SnoreResponseGate.swift).
// Behaviour is pinned by packages/domain/src/detection/snore-response.vectors.json
// (see src/test/.../SnoreResponseGateTest.kt). Change all three together.

internal enum class SnoreResponseMode(val wire: String) {
  VIBRATION("vibration"),
  AMBIENT("ambient"),
  VIBRATION_AND_AMBIENT("vibration_and_ambient"),
  DETECTION_ONLY("detection_only");

  val usesVibration get() = this == VIBRATION || this == VIBRATION_AND_AMBIENT
  val usesAmbient get() = this == AMBIENT || this == VIBRATION_AND_AMBIENT

  companion object {
    fun fromWire(value: String): SnoreResponseMode =
      values().firstOrNull { it.wire == value } ?: throw IllegalArgumentException("Response mode is not supported.")
  }
}

internal data class QuietHours(val enabled: Boolean = false, val startMinute: Int = 7 * 60, val endMinute: Int = 22 * 60) {
  fun contains(minuteOfDay: Int): Boolean {
    if (!enabled) return false
    if (startMinute == endMinute) return true
    return if (startMinute < endMinute) minuteOfDay in startMinute until endMinute
    else minuteOfDay >= startMinute || minuteOfDay < endMinute
  }
}

internal data class SnoreResponseSettings(
  val mode: SnoreResponseMode = SnoreResponseMode.AMBIENT,
  val intensity: Double = 0.3,
  val durationSeconds: Int = 20,
  val minConfidence: Double = 0.35,
  val consecutiveWindows: Int = 2,
  val cooldownSeconds: Int = 600,
  val maxResponsesPerSession: Int = 8,
  val quietHours: QuietHours = QuietHours(),
) {
  /** Same ranges as `parseSnoreResponseSettings`; throws rather than clamping. */
  fun validated(): SnoreResponseSettings {
    fun check(ok: Boolean, name: String) = require(ok) { "$name is outside its permitted range." }
    check(intensity in 0.1..1.0, "intensity")
    check(durationSeconds in 5..120, "durationSeconds")
    check(minConfidence in 0.2..0.95, "minConfidence")
    check(consecutiveWindows in 1..6, "consecutiveWindows")
    check(cooldownSeconds in 30..3600, "cooldownSeconds")
    check(maxResponsesPerSession in 1..50, "maxResponsesPerSession")
    check(quietHours.startMinute in 0..1439 && quietHours.endMinute in 0..1439, "quietHours")
    return this
  }

  companion object {
    val DEFAULTS = SnoreResponseSettings()

    /** Missing keys take the same defaults as the TypeScript parser. */
    fun fromJson(json: JSONObject): SnoreResponseSettings {
      val d = DEFAULTS
      val quiet = json.optJSONObject("quietHours")
      return SnoreResponseSettings(
        mode = if (json.has("mode")) SnoreResponseMode.fromWire(json.getString("mode")) else d.mode,
        intensity = json.optDouble("intensity", d.intensity),
        durationSeconds = json.optInt("durationSeconds", d.durationSeconds),
        minConfidence = json.optDouble("minConfidence", d.minConfidence),
        consecutiveWindows = json.optInt("consecutiveWindows", d.consecutiveWindows),
        cooldownSeconds = json.optInt("cooldownSeconds", d.cooldownSeconds),
        maxResponsesPerSession = json.optInt("maxResponsesPerSession", d.maxResponsesPerSession),
        quietHours = if (quiet == null) d.quietHours else QuietHours(
          enabled = quiet.optBoolean("enabled", false),
          startMinute = quiet.optInt("startMinute", d.quietHours.startMinute),
          endMinute = quiet.optInt("endMinute", d.quietHours.endMinute),
        ),
      ).validated()
    }
  }
}

internal enum class SnoreResponseReason(val wire: String) {
  RESPOND("respond"),
  DISABLED("disabled"),
  DETECTION_ONLY("detection_only"),
  SESSION_INACTIVE("session_inactive"),
  BELOW_THRESHOLD("below_threshold"),
  CONFIRMING("confirming"),
  QUIET_HOURS("quiet_hours"),
  RESPONSE_ACTIVE("response_active"),
  COOLDOWN("cooldown"),
  MAX_RESPONSES("max_responses"),
}

/** Evaluated once per classified window. Not thread-safe: call from one thread. */
internal class SnoreResponseGate(private val settings: SnoreResponseSettings, private val enabled: Boolean) {
  private var consecutive = 0
  private var lastResponseAtMs: Long? = null
  private var responseEndsAtMs = 0L
  var responseCount = 0
    private set

  fun resetConfirmation() { consecutive = 0 }

  fun observe(atMs: Long, snoreScore: Double, sessionActive: Boolean, minuteOfDay: Int): SnoreResponseReason {
    if (!sessionActive) { consecutive = 0; return SnoreResponseReason.SESSION_INACTIVE }
    if (snoreScore < settings.minConfidence) { consecutive = 0; return SnoreResponseReason.BELOW_THRESHOLD }
    consecutive += 1
    if (consecutive < settings.consecutiveWindows) return SnoreResponseReason.CONFIRMING
    if (!enabled) return SnoreResponseReason.DISABLED
    if (settings.mode == SnoreResponseMode.DETECTION_ONLY) return SnoreResponseReason.DETECTION_ONLY
    if (settings.quietHours.contains(minuteOfDay)) return SnoreResponseReason.QUIET_HOURS
    if (atMs < responseEndsAtMs) return SnoreResponseReason.RESPONSE_ACTIVE
    val last = lastResponseAtMs
    if (last != null && atMs - last < settings.cooldownSeconds * 1000L) return SnoreResponseReason.COOLDOWN
    if (responseCount >= settings.maxResponsesPerSession) return SnoreResponseReason.MAX_RESPONSES
    responseCount += 1
    lastResponseAtMs = atMs
    responseEndsAtMs = atMs + settings.durationSeconds * 1000L
    consecutive = 0
    return SnoreResponseReason.RESPOND
  }
}
