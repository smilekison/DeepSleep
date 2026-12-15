import { useEffect, useState } from 'react';
import { Link } from 'expo-router';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRecordingSession } from '@/features/sessions/use-recording-session';
import { fonts, useAppTheme } from '@/theme/use-app-theme';
import { describeCaptureHealth, formatCoverage, type HealthLevel } from './capture-health';

function formatDuration(seconds: number): string {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainder = seconds % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

const checklist = [
  'Plug in your phone. A full night of listening uses real battery.',
  'Lay it on a stable surface near your pillow with the microphone uncovered.',
  'Leave DeepSleep running. Closing it from the app switcher ends the recording.',
];

export default function SessionScreen() {
  const { snapshot, busy, start, pause, resume, stop } = useRecordingSession();
  const { colors } = useAppTheme();
  const [error, setError] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const isActive = snapshot.status === 'recording' || snapshot.status === 'paused';
  useEffect(() => {
    if (!isActive) return undefined;
    const timer = setInterval(() => setNowMs(Date.now()), 5000);
    return () => clearInterval(timer);
  }, [isActive]);

  const runAction = async (action: () => Promise<void>) => {
    setError(null);
    try {
      await action();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'The recording action failed.');
    }
  };

  const health = describeCaptureHealth({
    status: snapshot.status,
    startedAtUtc: snapshot.startedAtUtc,
    capturedSeconds: snapshot.durationSeconds,
    lastCommittedAudioAtUtc: snapshot.lastCommittedAudioAtUtc,
    gapCount: snapshot.gapCount,
    detectionStatus: snapshot.detectionStatus,
    nowMs,
  });
  const levelColor: Record<HealthLevel, string> = {
    good: colors.accent, attention: colors.warning, problem: colors.danger, neutral: colors.muted,
  };
  const waiting = busy || snapshot.status === 'preparing' || snapshot.status === 'finalising';
  const primaryAction = snapshot.status === 'recording' ? pause : snapshot.status === 'paused' ? resume : start;
  const primaryLabel = snapshot.status === 'recording' ? 'Pause'
    : snapshot.status === 'paused' ? 'Resume'
    : snapshot.status === 'preparing' ? 'Getting ready…'
    : snapshot.status === 'finalising' ? 'Saving…'
    : snapshot.status === 'completed' ? 'Start another night'
    : 'Start tonight';
  const showChecklist = !isActive && snapshot.status !== 'preparing' && snapshot.status !== 'finalising';

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text accessibilityRole="header" style={[styles.title, { color: colors.text, fontFamily: fonts.display }]}>
          {isActive ? 'Sleep well.' : 'Ready when you are.'}
        </Text>
        <Text style={[styles.lede, { color: colors.muted }]}>
          Free, with no account. Your audio is analysed on this phone and never uploaded.
        </Text>

        <View style={[styles.hero, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text accessibilityLabel={`Audio captured: ${formatDuration(snapshot.durationSeconds)}`} style={[styles.clock, { color: colors.text, fontFamily: fonts.display }]}>
            {formatDuration(snapshot.durationSeconds)}
          </Text>
          <Text style={[styles.clockNote, { color: colors.subtle }]}>Audio captured. This is not how long you slept.</Text>

          <View accessibilityLiveRegion="polite" style={styles.healthRow}>
            <View style={[styles.dot, { backgroundColor: levelColor[health.level] }]} />
            <View style={styles.flex}>
              <Text style={[styles.healthHeadline, { color: colors.text }]}>{health.headline}</Text>
              <Text style={[styles.healthDetail, { color: colors.muted }]}>{health.detail}</Text>
            </View>
          </View>

          {isActive || snapshot.status === 'completed' ? (
            <View style={styles.coverage}>
              <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round((health.coverage ?? 0) * 100) }} style={[styles.track, { backgroundColor: colors.accentSoft }]}>
                <View style={[styles.fill, { width: `${Math.round((health.coverage ?? 0) * 100)}%`, backgroundColor: levelColor[health.level === 'neutral' ? 'good' : health.level] }]} />
              </View>
              <Text style={[styles.coverageText, { color: colors.muted }]}>{formatCoverage(health.coverage)}</Text>
            </View>
          ) : null}

          <Pressable
            disabled={waiting}
            accessibilityRole="button"
            accessibilityState={{ disabled: waiting }}
            onPress={() => void runAction(primaryAction)}
            style={({ pressed }) => [styles.button, { backgroundColor: colors.accent }, waiting && styles.disabled, pressed && styles.pressed]}
          >
            <Text style={[styles.buttonText, { color: colors.onAccent }]}>{busy ? 'One moment…' : primaryLabel}</Text>
          </Pressable>
          {isActive ? (
            <Pressable disabled={busy} accessibilityRole="button" onPress={() => void runAction(stop)} style={styles.stopButton}>
              <Text style={[styles.stopText, { color: colors.danger }]}>Stop and save</Text>
            </Pressable>
          ) : null}
          {error || snapshot.error ? <Text accessibilityRole="alert" style={[styles.error, { color: colors.danger }]}>{error ?? snapshot.error}</Text> : null}
        </View>

        {showChecklist ? (
          <View style={styles.checklist}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Before you sleep</Text>
            {checklist.map((item) => (
              <View key={item} style={styles.checkRow}>
                <View style={[styles.bullet, { backgroundColor: colors.accent }]} />
                <Text style={[styles.checkText, { color: colors.muted }]}>{item}</Text>
              </View>
            ))}
          </View>
        ) : null}

        {snapshot.status === 'completed' ? (
          <View style={[styles.savedCard, { backgroundColor: colors.accentSoft }]}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Your night is saved on this phone</Text>
            <Text style={[styles.checkText, { color: colors.muted }]}>
              Open the report to review possible snoring and other sounds. Detection scores are model estimates, not a medical assessment.
            </Text>
          </View>
        ) : null}

        <View style={styles.links}>
          <Link href="/report" style={[styles.link, { color: colors.accent }]}>Report</Link>
          <Link href="/history" style={[styles.link, { color: colors.accent }]}>History</Link>
          <Link href="/settings" style={[styles.link, { color: colors.accent }]}>Settings</Link>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: 24, paddingTop: 56, paddingBottom: 48 },
  flex: { flex: 1 },
  title: { fontSize: 38, lineHeight: 44, fontWeight: '600' },
  lede: { fontSize: 15, lineHeight: 23, marginTop: 10, maxWidth: 420 },
  hero: { borderRadius: 28, borderWidth: 1, padding: 24, marginTop: 28 },
  clock: { fontSize: 56, lineHeight: 64, fontWeight: '500', fontVariant: ['tabular-nums'] },
  clockNote: { fontSize: 12, lineHeight: 18, marginTop: 4 },
  healthRow: { flexDirection: 'row', gap: 12, marginTop: 24, alignItems: 'flex-start' },
  dot: { width: 10, height: 10, borderRadius: 5, marginTop: 6 },
  healthHeadline: { fontSize: 16, fontWeight: '700' },
  healthDetail: { fontSize: 14, lineHeight: 21, marginTop: 2 },
  coverage: { marginTop: 18 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden' },
  fill: { height: 8, borderRadius: 4 },
  coverageText: { fontSize: 12, marginTop: 8 },
  button: { minHeight: 56, borderRadius: 18, alignItems: 'center', justifyContent: 'center', marginTop: 26, paddingHorizontal: 20 },
  buttonText: { fontSize: 17, fontWeight: '700' },
  disabled: { opacity: 0.45 },
  pressed: { opacity: 0.85 },
  stopButton: { minHeight: 48, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  stopText: { fontSize: 15, fontWeight: '700' },
  error: { fontSize: 14, lineHeight: 21, marginTop: 12 },
  checklist: { marginTop: 28 },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: 10 },
  checkRow: { flexDirection: 'row', gap: 12, marginTop: 8, alignItems: 'flex-start' },
  bullet: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
  checkText: { flex: 1, fontSize: 14, lineHeight: 22 },
  savedCard: { borderRadius: 20, padding: 20, marginTop: 24 },
  links: { flexDirection: 'row', gap: 28, marginTop: 32 },
  link: { fontSize: 16, fontWeight: '700', paddingVertical: 12 },
});
