import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatMinuteOfDay, parseClockTime, type SnoreResponseSettings } from '@deepsleep/domain';
import { nativeCapture, type NativeCapabilities } from '@/platform/audio/native-capture';
import { useAppTheme } from '@/theme/use-app-theme';
import {
  confirmationOptions,
  cooldownOptions,
  durationOptions,
  intensityOptions,
  maxResponseOptions,
  modeOptions,
  sensitivityOptions,
} from '../snore-response-options';
import { SettingsChoice, SettingsTimeField, SettingsToggleRow } from './settings-controls';

interface Props {
  readonly settings: SnoreResponseSettings;
  readonly capabilities: NativeCapabilities | null;
  readonly onChange: (settings: SnoreResponseSettings) => void;
}

export function SnoreResponseControls({ settings, capabilities, onChange }: Props) {
  const { colors } = useAppTheme();
  const [testResult, setTestResult] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);
  const [quietText, setQuietText] = useState({
    start: formatMinuteOfDay(settings.quietHours.startMinute),
    end: formatMinuteOfDay(settings.quietHours.endMinute),
  });
  const options = modeOptions(capabilities);

  // Commit only valid clock times; an invalid entry keeps the last good value.
  const updateQuiet = (field: 'start' | 'end', text: string) => {
    setQuietText((current) => ({ ...current, [field]: text }));
    const minute = parseClockTime(text);
    if (minute !== null) {
      onChange({ ...settings, quietHours: { ...settings.quietHours, [field === 'start' ? 'startMinute' : 'endMinute']: minute } });
    }
  };
  const quietInvalid = settings.quietHours.enabled && (parseClockTime(quietText.start) === null || parseClockTime(quietText.end) === null);
  const unavailable = options.filter((option) => !option.available && option.unavailableReason);
  const usesCue = settings.mode !== 'detection_only';

  const runTest = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      const result = await nativeCapture.testSnoreResponse(settings);
      setTestResult(result.started ? 'Test response started (about 5 seconds).' : (result.detail ?? 'The test response did not start.'));
    } catch (error) {
      setTestResult(error instanceof Error ? error.message : 'The test response could not run.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <View>
      <Text style={[styles.label, { color: colors.text }]}>Response type</Text>
      <View style={styles.chips}>
        {options.map((option) => (
          <SettingsChoice
            key={option.mode}
            label={option.label}
            selected={settings.mode === option.mode}
            onPress={() => option.available && onChange({ ...settings, mode: option.mode })}
          />
        ))}
      </View>
      {unavailable.map((option) => (
        <Text key={option.mode} style={[styles.helper, { color: colors.muted }]}>{option.label}: {option.unavailableReason}</Text>
      ))}

      <Text style={[styles.label, styles.gap, { color: colors.text }]}>Detection strictness</Text>
      <View style={styles.chips}>
        {sensitivityOptions.map((o) => (
          <SettingsChoice key={o.label} label={o.label} selected={settings.minConfidence === o.minConfidence} onPress={() => onChange({ ...settings, minConfidence: o.minConfidence })} />
        ))}
      </View>
      <Text style={styles.helper}>Scores are classifier outputs, not medical probabilities. Stricter means fewer, more certain responses.</Text>

      <Text style={[styles.label, styles.gap, { color: colors.text }]}>Consecutive windows required</Text>
      <View style={styles.chips}>
        {confirmationOptions.map((n) => (
          <SettingsChoice key={n} label={String(n)} selected={settings.consecutiveWindows === n} onPress={() => onChange({ ...settings, consecutiveWindows: n })} />
        ))}
      </View>

      {usesCue ? (
        <>
          <Text style={[styles.label, styles.gap, { color: colors.text }]}>Response length</Text>
          <View style={styles.chips}>
            {durationOptions.map((s) => (
              <SettingsChoice key={s} label={`${s}s`} selected={settings.durationSeconds === s} onPress={() => onChange({ ...settings, durationSeconds: s })} />
            ))}
          </View>
          <Text style={[styles.label, styles.gap, { color: colors.text }]}>Strength</Text>
          <View style={styles.chips}>
            {intensityOptions.map((o) => (
              <SettingsChoice key={o.label} label={o.label} selected={settings.intensity === o.value} onPress={() => onChange({ ...settings, intensity: o.value })} />
            ))}
          </View>
          <Text style={[styles.label, styles.gap, { color: colors.text }]}>Minimum time between responses</Text>
          <View style={styles.chips}>
            {cooldownOptions.map((o) => (
              <SettingsChoice key={o.label} label={o.label} selected={settings.cooldownSeconds === o.seconds} onPress={() => onChange({ ...settings, cooldownSeconds: o.seconds })} />
            ))}
          </View>
          <Text style={[styles.label, styles.gap, { color: colors.text }]}>Maximum responses per night</Text>
          <View style={styles.chips}>
            {maxResponseOptions.map((n) => (
              <SettingsChoice key={n} label={String(n)} selected={settings.maxResponsesPerSession === n} onPress={() => onChange({ ...settings, maxResponsesPerSession: n })} />
            ))}
          </View>
          <View style={styles.gap}>
            <SettingsToggleRow
              title="Quiet hours"
              description="No response is played between these times (detection and recording continue). The range may cross midnight."
              value={settings.quietHours.enabled}
              onChange={(enabled) => onChange({ ...settings, quietHours: { ...settings.quietHours, enabled } })}
            />
            {settings.quietHours.enabled ? (
              <>
                <SettingsTimeField label="Quiet from" value={quietText.start} onChange={(text) => updateQuiet('start', text)} />
                <SettingsTimeField label="Quiet until" value={quietText.end} onChange={(text) => updateQuiet('end', text)} />
                {quietInvalid ? <Text accessibilityRole="alert" style={styles.helper}>Enter times as HH:MM (24-hour). The last valid times are in use.</Text> : null}
              </>
            ) : null}
          </View>
          <Pressable accessibilityRole="button" disabled={testing} onPress={() => void runTest()} style={[styles.test, testing && styles.disabled, { borderColor: colors.accent }]}>
            <Text style={[styles.testText, { color: colors.accent }]}>{testing ? 'Testing…' : 'Test this response now'}</Text>
          </Pressable>
          {testResult ? <Text accessibilityRole="alert" style={styles.helper}>{testResult}</Text> : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 13, fontWeight: '700' },
  gap: { marginTop: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  helper: { color: '#84918A', fontSize: 11, lineHeight: 17, marginTop: 6 },
  test: { borderWidth: 1, borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 18 },
  testText: { fontSize: 13, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
