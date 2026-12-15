import { useCallback, useState } from 'react';
import { Link, useFocusEffect } from 'expo-router';
import { ActivityIndicator, Alert, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { deleteSessionAndAudio, listRecentSessions, type StoredSession } from '@/services/session-store';
import { useAppTheme } from '@/theme/use-app-theme';
import { nativeCapture } from '@/platform/audio/native-capture';
import { exportLocalData } from '@/services/local-export';

function duration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function HistoryScreen() {
  const { colors } = useAppTheme();
  const [sessions, setSessions] = useState<StoredSession[]>([]);
  const [candidateCounts, setCandidateCounts] = useState<Record<string, { total: number; reviewed: number }>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const exportData = useCallback(async () => {
    setExporting(true);
    setNotice(null);
    setError(null);
    try {
      const result = await exportLocalData();
      setNotice(`Exported ${result.sessions} session(s) without audio.`);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The export could not be created.');
    } finally {
      setExporting(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const recent = await listRecentSessions(7);
      setSessions(recent);
      const counts = await Promise.all(recent.map(async (session) => {
        const events = await nativeCapture.getSoundEvents(session.id).catch(() => []);
        return [session.id, { total: events.length, reviewed: events.filter((event) => event.reviewState !== 'unreviewed').length }] as const;
      }));
      setCandidateCounts(Object.fromEntries(counts));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your local session history could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, []);

  const removeSession = useCallback(async (item: StoredSession) => {
    setDeletingId(item.id);
    setError(null);
    try {
      const result = await deleteSessionAndAudio(item.id);
      if (!result.deleted) {
        setError('The recording could not be fully deleted. Its history entry has been kept so you can retry.');
        return;
      }
      setSessions((current) => current.filter((session) => session.id !== item.id));
      setCandidateCounts((current) => { const next = { ...current }; delete next[item.id]; return next; });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'This session could not be deleted.');
    } finally {
      setDeletingId(null);
    }
  }, []);

  useFocusEffect(useCallback(() => { void refresh(); }, [refresh]));

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>YOUR LOCAL DATA</Text>
        <Text style={[styles.title, { color: colors.text }]}>Last seven days</Text>
        <Text style={[styles.body, { color: colors.muted }]}>Saved recording sessions on this device. Recording duration is not a measure of sleep duration. No audio is uploaded.</Text>
        {loading ? <ActivityIndicator color={colors.accent} style={styles.loading} /> : null}
        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {!loading && !error && sessions.length === 0 ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>No saved sessions yet</Text>
            <Text style={[styles.body, { color: colors.muted }]}>Your completed and interrupted sessions will appear here after a recording has been saved.</Text>
          </View>
        ) : null}
        {sessions.map((item) => (
          <View key={item.id} style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{item.startedAtUtc ? new Date(item.startedAtUtc).toLocaleString() : 'Session date unavailable'}</Text>
            <View style={styles.row}>
              <Text style={[styles.meta, { color: colors.muted }]}>{duration(item.durationSeconds)}</Text>
              <Text style={[styles.status, { color: colors.accent }]}>{item.status.toUpperCase()}</Text>
            </View>
            {item.endedAtUtc ? <Text style={[styles.meta, { color: colors.subtle }]}>Ended {new Date(item.endedAtUtc).toLocaleTimeString()}</Text> : null}
            <Text style={[styles.meta, { color: colors.muted }]}>{candidateCounts[item.id]?.total ?? 0} possible sound events · {candidateCounts[item.id]?.reviewed ?? 0} reviewed</Text>
            <Link href={`/report?sessionId=${encodeURIComponent(item.id)}`} style={styles.link}>View session report</Link>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Delete session from ${item.startedAtUtc ? new Date(item.startedAtUtc).toLocaleDateString() : 'unknown date'}`}
              disabled={deletingId !== null}
              onPress={() => {
                Alert.alert(
                  'Delete this session?',
                  'The local recording and its session history will be deleted from this device. This cannot be undone.',
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => { void removeSession(item); } },
                  ],
                );
              }}
              style={[styles.deleteButton, deletingId === item.id && styles.disabled]}
            >
              <Text style={styles.deleteText}>{deletingId === item.id ? 'Deleting…' : 'Delete session and recording'}</Text>
            </Pressable>
          </View>
        ))}
        {notice ? <Text accessibilityRole="alert" style={[styles.body, { color: colors.accent }]}>{notice}</Text> : null}
        <Pressable accessibilityRole="button" disabled={exporting} onPress={() => void exportData()} style={[styles.deleteButton, exporting && styles.disabled]}>
          <Text style={[styles.deleteText, { color: colors.accent }]}>{exporting ? 'Preparing export…' : 'Export my data (no audio)'}</Text>
        </Pressable>
        <Link href="/session" style={styles.link}>Back to sleep recording</Link>
        <Link href="/settings" style={styles.link}>Privacy and retention settings</Link>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { fontSize: 31, fontWeight: '700', marginTop: 14 },
  body: { fontSize: 14, lineHeight: 22, marginTop: 10 },
  loading: { marginTop: 30 },
  card: { borderWidth: 1, borderRadius: 18, padding: 18, marginTop: 16 },
  cardTitle: { fontSize: 15, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 },
  meta: { fontSize: 13, marginTop: 8 },
  status: { fontSize: 11, fontWeight: '700', letterSpacing: 1 },
  error: { color: '#A13E32', marginTop: 18 },
  link: { fontSize: 14, fontWeight: '700', marginTop: 20, color: '#2F3C7E' },
  deleteButton: { borderWidth: 1, borderColor: '#D9A59B', borderRadius: 12, padding: 12, alignItems: 'center', marginTop: 14 },
  deleteText: { color: '#A13E32', fontWeight: '700', fontSize: 12 },
  disabled: { opacity: 0.5 },
});
