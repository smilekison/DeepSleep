import { renderHook, act } from '@testing-library/react-native';
import { useRecordingSession } from './use-recording-session';
import { nativeCapture } from '@/platform/audio/native-capture';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';

jest.mock('@/platform/audio/native-capture', () => ({
  nativeCapture: {
    getSnapshot: jest.fn(),
    subscribe: jest.fn(() => jest.fn()),
    start: jest.fn(),
    pause: jest.fn(),
    resume: jest.fn(),
    stop: jest.fn(),
  },
}));
jest.mock('@/services/recording-consent', () => ({
  hasCurrentRecordingConsent: jest.fn(),
}));

const idle = {
  status: 'idle' as const,
  sessionId: null,
  startedAtUtc: null,
  lastCommittedAudioAtUtc: null,
  capturedSeconds: 0,
  gapCount: 0,
};

describe('useRecordingSession', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue(idle);
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(true);
  });

  it('loads the native snapshot and subscribes to status updates', async () => {
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {});
    expect(nativeCapture.getSnapshot).toHaveBeenCalledTimes(1);
    expect(nativeCapture.subscribe).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('idle');
  });

  it('requires current consent before attempting start', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(false);
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Recording consent is required.');
    });
    expect(nativeCapture.start).not.toHaveBeenCalled();
  });

  it('forwards session controls to the native port', async () => {
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {
      await result.current.start();
      await result.current.pause();
      await result.current.resume();
      await result.current.stop();
    });
    expect(nativeCapture.start).toHaveBeenCalledWith(expect.stringMatching(/^session-/), '1.0.0');
    expect(nativeCapture.pause).toHaveBeenCalledTimes(1);
    expect(nativeCapture.resume).toHaveBeenCalledTimes(1);
    expect(nativeCapture.stop).toHaveBeenCalledTimes(1);
  });
});
