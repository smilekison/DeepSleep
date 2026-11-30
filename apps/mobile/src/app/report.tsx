import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { useAppTheme } from '@/theme/use-app-theme';

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function ReportScreen() {
  const { snapshot } = useRecordingSession();
  const { colors } = useAppTheme();
  const started = snapshot.startedAtUtc ? new Date(snapshot.startedAtUtc).toLocaleString() : 'Not recorded';
  const ended = snapshot.endedAtUtc ? new Date(snapshot.endedAtUtc).toLocaleString() : 'Session not finalised';
  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>SESSION REPORT</Text>
        <Text style={[styles.title, { color: colors.text }]}>Your night, clearly explained.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>These details reflect the current recording session stored in the app. Recording duration is not sleep duration.</Text>
        <View style={styles.grid}>
          <Metric label="Recording duration" value={formatDuration(snapshot.durationSeconds)} colors={colors} />
          <Metric label="Session status" value={snapshot.status.toUpperCase()} colors={colors} />
          <Metric label="Started" value={started} colors={colors} />
          <Metric label="Ended" value={ended} colors={colors} />
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Snoring and sound events</Text>
          <Text style={[styles.body, { color: colors.muted }]}>No verified snoring or environmental sound events are available yet. The recording file is not a snoring classification. Event detection will only be shown once an on-device model has been integrated and evaluated.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value, colors }: { label: string; value: string; colors: { surface: string; border: string; text: string; subtle: string } }) {
  return <View style={[styles.metric, { backgroundColor: colors.surface, borderColor: colors.border }]}><Text style={[styles.metricLabel, { color: colors.subtle }]}>{label}</Text><Text style={[styles.metricValue, { color: colors.text }]}>{value}</Text></View>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#F5F7F6' },
  content: { padding: 24, paddingTop: 48 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 31, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 14, lineHeight: 22, marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  metric: { width: '48%', flexGrow: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, borderColor: '#E3EAE5', borderWidth: 1 },
  metricLabel: { color: '#77867E', fontSize: 11 },
  metricValue: { color: '#20372B', fontSize: 16, fontWeight: '700', marginTop: 10 },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, borderColor: '#E3EAE5', borderWidth: 1, marginTop: 18 },
  cardTitle: { color: '#20372B', fontSize: 17, fontWeight: '700' },
});
