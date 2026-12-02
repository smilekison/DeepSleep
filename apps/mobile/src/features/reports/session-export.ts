import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { SoundEvent } from '@/platform/audio/native-capture';
import type { CaptureCoverageSummary } from '@/services/session-store';

export interface SessionReportExportData {
  sessionId: string;
  startedAtUtc: string | null;
  endedAtUtc: string | null;
  durationSeconds: number;
  coverage: CaptureCoverageSummary | null;
  events: SoundEvent[];
}

function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const remainder = safe % 60;
  return [hours, minutes, remainder].map((part) => String(part).padStart(2, '0')).join(':');
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function toCsvCell(value: string): string {
  return '"' + value.replace(/"/g, '""') + '"';
}

export async function exportSessionCsv(data: SessionReportExportData): Promise<void> {
  const rows: string[][] = [
    ['recordType', 'sessionId', 'startedAtUtc', 'endedAtUtc', 'durationSeconds', 'capturedSeconds', 'gapSeconds', 'eventId', 'eventStartedAtUtc', 'eventEndedAtUtc', 'eventDurationMs', 'modelScore', 'reviewState', 'eventType', 'eventLabel'],
    ['session', data.sessionId, data.startedAtUtc ?? '', data.endedAtUtc ?? '', String(data.durationSeconds), String(data.coverage?.capturedSeconds ?? 0), String(data.coverage?.gapSeconds ?? 0), '', '', '', '', '', '', '', ''],
    ...data.events.map((event) => ['sound_event', data.sessionId, '', '', '', '', '', event.id, event.startedAtUtc, event.endedAtUtc, String(event.durationMs), String(event.score), event.reviewState, event.type, event.label]),
  ];
  const csv = rows.map((row) => row.map(toCsvCell).join(',')).join('\n');
  const root = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!root) throw new Error('Local file storage is unavailable.');
  const uri = root + 'deepsleep-session-' + data.sessionId + '.csv';
  await FileSystem.writeAsStringAsync(uri, csv, { encoding: FileSystem.EncodingType.UTF8 });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, { mimeType: 'text/csv', dialogTitle: 'Export DeepSleep session data' });
}

export async function exportSessionPdf(data: SessionReportExportData): Promise<void> {
  const eventRows = data.events.map((event) =>
    '<tr><td>' + escapeHtml(event.label) + '</td><td>' +
    escapeHtml(new Date(event.startedAtUtc).toLocaleString()) + '</td><td>' +
    (event.durationMs / 1000).toFixed(1) + ' s</td><td>' +
    Math.round(event.score * 100) + '%</td><td>' +
    escapeHtml(event.reviewState) + '</td></tr>'
  ).join('');
  const html = '<html><head><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{font-family:Arial,sans-serif;padding:28px;color:#20372B}h1{font-size:24px}p{line-height:1.5;color:#52645A}.grid{display:flex;gap:12px;flex-wrap:wrap}.metric{border:1px solid #DCE5DF;border-radius:10px;padding:12px;min-width:130px}table{width:100%;border-collapse:collapse;margin-top:18px}td,th{padding:9px;border-bottom:1px solid #DCE5DF;text-align:left;font-size:12px}.note{margin-top:24px;font-size:11px}</style></head><body><h1>DeepSleep session report</h1><p>Session ' + escapeHtml(data.sessionId) + '</p><div class="grid"><div class="metric">Recording time<br><b>' + formatDuration(data.durationSeconds) + '</b></div><div class="metric">Captured audio<br><b>' + formatDuration(data.coverage?.capturedSeconds ?? 0) + '</b></div><div class="metric">Known gaps<br><b>' + formatDuration(data.coverage?.gapSeconds ?? 0) + '</b></div></div><h2>Possible sound events</h2><table><thead><tr><th>Sound</th><th>Start</th><th>Duration</th><th>Model score</th><th>Review</th></tr></thead><tbody>' + eventRows + '</tbody></table><p class="note">YAMNet is a general audio-event classifier trained on AudioSet. Model scores may be wrong and are not validated for medical use. Recording time is not sleep duration. DeepSleep does not diagnose sleep apnoea or other medical conditions. Audio is not included in this report.</p></body></html>';
  const file = await Print.printToFileAsync({ html });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: 'Export DeepSleep session report' });
}
