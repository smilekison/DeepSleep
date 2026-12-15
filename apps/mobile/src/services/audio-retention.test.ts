import { DEFAULT_PREFERENCES } from '@deepsleep/domain';
import { nativeCapture } from '@/platform/audio/native-capture';
import { listFinishedSessions } from './session-store';
import { enforceAudioRetention } from './audio-retention';

jest.mock('./session-store', () => ({ listFinishedSessions: jest.fn() }));
jest.mock('@/platform/audio/native-capture', () => ({ nativeCapture: { deleteSessionAudio: jest.fn() } }));

const session = (id: string, endedAtUtc: string) => ({
  id, status: 'completed', startedAtUtc: null, endedAtUtc, durationSeconds: 60, recordingUri: null, updatedAtUtc: endedAtUtc,
});

describe('enforceAudioRetention', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (nativeCapture.deleteSessionAudio as jest.Mock).mockResolvedValue(undefined);
  });

  it('deletes audio only for sessions past retention', async () => {
    (listFinishedSessions as jest.Mock).mockResolvedValue([
      session('old', '2026-12-01T00:00:00.000Z'),
      session('new', '2026-12-14T00:00:00.000Z'),
    ]);
    const result = await enforceAudioRetention({ ...DEFAULT_PREFERENCES, rawAudioRetentionDays: 7 }, new Date('2026-12-15T00:00:00.000Z'));
    expect(result).toEqual({ cleaned: ['old'], failed: [] });
    expect(nativeCapture.deleteSessionAudio).toHaveBeenCalledTimes(1);
    expect(nativeCapture.deleteSessionAudio).toHaveBeenCalledWith('old');
  });

  it('reports failures for retry and continues with other sessions', async () => {
    (listFinishedSessions as jest.Mock).mockResolvedValue([
      session('a', '2026-11-01T00:00:00.000Z'),
      session('b', '2026-11-02T00:00:00.000Z'),
    ]);
    (nativeCapture.deleteSessionAudio as jest.Mock).mockRejectedValueOnce(new Error('locked')).mockResolvedValue(undefined);
    const result = await enforceAudioRetention({ ...DEFAULT_PREFERENCES, rawAudioRetentionDays: 1 }, new Date('2026-12-15T00:00:00.000Z'));
    expect(result).toEqual({ cleaned: ['b'], failed: ['a'] });
  });

  it('shares one run between concurrent callers', async () => {
    (listFinishedSessions as jest.Mock).mockResolvedValue([session('x', '2026-11-01T00:00:00.000Z')]);
    const prefs = { ...DEFAULT_PREFERENCES, rawAudioRetentionDays: 1 as const };
    const [one, two] = await Promise.all([enforceAudioRetention(prefs), enforceAudioRetention(prefs)]);
    expect(one).toBe(two);
    expect(nativeCapture.deleteSessionAudio).toHaveBeenCalledTimes(1);
  });
});
