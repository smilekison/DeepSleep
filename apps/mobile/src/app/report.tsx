import { useCallback, useEffect, useState } from 'react';
import { SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { getCaptureCoverageSummary, type CaptureCoverageSummary } from '@/services/session-store';
import { useAppTheme } from '@/theme/use-app-theme';\nimport { nativeCapture, type SnoreCandidateEvent } from '@/platform/audio/native-capture';

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function ReportScreen() {
  const { snapshot } = useRecordingSession();
  const { colors } = useAppTheme();
  const [coverage, setCoverage] = useState<CaptureCoverageSummary | null>(null);
  const [coverageError, setCoverageError] = useState<string | null>(null);\n  const [candidates, setCandidates] = useState<SnoreCandidateEvent[]>([]);
  const sessionId = snapshot.sessionId;

  const refreshCoverage = useCallback(async () => {
    if (!sessionId) {
      setCoverage(null);
      return;
    }
    try {
      setCoverage(await getCaptureCoverageSummary(sessionId));
      setCoverageError(null);
    } catch (cause) {
      setCoverageError(cause instanceof Error ? cause.message : 'Capture coverage could not be loaded.');\n      setCandidates([]);
    }
  }, [sessionId]);

  useEffect(() => { void refreshCoverage(); }, [refreshCoverage]);

  const started = snapshot.startedAtUtc ? new Date(snapshot.startedAtUtc).toLocaleString() : 'Not recorded';
  const ended = snapshot.endedAtUtc ? new Date(snapshot.endedAtUtc).toLocaleString() : 'Session not finalised';
  const coverageLabel = coverage?.coveragePercent === null || coverage === null
    ? 'Not available'
    : `${coverage.coveragePercent}%`;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>SESSION REPORT</Text>
        <Text style={[styles.title, { color: colors.text }]}>Your night, clearly explained.</Text>
        <Text style={[styles.body, { color: colors.muted }]}>These values describe the audio capture session, not sleep duration or a clinical sleep assessment.</Text>
        <View style={styles.grid}>
          <Metric label="Elapsed recording time" value={formatDuration(snapshot.durationSeconds)} colors={colors} />
          <Metric label="Session status" value={snapshot.status.toUpperCase()} colors={colors} />
          <Metric label="Started" value={started} colors={colors} />
          <Metric label="Ended" value={ended} colors={colors} />
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Observed audio coverage</Text>
          <Text style={[styles.body, { color: colors.muted }]}>Coverage is calculated from saved audio segment boundaries. A missing segment is unknown capture time, not proof that you were asleep or awake.</Text>
          {coverageError ? <Text accessibilityRole="alert" style={styles.error}>{coverageError}</Text> : null}
          <View style={styles.coverageGrid}>
            <Metric label="Coverage" value={coverageLabel} colors={colors} />
            <Metric label="Captured segments" value={String(coverage?.segmentCount ?? 0)} colors={colors} />
            <Metric label="Measured capture" value={formatDuration(coverage?.capturedSeconds ?? 0)} colors={colors} />
            <Metric label="Known gaps" value={formatDuration(coverage?.gapSeconds ?? 0)} colors={colors} />
          </View>
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>Possible snore-like sounds</Text>
          <Text style={[styles.body, { color: colors.muted }]}>These are local acoustic candidates from a conservative periodic-sound heuristic, not confirmed snoring and not a medical assessment. Fans, engines, speech and other rhythmic sounds can trigger false positives. Review each candidate with your own context.</Text>
          {candidates.length === 0 ? (
            <Text style={[styles.eventEmpty, { color: colors.subtle }]}>No candidate segments were detected in the saved session.</Text>
          ) : candidates.map((event) => (
            <View key={event.id} style={[styles.event, { borderColor: colors.border }]}>
              <Text style={[styles.eventTitle, { color: colors.text }]}>Possible snore-like sound · {Math.round(event.confidence * 100)}% heuristic score</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{new Date(event.startedAtUtc).toLocaleTimeString()} – {new Date(event.endedAtUtc).toLocaleTimeString()}</Text>
              <Text style={[styles.eventMeta, { color: colors.subtle }]}>{(event.durationMs / 1000).toFixed(1)} seconds · {event.reviewState.replace('_', ' ')}</Text>
            </View>
          ))}
          <Text style={[styles.eventMeta, { color: colors.subtle }]}>Detector: periodic low-frequency heuristic {candidates[0]?.detectorVersion ?? '1.0.0'}. Not a trained ML model.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function Metric({ label, value, colors }: { label: string; value: string; colors: { surface: string; border: string; text: string; subtle: string } }) {
  return (
    <View style={[styles.metric, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.metricLabel, { color: colors.subtle }]}>{label}</Text>
      <Text style={[styles.metricValue, { color: colors.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingTop: 48, paddingBottom: 56 },
  eyebrow: { color: '#5A7B6A', fontSize: 11, fontWeight: '700', letterSpacing: 2 },
  title: { color: '#172A22', fontSize: 31, fontWeight: '700', marginTop: 14 },
  body: { color: '#6E7E75', fontSize: 14, lineHeight: 22, marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 24 },
  coverageGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  metric: { width: '48%', flexGrow: 1, backgroundColor: '#FFFFFF', padding: 16, borderRadius: 16, borderColor: '#E3EAE5', borderWidth: 1 },
  metricLabel: { color: '#77867E', fontSize: 11 },
  metricValue: { color: '#20372B', fontSize: 16, fontWeight: '700', marginTop: 10 },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 18, borderColor: '#E3EAE5', borderWidth: 1, marginTop: 18 },
  cardTitle: { color: '#20372B', fontSize: 17, fontWeight: '700' },
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },\n  event: { borderTopWidth: 1, paddingTop: 14, marginTop: 14 },\n  eventTitle: { fontSize: 13, fontWeight: '700' },\n  eventMeta: { fontSize: 11, lineHeight: 17, marginTop: 6 },\n  eventEmpty: { fontSize: 13, marginTop: 16 },
});
