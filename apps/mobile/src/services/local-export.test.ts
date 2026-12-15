import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { nativeCapture } from '@/platform/audio/native-capture';
import { listFinishedSessions } from './session-store';
import { exportLocalData } from './local-export';

jest.mock('expo-file-system/legacy', () => ({
  cacheDirectory: 'file:///cache/',
  writeAsStringAsync: jest.fn().mockResolvedValue(undefined),
  deleteAsync: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('expo-sharing', () => ({ isAvailableAsync: jest.fn(), shareAsync: jest.fn().mockResolvedValue(undefined) }));
jest.mock('./session-store', () => ({ listFinishedSessions: jest.fn() }));
jest.mock('@/platform/audio/native-capture', () => ({ nativeCapture: { getSoundEvents: jest.fn() } }));

describe('exportLocalData', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValue(true);
    (listFinishedSessions as jest.Mock).mockResolvedValue([
      { id: 's1', status: 'completed', startedAtUtc: 'a', endedAtUtc: 'b', durationSeconds: 60, recordingUri: 'file:///private', updatedAtUtc: 'b' },
    ]);
    (nativeCapture.getSoundEvents as jest.Mock).mockResolvedValue([]);
  });

  it('writes a no-audio export, shares it, then removes the temporary file', async () => {
    const result = await exportLocalData(new Date('2026-12-15T10:00:00.000Z'));
    expect(result).toEqual({ sessions: 1, shared: true });
    const written = (FileSystem.writeAsStringAsync as jest.Mock).mock.calls[0][1] as string;
    expect(written).toContain('deepsleep-local-export/1');
    expect(written).not.toContain('file:///private');
    expect(FileSystem.deleteAsync).toHaveBeenCalledWith('file:///cache/deepsleep-export-2026-12-15.json', { idempotent: true });
  });

  it('still removes the temporary file when sharing is unavailable', async () => {
    (Sharing.isAvailableAsync as jest.Mock).mockResolvedValue(false);
    await expect(exportLocalData()).rejects.toThrow('Sharing is not available');
    expect(FileSystem.deleteAsync).toHaveBeenCalled();
  });
});
