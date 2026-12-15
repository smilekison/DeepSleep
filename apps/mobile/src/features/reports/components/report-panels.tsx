import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { SoundEvent } from '@/platform/audio/native-capture';
import { SurfaceCard } from '@/components';

export interface ReportPalette {
  text: string;
  muted: string;
  subtle: string;
  accent: string;
  surface: string;
  border: string;
}

export function SoundEventList({ events, colors, reviewingId, error, onReview }: {
  events: SoundEvent[];
  colors: ReportPalette;
  reviewingId: string | null;
  error: string | null;
  onReview: (eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain') => void;
}) {
  return (
    <SurfaceCard style={styles.cardShell}>
      <Text style={[styles.cardTitle, { color: colors.text }]}>On-device sound events</Text>
      <Text style={[styles.body, { color: colors.muted }]}>YAMNet classifies short audio windows locally using its AudioSet sound categories, including snoring and environmental sounds. Scores are model outputs, not calibrated medical probabilities. Review events with your own context; this is not a sleep-apnoea diagnosis.</Text>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      {events.length === 0 ? (
        <Text style={[styles.empty, { color: colors.subtle }]}>No sound events exceeded the configured model thresholds in this saved session.</Text>
      ) : events.map((event) => event.type === 'snore_response' ? (
        <View key={event.id} style={[styles.event, { borderColor: colors.border }]}>
          <Text style={[styles.eventTitle, { color: colors.text }]}>DeepSleep response � {event.label.replace(':', ' ').replace(/_/g, ' ')}</Text>
          <Text style={[styles.body, { color: colors.muted }]}>{new Date(event.startedAtUtc).toLocaleTimeString()}{event.detail ? ' � ' + event.detail : ''}</Text>
        </View>
      ) : (
        <View key={event.id} style={[styles.event, { borderColor: colors.border }]}>
          <Text style={[styles.eventTitle, { color: colors.text }]}>{event.label} · {Math.round(event.score * 100)}% model score</Text>
          <Text style={[styles.body, { color: colors.muted }]}>{new Date(event.startedAtUtc).toLocaleTimeString()} – {new Date(event.endedAtUtc).toLocaleTimeString()}</Text>
          <Text style={[styles.meta, { color: colors.subtle }]}>{(event.durationMs / 1000).toFixed(1)} seconds · {event.reviewState.replace('_', ' ')}</Text>
          <View style={styles.actions}>
            <ReviewButton label={event.type === 'snoring_candidate' ? 'Mark as snore' : 'Confirm label'} disabled={reviewingId !== null} busy={reviewingId === event.id} color={colors.accent} onPress={() => onReview(event.id, 'confirmed')} />
            <ReviewButton label="Not this sound" disabled={reviewingId !== null} color={colors.accent} onPress={() => onReview(event.id, 'dismissed')} />
            <ReviewButton label="Unsure" disabled={reviewingId !== null} color={colors.accent} onPress={() => onReview(event.id, 'uncertain')} />
          </View>
        </View>
      ))}
      <Text style={[styles.meta, { color: colors.subtle }]}>Model: YAMNet AudioSet {events[0]?.detectorVersion ?? 'yamnet-1'}. Results are not a medical diagnosis.</Text>
    </SurfaceCard>
  );
}

function ReviewButton({ label, color, disabled, busy = false, onPress }: {
  label: string;
  color: string;
  disabled: boolean;
  busy?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }}
      disabled={disabled} onPress={onPress} style={[styles.reviewButton, disabled && styles.disabled]}>
      <Text style={[styles.reviewButtonText, { color }]}>{busy ? 'Saving…' : label}</Text>
    </Pressable>
  );
}

export function ReportExportPanel({ colors, exporting, error, disabled, onPdf, onCsv }: {
  colors: ReportPalette;
  exporting: boolean;
  error: string | null;
  disabled: boolean;
  onPdf: () => void;
  onCsv: () => void;
}) {
  return (
    <SurfaceCard style={styles.cardShell}>
      <Text style={[styles.cardTitle, { color: colors.text }]}>Export this report</Text>
      <Text style={[styles.body, { color: colors.muted }]}>Share a PDF summary or CSV data file. Raw audio is never included.</Text>
      <View style={styles.actions}>
        <Pressable accessibilityRole="button" disabled={disabled || exporting} onPress={onPdf}
          style={[styles.exportButton, { backgroundColor: colors.accent }, (disabled || exporting) && styles.disabled]}>
          <Text style={styles.exportButtonText}>{exporting ? 'Preparing…' : 'Export PDF'}</Text>
        </Pressable>
        <Pressable accessibilityRole="button" disabled={disabled || exporting} onPress={onCsv}
          style={[styles.exportButton, { borderColor: colors.accent, borderWidth: 1 }, (disabled || exporting) && styles.disabled]}>
          <Text style={[styles.exportButtonText, { color: colors.accent }]}>Export CSV</Text>
        </Pressable>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </SurfaceCard>
  );
}

const styles = StyleSheet.create({
  cardShell: { padding: 20, marginTop: 18 },
  cardTitle: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 14, lineHeight: 22, marginTop: 10 },
  error: { color: '#A13E32', fontSize: 12, marginTop: 12 },
  empty: { fontSize: 13, marginTop: 16 },
  event: { borderTopWidth: 1, paddingTop: 14, marginTop: 14 },
  eventTitle: { fontSize: 13, fontWeight: '700' },
  meta: { fontSize: 11, lineHeight: 17, marginTop: 6 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginTop: 12 },
  reviewButton: { paddingVertical: 5 },
  reviewButtonText: { fontSize: 12, fontWeight: '700' },
  exportButton: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12 },
  exportButtonText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
