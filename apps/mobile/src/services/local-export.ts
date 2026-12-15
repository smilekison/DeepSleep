import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { buildSessionExport } from '@deepsleep/domain';
import { nativeCapture } from '@/platform/audio/native-capture';
import { listFinishedSessions } from './session-store';

/**
 * Write a JSON export of session metadata and sound-event candidates (never audio) to the app cache
 * and open the system share sheet. The user chooses the destination; nothing is uploaded by the app.
 */
export async function exportLocalData(now: Date = new Date()): Promise<{ sessions: number; shared: boolean }> {
  const sessions = await listFinishedSessions(2000);
  const eventsBySession: Record<string, Awaited<ReturnType<typeof nativeCapture.getSoundEvents>>> = {};
  for (const session of sessions) {
    eventsBySession[session.id] = await nativeCapture.getSoundEvents(session.id).catch(() => []);
  }
  const payload = buildSessionExport(sessions, eventsBySession, now.toISOString());
  const directory = FileSystem.cacheDirectory;
  if (!directory) throw new Error('Temporary storage is unavailable, so the export could not be created.');
  const uri = `${directory}deepsleep-export-${now.toISOString().slice(0, 10)}.json`;
  await FileSystem.writeAsStringAsync(uri, JSON.stringify(payload, null, 2));
  try {
    if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
    await Sharing.shareAsync(uri, { mimeType: 'application/json', dialogTitle: 'Export DeepSleep data' });
    return { sessions: sessions.length, shared: true };
  } finally {
    // The share sheet has its own copy handling; do not leave the export lying in the cache.
    await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => undefined);
  }
}
