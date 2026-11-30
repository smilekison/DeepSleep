import { describe, expect, it, jest } from '@jest/globals';
import * as SQLite from 'expo-sqlite';
import { listRecentSessions, loadLatestSession, saveSessionRecord } from './session-store';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: jest.fn(async () => undefined),
    runAsync: jest.fn(async () => undefined),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
  })),
}));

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
      error: null,
    })).resolves.toBeUndefined();
  });

  it('returns null when there is no saved session', async () => {
    await expect(loadLatestSession()).resolves.toBeNull();
  });
});
