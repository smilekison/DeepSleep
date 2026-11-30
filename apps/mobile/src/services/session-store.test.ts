// Exercise the same cached database instance used by the repository in production.
import { describe, expect, it } from '@jest/globals';
import * as SQLite from 'expo-sqlite';
import {
  deleteSessionAndAudio,
  getCaptureCoverageSummary,
  listCaptureSegments,
  listRecentSessions,
  loadLatestSession,
  saveCaptureSegment,
  saveSessionRecord,
} from './session-store';
import { deleteRecordingFile } from './recording-files';
import { nativeCapture } from '@/platform/audio/native-capture';

jest.mock('./recording-files', () => ({
  deleteRecordingFile: jest.fn(async () => true),
}));
jest.mock('@/platform/audio/native-capture', () => ({
  nativeCapture: { deleteSession: jest.fn(async () => undefined) },
}));

// session-store caches the opened database promise for the lifetime of the app.
// Keep one shared in-memory database mock and change its methods per test instead
// of replacing openDatabaseAsync after the repository has cached the first result.
var mockSQLiteDatabase: {
  execAsync: jest.Mock;
  runAsync: jest.Mock;
  getFirstAsync: jest.Mock;
  getAllAsync: jest.Mock;
} | undefined;

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => {
    mockSQLiteDatabase ??= {
      execAsync: jest.fn(async (_sql: string) => undefined),
      runAsync: jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 })),
      getFirstAsync: jest.fn(async <T>(_sql: string, ..._params: (string | number | null)[]): Promise<T | null> => null),
      getAllAsync: jest.fn(async <T>(_sql: string, ..._params: (string | number | null)[]): Promise<T[]> => []),
    };
    return mockSQLiteDatabase;
  }),
}));

async function getCachedDatabaseMock() {
  if (!mockSQLiteDatabase) await listRecentSessions(1);
  if (!mockSQLiteDatabase) throw new Error('The session database mock was not initialised.');
  return mockSQLiteDatabase;
}

