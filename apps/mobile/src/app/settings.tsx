import { useEffect, useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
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
import { useRecordingSession } from '@/features/sessions/recording-provider';

const retentionOptions = [0, 1, 3, 7, 14, 30] as const;
const clipRetentionOptions = [1, 3, 7, 14, 30] as const;

export default function SettingsScreen() {
  const { colors } = useAppTheme();
  const { updateRecordingPreferences, withdrawConsent } = useRecordingSession();
  const [preferences, setPreferences] = useState<DeepSleepPreferences>(DEFAULT_PREFERENCES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [messageIsError, setMessageIsError] = useState(false);

  useEffect(() => {
    let active = true;
    void loadPreferences()
      .then((saved) => {
        if (active) setPreferences(saved);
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
      const saved = await savePreferences(preferences);
      setPreferences(saved);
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

        <Section title="Recording preferences" description="Maximum duration is enforced during recording. Retention and optional event-clip preferences are saved but not automatically enforced yet.">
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
          <Text style={styles.helper}>Choose your intended retention period. Until automatic cleanup is implemented, remove old sessions manually from History.</Text>
          <View style={styles.chips}>
            {retentionOptions.map((days) => <Choice key={days} selected={preferences.rawAudioRetentionDays === days} label={days === 0 ? 'Process only' : `${days} days`} onPress={() => setPreferences((current) => ({ ...current, rawAudioRetentionDays: days }))} />)}
          </View>
          <View style={styles.separator} />
          <ToggleRow title="Save event clips" description="Off by default. Optional audio-clip extraction is not available in this version." value={preferences.saveEventClips} onChange={(value) => setPreferences((current) => ({ ...current, saveEventClips: value }))} />
          {preferences.saveEventClips ? <>
            <Text style={[styles.rowTitle, styles.topSpace]}>Saved clip retention</Text>
            <View style={styles.chips}>
              {clipRetentionOptions.map((days) => <Choice key={days} selected={preferences.clipRetentionDays === days} label={`${days} days`} onPress={() => setPreferences((current) => ({ ...current, clipRetentionDays: days }))} />)}
            </View>
          </> : null}
          <Text style={[styles.footnote, { color: colors.warning }]}>Encrypted audio is stored locally. Automatic retention enforcement and optional event-clip extraction are not yet implemented; these settings are saved but do not delete or trim existing recordings.</Text>
        </Section>

        <Section title="Local notifications" description="Reminders are private, local notifications. They never contain detected sound labels.">
          <ToggleRow title="Session reminder" description="A gentle daily reminder to start a session." value={preferences.notifications.sessionReminderEnabled} onChange={(value) => updateNotifications({ sessionReminderEnabled: value })} />
          {preferences.notifications.sessionReminderEnabled ? <TimeField label="Reminder time" value={preferences.notifications.sessionReminderTime} onChange={(value) => updateNotifications({ sessionReminderTime: value })} /> : null}
          <View style={styles.separator} />
          <ToggleRow title="Morning summary reminder" description="A reminder to open DeepSleep and review your night." value={preferences.notifications.morningSummaryEnabled} onChange={(value) => updateNotifications({ morningSummaryEnabled: value })} />
          {preferences.notifications.morningSummaryEnabled ? <TimeField label="Summary time" value={preferences.notifications.morningSummaryTime} onChange={(value) => updateNotifications({ morningSummaryTime: value })} /> : null}
        </Section>

        <Section title="Open-source notices" description="The on-device sound classifier and its category labels use third-party open-source components.">
          <Text style={[styles.rowTitle, { color: colors.text }]}>YAMNet audio-event classifier</Text>
          <Text style={styles.helper}>Google MediaPipe Tasks Audio · model distributed under Apache License 2.0. Inference runs on this device; the model is included in the Android app.</Text>
          <View style={styles.separator} />
          <Text style={[styles.rowTitle, { color: colors.text }]}>AudioSet ontology labels</Text>
          <Text style={styles.helper}>AudioSet class names are attributed to Google and licensed under Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).</Text>
          <Link href="https://research.google.com/audioset/" style={[styles.link, { color: colors.accent }]}>View AudioSet and label ontology</Link>
          <Link href="https://creativecommons.org/licenses/by-sa/4.0/" style={[styles.link, { color: colors.accent }]}>View CC BY-SA 4.0 licence</Link>
        </Section>

        <Section title="Appearance & history" description="The initial experience follows your device settings.">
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
        </Section>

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

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  const { colors } = useAppTheme();
  return <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
    <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
    <Text style={styles.helper}>{description}</Text>
    <View style={styles.sectionContent}>{children}</View>
  </View>;
}

function ToggleRow({ title, description, value, onChange }: { title: string; description: string; value: boolean; onChange: (value: boolean) => void }) {
  const { colors } = useAppTheme();
  return <View style={styles.row}>
    <View style={styles.flex}><Text style={styles.rowTitle}>{title}</Text><Text style={styles.helper}>{description}</Text></View>
    <Switch accessibilityLabel={title} value={value} onValueChange={onChange} trackColor={{ false: '#D9E1DC', true: '#91B6A2' }} thumbColor={value ? '#245A48' : '#FFFFFF'} />
  </View>;
}

function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  const { colors } = useAppTheme();
  return <View style={styles.timeRow}>
    <Text style={styles.helper}>{label} (24-hour)</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} keyboardType="numbers-and-punctuation" maxLength={5} placeholder="07:00" style={[styles.timeInput, { backgroundColor: colors.input, borderColor: colors.border, color: colors.text }]} />
  </View>;
}

function Choice({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const { colors } = useAppTheme();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress} style={[styles.choice, { borderColor: colors.border }, selected && { backgroundColor: colors.accentSoft, borderColor: colors.accent }]}>
    <Text style={[styles.choiceText, { color: selected ? colors.accent : colors.muted }]}>{label}</Text>
  </Pressable>;
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 22, paddingTop: 42, paddingBottom: 48 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 32, fontWeight: '700', marginTop: 12 },
  body: { color: '#6E7E75', fontSize: 13, lineHeight: 21, marginTop: 8 },
  section: { backgroundColor: '#FFFFFF', borderColor: '#E3EAE5', borderWidth: 1, borderRadius: 18, padding: 17, marginTop: 18 },
  sectionTitle: { color: '#20372B', fontSize: 16, fontWeight: '700' },
  sectionContent: { marginTop: 14 },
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
  choice: { borderRadius: 10, borderWidth: 1, borderColor: '#DCE5DF', paddingHorizontal: 10, paddingVertical: 8 },
  choiceSelected: { borderColor: '#245A48', backgroundColor: '#EAF3ED' },
  choiceText: { color: '#697A70', fontSize: 11, fontWeight: '600' },
  choiceTextSelected: { color: '#245A48' },
  topSpace: { marginTop: 14 },
  footnote: { color: '#9A7A42', fontSize: 10, lineHeight: 16, marginTop: 14 },
  timeRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  timeInput: { minWidth: 76, borderWidth: 1, borderColor: '#DCE5DF', borderRadius: 9, paddingHorizontal: 10, paddingVertical: 7, textAlign: 'center', color: '#20372B', fontSize: 13 },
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
