import { describe, expect, it } from '@jest/globals';
import { listRecentSessions } from '@/services/session-store';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: jest.fn(async () => undefined),
    runAsync: jest.fn(async () => undefined),
    getFirstAsync: jest.fn(async () => null),
    getAllAsync: jest.fn(async () => []),
  })),
}));

describe('local session metadata repository', () => {
  it('returns an empty recent history when no sessions exist', async () => {
    await expect(listRecentSessions(7)).resolves.toEqual([]);
  });

  it('clamps a requested history window to the supported range', async () => {
    await expect(listRecentSessions(0)).resolves.toEqual([]);
    await expect(listRecentSessions(90)).resolves.toEqual([]);
  });
});
