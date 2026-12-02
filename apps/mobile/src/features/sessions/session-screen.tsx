import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { useAppTheme } from '@/theme/use-app-theme';

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function SessionScreen() {
  const { snapshot, busy, start, pause, resume, stop } = useRecordingSession();
  const { colors } = useAppTheme();
  const [error, setError] = useState<string | null>(null);

  const runAction = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The recording action failed.');
    }
  };

  const isActive = snapshot.status === 'recording' || snapshot.status === 'paused';
  const primaryAction = snapshot.status === 'recording' ? pause : snapshot.status === 'paused' ? resume : start;
  const primaryLabel = snapshot.status === 'recording' ? 'Pause recording'
    : snapshot.status === 'paused' ? 'Resume recording'
    : snapshot.status === 'preparing' ? 'Preparing…'
    : snapshot.status === 'finalising' ? 'Saving recording…'
    : snapshot.status === 'completed' ? 'Start another night'
    : 'Start sleep recording';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>TONIGHT · SLEEP TRACKING</Text>
        <Text style={[styles.title, { color: colors.text }]}>Settle in. We’ll listen.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>Place your phone beside the bed on a stable surface. Keep the microphone uncovered. Charging is recommended for a full night.</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.subtle }]}>RECORDING STATUS</Text>
          <Text style={[styles.status, { color: colors.text }]}>{snapshot.status.replace('-', ' ').toUpperCase()}</Text>
          {snapshot.status === 'recording' ? <Text style={[styles.body, { color: colors.accent }]}>Microphone foreground service active · keep the notification visible</Text> : null}
          {snapshot.status === 'recording' && snapshot.detectionStatus === 'ready' ? <Text style={[styles.body, { color: colors.accent }]}>On-device YAMNet sound analysis active · audio remains on this device</Text> : null}
          {snapshot.status === 'recording' && snapshot.detectionStatus === 'unavailable' ? <Text accessibilityRole="alert" style={styles.error}>Audio recording continues, but sound analysis is unavailable: {snapshot.detectionReason ?? 'the model could not be loaded.'}</Text> : null}
          <Text style={[styles.timer, { color: colors.accent }]}>{formatDuration(snapshot.durationSeconds)}</Text>
          <Text style={[styles.body, { color: colors.muted }]}>Elapsed committed audio time. This is not a measurement of how long you slept.</Text>
          {snapshot.lastCommittedAudioAtUtc ? <Text style={[styles.body, { color: colors.muted }]}>Last secure audio chunk: {new Date(snapshot.lastCommittedAudioAtUtc).toLocaleTimeString()}</Text> : null}
          {snapshot.gapCount > 0 ? <Text style={styles.error}>Capture warnings: {snapshot.gapCount}. Review this session before relying on its coverage.</Text> : null}
          <Pressable disabled={busy || snapshot.status === 'preparing' || snapshot.status === 'finalising'} accessibilityRole="button" onPress={() => void runAction(primaryAction)} style={[styles.button, (busy || snapshot.status === 'preparing' || snapshot.status === 'finalising') && styles.disabled]}>
            <Text style={styles.buttonText}>{busy ? 'Please wait…' : primaryLabel}</Text>
          </Pressable>
          {isActive ? <Pressable disabled={busy} accessibilityRole="button" onPress={() => void runAction(stop)} style={styles.stopButton}><Text style={styles.stopText}>Stop and save recording</Text></Pressable> : null}
          {error || snapshot.error ? <Text accessibilityRole="alert" style={styles.error}>{error ?? snapshot.error}</Text> : null}
        </View>
        {snapshot.status === 'completed' ? (
          <View style={[styles.savedCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.savedTitle, { color: colors.text }]}>Recording saved on this device</Text>
            <Text style={[styles.body, { color: colors.muted }]}>Duration: {formatDuration(snapshot.durationSeconds)}</Text>
            <Text style={[styles.path, { color: colors.subtle }]} numberOfLines={3}>{snapshot.recordingUri ?? 'Recording file path unavailable'}</Text>
            <Text style={[styles.body, { color: colors.muted }]}>YAMNet analyses short audio windows on this device and reports possible snoring and environmental sound events in your session report. Model scores are not calibrated medical probabilities and are not a medical assessment. Encrypted audio stays on this device; no audio is uploaded.</Text>
          </View>
        ) : null}
        <Link href="/report" style={styles.link}>View session report</Link>
        <Link href="/history" style={styles.link}>View 7-day session history</Link>
        <Link href="/settings" style={styles.link}>Privacy and settings</Link>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 32, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 14, lineHeight: 22, marginTop: 10 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 22, borderWidth: 1, borderColor: '#E3EAE5', padding: 22, marginTop: 30 },
  label: { color: '#87958D', fontSize: 10, fontWeight: '700', letterSpacing: 1.6 },
  status: { fontSize: 18, fontWeight: '700', marginTop: 12 },
  timer: { fontSize: 40, fontWeight: '700', marginTop: 12, fontVariant: ['tabular-nums'] },
  button: { backgroundColor: '#245A48', padding: 16, alignItems: 'center', borderRadius: 14, marginTop: 20 },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  stopButton: { alignItems: 'center', padding: 14 },
  stopText: { color: '#9C493B', fontWeight: '700', fontSize: 13 },
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },
  savedCard: { padding: 18, borderRadius: 18, borderWidth: 1, marginTop: 16 },
  savedTitle: { fontWeight: '700', fontSize: 15 },
  path: { fontSize: 10, lineHeight: 16, marginTop: 8 },
  link: { color: '#245A48', fontSize: 14, fontWeight: '700', marginTop: 20 },
});