describe('local session metadata repository', () => {
  it('initialises a local database and returns an empty recent history', async () => {
    await expect(listRecentSessions(7)).resolves.toEqual([]);
    expect(SQLite.openDatabaseAsync).toHaveBeenCalledWith('deepsleep-local.db');
  });

  it('clamps history requests to the safe one-to-thirty day range', async () => {
    await expect(listRecentSessions(0)).resolves.toEqual([]);
    await expect(listRecentSessions(90)).resolves.toEqual([]);
    await expect(listRecentSessions(Number.NaN)).resolves.toEqual([]);
  });

  it('does not create an empty session when no id is provided', async () => {
    await expect(saveSessionRecord({
      sessionId: null,
      status: 'idle',
      startedAtUtc: null,
      endedAtUtc: null,
      durationSeconds: 0,
      recordingUri: null,
    })).resolves.toBeUndefined();
  });

  it('deletes the local file before deleting its session metadata', async () => {
    const getFirstAsync = jest.fn(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id
        ? { recordingUri: 'file:///app/deepsleep/night.m4a' }
        : null,
    );
    const runAsync = jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 }));
    const db = await getCachedDatabaseMock();
    db.runAsync = runAsync;
    db.getFirstAsync = getFirstAsync;

    await expect(deleteSessionAndAudio('sleep-1')).resolves.toEqual({ deleted: true, fileDeleted: true });
    expect(deleteRecordingFile).toHaveBeenCalledWith('file:///app/deepsleep/night.m4a');
    expect(runAsync).toHaveBeenCalledWith('DELETE FROM sleep_sessions WHERE id = ?', 'sleep-1');
  });

  it('deletes encrypted native chunks before deleting SQLite metadata', async () => {
    const getFirstAsync = jest.fn(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id ? { recordingUri: null } : null,
    );
    const runAsync = jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 }));
    const db = await getCachedDatabaseMock();
    db.runAsync = runAsync;
    db.getFirstAsync = getFirstAsync;
    (nativeCapture.deleteSession as jest.Mock).mockClear();

    await expect(deleteSessionAndAudio('sleep-native')).resolves.toEqual({ deleted: true, fileDeleted: true });
    expect(nativeCapture.deleteSession).toHaveBeenCalledWith('sleep-native');
    expect(runAsync).toHaveBeenCalledWith('DELETE FROM sleep_sessions WHERE id = ?', 'sleep-native');
  });

  it('retains the SQLite record if encrypted native chunk deletion fails', async () => {
    const getFirstAsync = jest.fn(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id ? { recordingUri: null } : null,
    );
    const runAsync = jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 }));
    const db = await getCachedDatabaseMock();
    db.runAsync = runAsync;
    db.getFirstAsync = getFirstAsync;
    (nativeCapture.deleteSession as jest.Mock).mockRejectedValueOnce(new Error('Native deletion failed'));

    await expect(deleteSessionAndAudio('sleep-native-failed')).resolves.toEqual({ deleted: false, fileDeleted: false });
    expect(runAsync).not.toHaveBeenCalledWith('DELETE FROM sleep_sessions WHERE id = ?', 'sleep-native-failed');
  });

  it('keeps session metadata when file deletion fails', async () => {
    const getFirstAsync = jest.fn(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id
        ? { recordingUri: 'file:///app/deepsleep/night.m4a' }
        : null,
    );
    const runAsync = jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 }));
    const db = await getCachedDatabaseMock();
    db.runAsync = runAsync;
    db.getFirstAsync = getFirstAsync;
    (deleteRecordingFile as jest.MockedFunction<any>).mockResolvedValue(false);

    await expect(deleteSessionAndAudio('sleep-2')).resolves.toEqual({ deleted: false, fileDeleted: false });
    expect(runAsync).not.toHaveBeenCalledWith('DELETE FROM sleep_sessions WHERE id = ?', 'sleep-2');
  });

  it('validates capture segments before persistence', async () => {
    await expect(saveCaptureSegment({
      id: 'segment-1',
      sessionId: 'sleep-1',
      startedAtUtc: '2026-11-30T20:00:00.000Z',
      endedAtUtc: null,
      capturedSeconds: -1,
      status: 'recording',
      gapBeforeSeconds: 0,
      recordingUri: null,
    })).rejects.toThrow('Captured seconds must be a non-negative finite number.');

    await expect(saveCaptureSegment({
      id: 'segment-2',
      sessionId: 'sleep-1',
      startedAtUtc: 'invalid',
      endedAtUtc: null,
      capturedSeconds: 4,
      status: 'recording',
      gapBeforeSeconds: 0,
      recordingUri: null,
    })).rejects.toThrow('Segment start time must be valid.');
  });

  it('reads capture segments for a session in chronological order', async () => {
    const segments = [{
      id: 'seg-1',
      sessionId: 'sleep-1',
      startedAtUtc: '2026-11-30T20:00:00.000Z',
      endedAtUtc: null,
      capturedSeconds: 12,
      status: 'recording',
      gapBeforeSeconds: 0,
      recordingUri: null,
    }];
    const db = await getCachedDatabaseMock();
    db.getAllAsync = jest.fn(async <T>(sql: string): Promise<T[]> =>
      sql.includes('FROM capture_segments') ? segments as T[] : [],
    );

    await expect(listCaptureSegments('sleep-1')).resolves.toEqual(segments);
  });

  it('returns unknown coverage when no capture segments exist', async () => {
    const db = await getCachedDatabaseMock();
    db.getAllAsync = jest.fn(async <T>(sql: string): Promise<T[]> => sql.includes('FROM capture_segments') ? [] : []);

    await expect(getCaptureCoverageSummary('sleep-empty')).resolves.toMatchObject({
      sessionId: 'sleep-empty',
      segmentCount: 0,
      capturedSeconds: 0,
      coveragePercent: null,
    });
  });

  it('calculates measured capture coverage and leaves gaps explicit', async () => {
    const db = await getCachedDatabaseMock();
    db.getAllAsync = jest.fn(async <T>(sql: string): Promise<T[]> =>
      sql.includes('FROM capture_segments')
        ? ([
            {
              id: 'a',
              sessionId: 'sleep-3',
              startedAtUtc: '2026-11-30T20:00:00.000Z',
              endedAtUtc: '2026-11-30T20:30:00.000Z',
              capturedSeconds: 1800,
              status: 'paused',
              gapBeforeSeconds: 0,
              recordingUri: null,
            },
            {
              id: 'b',
              sessionId: 'sleep-3',
              startedAtUtc: '2026-11-30T20:45:00.000Z',
              endedAtUtc: '2026-11-30T21:00:00.000Z',
              capturedSeconds: 900,
              status: 'completed',
              gapBeforeSeconds: 900,
              recordingUri: null,
            },
          ] as unknown as T[])
        : [],
    );

    await expect(getCaptureCoverageSummary('sleep-3')).resolves.toMatchObject({
      segmentCount: 2,
      capturedSeconds: 2700,
      gapSeconds: 900,
      coveragePercent: 75,
    });
  });

  it('returns null when there is no saved session', async () => {
    await expect(loadLatestSession()).resolves.toBeNull();
  });
});
