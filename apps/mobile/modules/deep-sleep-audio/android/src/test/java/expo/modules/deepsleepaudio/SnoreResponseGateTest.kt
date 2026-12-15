package expo.modules.deepsleepaudio

import java.io.File
import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Test

class SnoreResponseGateTest {
  /** Gradle runs unit tests with the module's android/ directory as the working directory. */
  private fun vectors(): JSONObject {
    val file = File("../../../../../packages/domain/src/detection/snore-response.vectors.json")
    assertTrue("Shared vectors not found at ${file.absolutePath}", file.exists())
    return JSONObject(file.readText())
  }

  @Test
  fun sharedConformanceVectors() {
    val cases = vectors().getJSONArray("cases")
    assertTrue(cases.length() > 0)
    for (i in 0 until cases.length()) {
      val case = cases.getJSONObject(i)
      val gate = SnoreResponseGate(SnoreResponseSettings.fromJson(case.getJSONObject("settings")), case.getBoolean("enabled"))
      val windows: JSONArray = case.getJSONArray("windows")
      val actual = (0 until windows.length()).map {
        val w = windows.getJSONArray(it)
        gate.observe(w.getLong(0), w.getDouble(1), w.getBoolean(2), w.getInt(3)).wire
      }
      val expected = case.getJSONArray("expected").let { e -> (0 until e.length()).map { e.getString(it) } }
      assertEquals(case.getString("name"), expected, actual)
    }
  }

  @Test
  fun quietHoursWrapMidnight() {
    val quiet = QuietHours(enabled = true, startMinute = 1380, endMinute = 360)
    assertTrue(quiet.contains(1400))
    assertTrue(quiet.contains(100))
    assertFalse(quiet.contains(360))
  }

  @Test
  fun missingKeysTakeDefaultsAndOutOfRangeIsRejected() {
    assertEquals(SnoreResponseSettings.DEFAULTS, SnoreResponseSettings.fromJson(JSONObject("{}")))
    assertThrows(IllegalArgumentException::class.java) {
      SnoreResponseSettings.fromJson(JSONObject("""{"minConfidence":0.01}"""))
    }
  }
}
