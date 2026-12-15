import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Link } from 'expo-router';
import {
  DEFAULT_PREFERENCES,
  type DeepSleepPreferences,
} from '@deepsleep/domain';
import { loadPreferences, savePreferences } from '@/services/preferences';
import { syncLocalNotifications } from '@/services/local-notifications';
import { useAppTheme } from '@/theme/use-app-theme';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { syncNativeResponse } from '@/services/native-response-sync';
import { enforceAudioRetention } from '@/services/audio-retention';
import { nativeCapture, type NativeCapabilities } from '@/platform/audio/native-capture';
import { SnoreResponseControls } from './components/snore-response-controls';
import { effectiveMode, modeOptions } from './snore-response-options';
import { SettingsChoice, SettingsSection, SettingsTimeField, SettingsToggleRow } from './components/settings-controls';

const retentionOptions = [0, 1, 3, 7, 14, 30] as const;
const clipRetentionOptions = [1, 3, 7, 14, 30] as const;

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { updateRecordingPreferences, withdrawConsent } = useRecordingSession();
  const [preferences, setPreferences] = useState<DeepSleepPreferences>(DEFAULT_PREFERENCES);
  const [capabilities, setCapabilities] = useState<NativeCapabilities | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageIsError, setMessageIsError] = useState(false);

  useEffect(() => {
    let active = true;
    void loadPreferences()
      .then((saved) => {
        if (active) {
          setPreferences(saved);
          void syncNativeResponse(saved);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setMessage(error instanceof Error ? error.message : 'Saved settings could not be loaded.');
          setMessageIsError(true);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    void nativeCapture.getCapabilities().then((value) => { if (active) setCapabilities(value); }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loading) updateRecordingPreferences({ maxSessionDurationHours: preferences.maxSessionDurationHours });
  }, [loading, preferences.maxSessionDurationHours, updateRecordingPreferences]);

  const updateNotifications = (patch: Partial<DeepSleepPreferences['notifications']>) => {
    setPreferences((current) => ({
      ...current,
      notifications: { ...current.notifications, ...patch },
    }));
  };

  const save = async () => {
    setSaving(true);
    setMessage(null);
    setMessageIsError(false);
    try {
      // Never persist a response type this device cannot deliver (e.g. vibration without a vibrator).
      const mode = effectiveMode(preferences.snoreResponse, modeOptions(capabilities));
      const saved = await savePreferences({ ...preferences, snoreResponse: { ...preferences.snoreResponse, mode } });
      setPreferences(saved);
      await syncNativeResponse(saved);
      void enforceAudioRetention(saved).catch(() => undefined);
      try {
        await syncLocalNotifications(saved);
        setMessage('Your preferences have been saved on this device.');
      } catch (error) {
        setMessage(error instanceof Error ? error.message : 'Preferences saved, but reminders could not be scheduled.');
        setMessageIsError(true);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Your preferences could not be saved.');
      setMessageIsError(true);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
        <View style={[styles.loading, { backgroundColor: colors.background }]}><ActivityIndicator color="#245A48" /><Text style={[styles.body, { color: colors.muted }]}>Loading your settings…</Text></View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>YOUR CONTROL</Text>
        <Text style={[styles.title, { color: colors.text }]}>Privacy & settings</Text>
        <Text style={styles.body}>These preferences are stored locally on this device. No account or analytics are used.</Text>

        <SettingsSection title="Recording preferences" description="Maximum duration is enforced during recording. Raw-audio retention is enforced when the app opens and when you save; optional event clips are not available yet.">
          <View style={styles.row}>
            <View style={styles.flex}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Maximum session duration</Text>
              <Text style={[styles.helper, { color: colors.muted }]}>Choose a limit from 1 to 12 hours</Text>
            </View>
            <View style={styles.stepper}>
              <Pressable accessibilityRole="button" accessibilityLabel="Decrease maximum duration" onPress={() => setPreferences((current) => { const next = { ...current, maxSessionDurationHours: Math.max(1, current.maxSessionDurationHours - 1) }; updateRecordingPreferences({ maxSessionDurationHours: next.maxSessionDurationHours }); return next; })} style={[styles.stepButton, { backgroundColor: colors.accentSoft }]}><Text style={[styles.stepText, { color: colors.accent }]}>−</Text></Pressable>
              <Text style={[styles.stepValue, { color: colors.text }]}>{preferences.maxSessionDurationHours}h</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="Increase maximum duration" onPress={() => setPreferences((current) => { const next = { ...current, maxSessionDurationHours: Math.min(12, current.maxSessionDurationHours + 1) }; updateRecordingPreferences({ maxSessionDurationHours: next.maxSessionDurationHours }); return next; })} style={styles.stepButton}><Text style={styles.stepText}>+</Text></Pressable>
            </View>
          </View>
          <View style={[styles.separator, { backgroundColor: colors.border }]} />
          <Text style={styles.rowTitle}>Raw audio retention</Text>
          <Text style={styles.helper}>Encrypted audio older than this is deleted automatically (events and reports are kept). Process only keeps no audio.</Text>
          <View style={styles.chips}>
            {retentionOptions.map((days) => <SettingsChoice key={days} selected={preferences.rawAudioRetentionDays === days} label={days === 0 ? 'Process only' : `${days} days`} onPress={() => setPreferences((current) => ({ ...current, rawAudioRetentionDays: days }))} />)}
          </View>
          <View style={styles.separator} />
          <SettingsToggleRow title="Save event clips" description="Off by default. Optional audio-clip extraction is not available in this version." value={preferences.saveEventClips} onChange={(value) => setPreferences((current) => ({ ...current, saveEventClips: value }))} />
          {preferences.saveEventClips ? <>
            <Text style={[styles.rowTitle, styles.topSpace]}>Saved clip retention</Text>
            <View style={styles.chips}>
              {clipRetentionOptions.map((days) => <SettingsChoice key={days} selected={preferences.clipRetentionDays === days} label={`${days} days`} onPress={() => setPreferences((current) => ({ ...current, clipRetentionDays: days }))} />)}
            </View>
          </> : null}
          <Text style={[styles.footnote, { color: colors.warning }]}>Encrypted audio is stored locally only. Cleanup runs while the app is open, so audio may remain briefly after its period ends.</Text>
        </SettingsSection>

        <SettingsSection title="Snore response" description="Optional sound response, generated on-device without downloading music files.">
          <SettingsToggleRow
            title="Play gentle ambient sound"
            description="When snoring is detected, respond with the cue chosen below. Off by default; nothing plays unless this is on."
            value={preferences.snoreResponseEnabled}
            onChange={(value) => setPreferences((current) => ({ ...current, snoreResponseEnabled: value }))}
          />
          {preferences.snoreResponseEnabled ? (
            <SnoreResponseControls
              settings={preferences.snoreResponse}
              capabilities={capabilities}
              onChange={(snoreResponse) => setPreferences((current) => ({ ...current, snoreResponse }))}
            />
          ) : null}
          <Text style={[styles.footnote, { color: colors.muted }]}>This is an experimental sound cue, not a treatment for snoring. Playback may affect microphone analysis and does not guarantee that snoring will stop.</Text>
        </SettingsSection>

        <SettingsSection title="Local notifications" description="Reminders are private, local notifications. They never contain detected sound labels.">
          <SettingsToggleRow title="Session reminder" description="A gentle daily reminder to start a session." value={preferences.notifications.sessionReminderEnabled} onChange={(value) => updateNotifications({ sessionReminderEnabled: value })} />
          {preferences.notifications.sessionReminderEnabled ? <SettingsTimeField label="Reminder time" value={preferences.notifications.sessionReminderTime} onChange={(value) => updateNotifications({ sessionReminderTime: value })} /> : null}
          <View style={styles.separator} />
          <SettingsToggleRow title="Morning summary reminder" description="A reminder to open DeepSleep and review your night." value={preferences.notifications.morningSummaryEnabled} onChange={(value) => updateNotifications({ morningSummaryEnabled: value })} />
          {preferences.notifications.morningSummaryEnabled ? <SettingsTimeField label="Summary time" value={preferences.notifications.morningSummaryTime} onChange={(value) => updateNotifications({ morningSummaryTime: value })} /> : null}
        </SettingsSection>

        <SettingsSection title="Open-source notices" description="The on-device sound classifier and its category labels use third-party open-source components.">
          <Text style={[styles.rowTitle, { color: colors.text }]}>YAMNet audio-event classifier</Text>
          <Text style={styles.helper}>Google MediaPipe Tasks Audio · model distributed under Apache License 2.0. Inference runs on this device; the model is included in the Android app.</Text>
          <View style={styles.separator} />
          <Text style={[styles.rowTitle, { color: colors.text }]}>AudioSet ontology labels</Text>
          <Text style={styles.helper}>AudioSet class names are attributed to Google and licensed under Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).</Text>
          <Link href="https://research.google.com/audioset/" style={[styles.link, { color: colors.accent }]}>View AudioSet and label ontology</Link>
          <Link href="https://creativecommons.org/licenses/by-sa/4.0/" style={[styles.link, { color: colors.accent }]}>View CC BY-SA 4.0 licence</Link>
        </SettingsSection>

        <SettingsSection title="Appearance & history" description="The initial experience follows your device settings.">
          <View style={styles.row}>
            <View style={styles.flex}><Text style={styles.rowTitle}>Appearance</Text><Text style={styles.helper}>Automatic light / dark mode</Text></View>
            <Text style={[styles.value, { color: colors.accent }]}>System</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.row}>
            <View style={styles.flex}><Text style={styles.rowTitle}>Session history</Text><Text style={styles.helper}>Default local history window</Text></View>
            <Text style={styles.value}>7 days</Text>
          </View>
          <View style={styles.separator} />
          <View style={styles.row}>
            <View style={styles.flex}><Text style={styles.rowTitle}>Language</Text><Text style={styles.helper}>More languages can be added later</Text></View>
            <Text style={styles.value}>English</Text>
          </View>
        </SettingsSection>

        {message ? <Text accessibilityRole="alert" style={[styles.message, messageIsError && styles.error]}>{message}</Text> : null}
        <Pressable accessibilityRole="button" disabled={saving} onPress={() => void save()} style={[styles.saveButton, saving && styles.disabled]}>
          <Text style={styles.saveText}>{saving ? 'Saving securely…' : 'Save preferences'}</Text>
        </Pressable>
        <Link href="/consent" style={[styles.link, { color: colors.accent }]}>Review recording disclosure</Link>
        <Pressable accessibilityRole="button" onPress={() => {
          void withdrawConsent().then(() => setMessage('Recording consent withdrawn. Any active recording was stopped.')).catch((error: unknown) => {
            setMessage(error instanceof Error ? error.message : 'Consent could not be withdrawn. Stop the session and try again.');
            setMessageIsError(true);
          });
        }} style={styles.withdrawButton}>
          <Text style={styles.withdrawText}>Withdraw recording consent and stop capture</Text>
        </Pressable>
        <Text style={[styles.note, { color: colors.subtle }]}>Recording consent, microphone permission, optional clip saving and retention are separate choices. Scheduled recording is not available. You can delete a saved session from History; this removes its encrypted audio and local sound-event metadata.</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 22, paddingTop: 42, paddingBottom: 48 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 32, fontWeight: '700', marginTop: 12 },
  body: { color: '#6E7E75', fontSize: 13, lineHeight: 21, marginTop: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 48 },
  flex: { flex: 1 },
  rowTitle: { color: '#2C4438', fontSize: 13, fontWeight: '700' },
  helper: { color: '#84918A', fontSize: 11, lineHeight: 17, marginTop: 4 },
  value: { color: '#245A48', fontSize: 13, fontWeight: '700' },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepButton: { width: 32, height: 32, borderRadius: 10, backgroundColor: '#EDF4EF', alignItems: 'center', justifyContent: 'center' },
  stepText: { color: '#245A48', fontSize: 20, fontWeight: '600' },
  stepValue: { color: '#20372B', fontSize: 15, fontWeight: '700', minWidth: 25, textAlign: 'center' },
  separator: { height: 1, backgroundColor: '#EDF1EE', marginVertical: 13 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginTop: 10 },
  topSpace: { marginTop: 14 },
  footnote: { color: '#9A7A42', fontSize: 10, lineHeight: 16, marginTop: 14 },
  message: { color: '#245A48', fontSize: 12, lineHeight: 18, marginTop: 18 },
  error: { color: '#A13E32' },
  saveButton: { backgroundColor: '#245A48', alignItems: 'center', padding: 15, borderRadius: 13, marginTop: 20 },
  disabled: { opacity: 0.5 },
  saveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  link: { color: '#245A48', fontSize: 13, fontWeight: '700', marginTop: 20 },
  withdrawButton: { borderWidth: 1, borderColor: '#D9A39B', borderRadius: 12, padding: 13, marginTop: 16, alignItems: 'center' },
  withdrawText: { color: '#A13E32', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  note: { color: '#87958D', fontSize: 10, lineHeight: 16, marginTop: 14 },
});
