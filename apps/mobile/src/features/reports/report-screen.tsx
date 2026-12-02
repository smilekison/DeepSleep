import { useCallback, useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { useLocalSearchParams } from 'expo-router';
import { getCaptureCoverageSummary, getSessionById, type CaptureCoverageSummary, type StoredSession } from '@/services/session-store';
import { useAppTheme } from '@/theme/use-app-theme';
import { nativeCapture, type SoundEvent } from '@/platform/audio/native-capture';
import { exportSessionCsv, exportSessionPdf } from './session-export';

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function ReportScreen() {
  const { snapshot } = useRecordingSession();
  const params = useLocalSearchParams<{ sessionId?: string }>();
  const { colors } = useAppTheme();
  const [storedSession, setStoredSession] = useState<StoredSession | null>(null);
  const [coverage, setCoverage] = useState<CaptureCoverageSummary | null>(null);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<SoundEvent[]>([]);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const sessionId = params.sessionId ?? snapshot.sessionId;
  const sessionStartedAtUtc = storedSession?.startedAtUtc ?? snapshot.startedAtUtc;
  const sessionEndedAtUtc = storedSession?.endedAtUtc ?? snapshot.endedAtUtc;
  const sessionDurationSeconds = storedSession?.durationSeconds ?? snapshot.durationSeconds;
  const sessionStatus = storedSession?.status ?? snapshot.status;

  useEffect(() => {
    let active = true;
    if (!params.sessionId) {
      setStoredSession(null);
      return () => { active = false; };
    }
    void getSessionById(params.sessionId).then((record) => {
      if (active) setStoredSession(record);
    }).catch((cause) => {
      if (active) setCoverageError(cause instanceof Error ? cause.message : 'The selected session could not be loaded.');
    });
    return () => { active = false; };
  }, [params.sessionId]);

  const refreshCoverage = useCallback(async () => {
    if (!sessionId) {
      setCoverage(null);
      setCandidates([]);
      return;
    }
    try {
      const [summary, detected] = await Promise.all([
        getCaptureCoverageSummary(sessionId),
        nativeCapture.getSoundEvents(sessionId),
      ]);
      setCoverage(summary);
      setCandidates(detected);
      setCoverageError(null);
    } catch (cause) {
      setCoverageError(cause instanceof Error ? cause.message : 'Capture coverage could not be loaded.');
      setCandidates([]);
    }
  }, [sessionId]);

  const reviewCandidate = useCallback(async (eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain') => {
    if (!sessionId || reviewingId) return;
    setReviewingId(eventId);
    setReviewError(null);
    try {
      setCandidates(await nativeCapture.updateSoundEventReview(sessionId, eventId, reviewState));
    } catch (cause) {
      setReviewError(cause instanceof Error ? cause.message : 'The event review could not be saved.');
    } finally {
      setReviewingId(null);
    }
  }, [sessionId, reviewingId]);

  useEffect(() => { void refreshCoverage(); }, [refreshCoverage]);

  const exportCsv = useCallback(async () => {
    if (!sessionId || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      await exportSessionCsv({
        sessionId,
        startedAtUtc: sessionStartedAtUtc,
        endedAtUtc: sessionEndedAtUtc,
        durationSeconds: sessionDurationSeconds,
        coverage,
        events: candidates,
      });
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : 'CSV export failed.');
    } finally {
      setExporting(false);
    }
  }, [sessionId, exporting, sessionStartedAtUtc, sessionEndedAtUtc, sessionDurationSeconds, coverage, candidates]);

  const exportPdf = useCallback(async () => {
    if (!sessionId || exporting) return;
    setExporting(true);
    setExportError(null);
    try {
      await exportSessionPdf({
        sessionId,
        startedAtUtc: sessionStartedAtUtc,
        endedAtUtc: sessionEndedAtUtc,
        durationSeconds: sessionDurationSeconds,
        coverage,
        events: candidates,
      });
    } catch (cause) {
      setExportError(cause instanceof Error ? cause.message : 'PDF export failed.');
    } finally {
      setExporting(false);
    }
  }, [sessionId, exporting, sessionStartedAtUtc, sessionEndedAtUtc, sessionDurationSeconds, coverage, candidates]);

  const started = sessionStartedAtUtc ? new Date(sessionStartedAtUtc).toLocaleString() : 'Not recorded';
  const ended = sessionEndedAtUtc ? new Date(sessionEndedAtUtc).toLocaleString() : 'Session not finalised';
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
          <Metric label="Elapsed recording time" value={formatDuration(sessionDurationSeconds)} colors={colors} />
          <Metric label="Session status" value={sessionStatus.toUpperCase()} colors={colors} />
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
          <Text style={[styles.cardTitle, { color: colors.text }]}>Export this report</Text>
          <Text style={[styles.body, { color: colors.muted }]}>Share a PDF summary or CSV data file. Raw audio is never included.</Text>
          <View style={styles.reviewActions}>
            <Pressable accessibilityRole="button" disabled={!sessionId || exporting} onPress={() => void exportPdf()} style={[styles.exportButton, { backgroundColor: colors.accent }]}><Text style={styles.exportButtonText}>{exporting ? 'Preparing…' : 'Export PDF'}</Text></Pressable>
            <Pressable accessibilityRole="button" disabled={!sessionId || exporting} onPress={() => void exportCsv()} style={[styles.exportButton, { borderColor: colors.accent, borderWidth: 1 }]}><Text style={[styles.exportButtonText, { color: colors.accent }]}>Export CSV</Text></Pressable>
          </View>
          {exportError ? <Text accessibilityRole="alert" style={styles.error}>{exportError}</Text> : null}
        </View>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>On-device sound events</Text>
          <Text style={[styles.body, { color: colors.muted }]}>YAMNet classifies short audio windows locally using its AudioSet sound categories, including snoring and environmental sounds. Scores are model outputs, not calibrated medical probabilities. Review events with your own context; this is not a sleep-apnoea diagnosis.</Text>
          {reviewError ? <Text accessibilityRole="alert" style={styles.error}>{reviewError}</Text> : null}
          {candidates.length === 0 ? (
            <Text style={[styles.eventEmpty, { color: colors.subtle }]}>No sound events exceeded the configured model thresholds in this saved session.</Text>
          ) : candidates.map((event) => (
            <View key={event.id} style={[styles.event, { borderColor: colors.border }]}>
              <Text style={[styles.eventTitle, { color: colors.text }]}>{event.label} · {Math.round(event.score * 100)}% model score</Text>
              <Text style={[styles.body, { color: colors.muted }]}>{new Date(event.startedAtUtc).toLocaleTimeString()} – {new Date(event.endedAtUtc).toLocaleTimeString()}</Text>
              <Text style={[styles.eventMeta, { color: colors.subtle }]}>{(event.durationMs / 1000).toFixed(1)} seconds · {event.reviewState.replace('_', ' ')}</Text>
              <View style={styles.reviewActions}>
                <Text onPress={() => void reviewCandidate(event.id, 'confirmed')} accessibilityRole="button" style={[styles.reviewAction, { color: colors.accent }]}>{reviewingId === event.id ? 'Saving…' : event.type === 'snoring_candidate' ? 'Mark as snore' : 'Confirm label'}</Text>
                <Text onPress={() => void reviewCandidate(event.id, 'dismissed')} accessibilityRole="button" style={[styles.reviewAction, { color: colors.accent }]}>Not this sound</Text>
                <Text onPress={() => void reviewCandidate(event.id, 'uncertain')} accessibilityRole="button" style={[styles.reviewAction, { color: colors.accent }]}>Unsure</Text>
              </View>
            </View>
          ))}
          <Text style={[styles.eventMeta, { color: colors.subtle }]}>Model: YAMNet AudioSet {candidates[0]?.detectorVersion ?? 'yamnet-1'}. Results are not a medical diagnosis.</Text>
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
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },
  event: { borderTopWidth: 1, paddingTop: 14, marginTop: 14 },
  eventTitle: { fontSize: 13, fontWeight: '700' },
  eventMeta: { fontSize: 11, lineHeight: 17, marginTop: 6 },
  eventEmpty: { fontSize: 13, marginTop: 16 },
  reviewActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 },
  reviewAction: { fontSize: 12, fontWeight: '700', paddingVertical: 4 },
  exportButton: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  exportButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
});
