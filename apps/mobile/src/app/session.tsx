import { useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, SafeAreaView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { useAppTheme } from '@/theme/use-app-theme';

export default function SessionScreen() {
  const { colors } = useAppTheme();
  const { snapshot, busy, start, pause, resume, stop } = useRecordingSession();
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  const runAction = async (action: () => Promise<void>) => {
    setError(null);
    setActionBusy(true);
    try { await action(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'The recorder is not available.'); }
    finally { setActionBusy(false); }
  };

  const unavailable = snapshot.status === 'unavailable';
  const action = snapshot.status === 'recording' ? () => void runAction(pause)
    : snapshot.status === 'paused' ? () => void runAction(resume)
    : () => void runAction(start);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <View style={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>TONIGHT</Text>
        <Text style={[styles.title, { color: colors.text }]}>Ready when you are.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>Your overnight session remains under your control. The native platform service must report durable recording state before any capture can begin.</Text>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.subtle }]}>RECORDER STATUS</Text>
          <Text style={[styles.status, { color: colors.accent }]}>{snapshot.status.replace('-', ' ').toUpperCase()}</Text>
          <Text style={styles.body}>{snapshot.reason ?? 'Native recorder status will be shown here.'}</Text>
          {snapshot.gapCount > 0 ? <Text style={[styles.warning, { color: colors.warning }]}>{snapshot.gapCount} capture gap(s) detected. These will be shown in your report.</Text> : null}
          <Pressable disabled={busy || actionBusy || unavailable} accessibilityRole="button" onPress={action} style={[styles.button, (busy || actionBusy || unavailable) && styles.disabled]}>
            <Text style={styles.buttonText}>{actionBusy ? 'Please wait…' : snapshot.status === 'recording' ? 'Pause session' : snapshot.status === 'paused' ? 'Resume session' : unavailable ? 'Recorder not installed' : 'Start session'}</Text>
          </Pressable>
          {snapshot.status === 'recording' || snapshot.status === 'paused' ? (
            <Pressable disabled={busy || actionBusy} accessibilityRole="button" onPress={() => void runAction(stop)} style={styles.stopButton}><Text style={styles.stopText}>Stop and finalise</Text></Pressable>
          ) : null}
          {error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error}</Text> : null}
        </View>
        <Link href="/settings" style={[styles.link, { color: colors.accent }]}>Privacy and settings</Link>
        <Link href="/report" style={styles.link}>Example report layout</Link>
      </View>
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
  status: { color: '#8B6D35', fontSize: 22, fontWeight: '700', marginTop: 12 },
  button: { backgroundColor: '#245A48', padding: 15, alignItems: 'center', borderRadius: 14, marginTop: 20 },
  disabled: { opacity: 0.4 },
  buttonText: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  stopButton: { alignItems: 'center', padding: 14 },
  stopText: { color: '#9C493B', fontWeight: '700', fontSize: 13 },
  link: { color: '#245A48', fontSize: 14, fontWeight: '700', marginTop: 20 },
  warning: { color: '#936D2E', fontSize: 12, lineHeight: 18, marginTop: 12 },
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },
});
