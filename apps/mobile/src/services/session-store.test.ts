import { beforeEach, describe, expect, it, jest } from '@jest/globals';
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

jest.mock('./recording-files', () => ({
  deleteRecordingFile: jest.fn(async () => true),
}));

jest.mock('expo-sqlite', () => {
  // session-store caches the opened connection at module scope. Reuse one DB
  // object for the entire suite so per-test query fixtures update that same
  // cached connection rather than swapping an ignored connection underneath it.
  const database = {
    execAsync: jest.fn(async (_sql: string) => undefined),
    runAsync: jest.fn(async (_sql: string, ..._params: (string | number | null)[]) => ({ changes: 1 })),
    getFirstAsync: jest.fn(async <T>(_sql: string, ..._params: (string | number | null)[]): Promise<T | null> => null),
    getAllAsync: jest.fn(async <T>(_sql: string, ..._params: (string | number | null)[]): Promise<T[]> => []),
  };
  const openDatabaseAsync = jest.fn(async () => database);
  Object.assign(openDatabaseAsync, { mockDatabase: database });
  return { openDatabaseAsync };
});

const mockDatabase = (SQLite.openDatabaseAsync as jest.MockedFunction<any> & {
  mockDatabase: {
    execAsync: jest.Mock;
    runAsync: jest.Mock;
    getFirstAsync: jest.Mock;
    getAllAsync: jest.Mock;
  };
}).mockDatabase;

describe('local session metadata repository', () => {
  beforeEach(() => {
    mockDatabase.execAsync.mockClear();
    mockDatabase.runAsync.mockReset().mockResolvedValue({ changes: 1 });
    mockDatabase.getFirstAsync.mockReset().mockResolvedValue(null);
    mockDatabase.getAllAsync.mockReset().mockResolvedValue([]);
    (deleteRecordingFile as jest.Mock).mockReset().mockResolvedValue(true);
  });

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
    mockDatabase.getFirstAsync.mockImplementation(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id
        ? { recordingUri: 'file:///app/deepsleep/night.m4a' }
        : null,
    );

    await expect(deleteSessionAndAudio('sleep-1')).resolves.toEqual({
      deleted: true,
      fileDeleted: true,
    });
    expect(deleteRecordingFile).toHaveBeenCalledWith('file:///app/deepsleep/night.m4a');
    expect(mockDatabase.runAsync).toHaveBeenCalledWith(
      'DELETE FROM sleep_sessions WHERE id = ?',
      'sleep-1',
    );
  });

  it('keeps session metadata when file deletion fails', async () => {
    mockDatabase.getFirstAsync.mockImplementation(async (sql: string, id?: string) =>
      sql.includes('SELECT recording_uri') && id
        ? { recordingUri: 'file:///app/deepsleep/night.m4a' }
        : null,
    );
    (deleteRecordingFile as jest.Mock).mockResolvedValue(false);

    await expect(deleteSessionAndAudio('sleep-2')).resolves.toEqual({
      deleted: false,
      fileDeleted: false,
    });
    expect(mockDatabase.runAsync).not.toHaveBeenCalledWith(
      'DELETE FROM sleep_sessions WHERE id = ?',
      'sleep-2',
    );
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
    mockDatabase.getAllAsync.mockImplementation(async (sql: string) =>
      sql.includes('FROM capture_segments') ? segments : [],
    );

    await expect(listCaptureSegments('sleep-1')).resolves.toEqual(segments);
  });

  it('returns unknown coverage when no capture segments exist', async () => {
    await expect(getCaptureCoverageSummary('sleep-empty')).resolves.toMatchObject({
      sessionId: 'sleep-empty',
      segmentCount: 0,
      capturedSeconds: 0,
      coveragePercent: null,
    });
  });

  it('calculates measured capture coverage and leaves gaps explicit', async () => {
    mockDatabase.getAllAsync.mockImplementation(async (sql: string) =>
      sql.includes('FROM capture_segments')
        ? [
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
          ]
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
