import * as FileSystem from 'expo-file-system/legacy';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildSessionCsv, buildSessionPdfHtml, type SessionReportExportData } from './report-formatters';

export async function exportSessionCsv(data: SessionReportExportData): Promise<void> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(data.sessionId)) throw new Error('Invalid session identifier.');
  const root = FileSystem.cacheDirectory ?? FileSystem.documentDirectory;
  if (!root) throw new Error('Local file storage is unavailable.');
  const uri = root + 'deepsleep-session-' + data.sessionId + '.csv';
  await FileSystem.writeAsStringAsync(uri, buildSessionCsv(data), {
    encoding: FileSystem.EncodingType.UTF8,
  });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(uri, {
    mimeType: 'text/csv',
    dialogTitle: 'Export DeepSleep session data',
  });
}

export async function exportSessionPdf(data: SessionReportExportData): Promise<void> {
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(data.sessionId)) throw new Error('Invalid session identifier.');
  const file = await Print.printToFileAsync({ html: buildSessionPdfHtml(data) });
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/pdf',
    dialogTitle: 'Export DeepSleep session report',
  });
}
