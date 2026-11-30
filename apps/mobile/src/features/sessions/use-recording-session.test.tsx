import { act, renderHook } from '@testing-library/react-native';
import { AudioModule } from 'expo-audio';
import { useRecordingSession } from './use-recording-session';
import { nativeCapture } from '@/platform/audio/native-capture';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';

jest.mock('expo-audio', () => ({
  AudioModule: {
    getRecordingPermissionsAsync: jest.fn(),
    requestRecordingPermissionsAsync: jest.fn(),
  },
}));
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
  type TestSnapshot = { status: 'idle' | 'recording' | 'paused' | 'interrupted'; sessionId: string | null; startedAtUtc: string | null; lastCommittedAudioAtUtc: string | null; capturedSeconds: number; gapCount: number };
  let currentSnapshot: TestSnapshot;

  beforeEach(() => {
    jest.clearAllMocks();
    currentSnapshot = idle;
    (nativeCapture.getSnapshot as jest.Mock).mockImplementation(async () => currentSnapshot);
    (nativeCapture.subscribe as jest.Mock).mockReturnValue(jest.fn());
    (nativeCapture.start as jest.Mock).mockImplementation(async (sessionId: string) => {
      currentSnapshot = { ...idle, status: 'recording', sessionId };
    });
    (nativeCapture.pause as jest.Mock).mockImplementation(async () => {
      currentSnapshot = { ...idle, status: 'paused', sessionId: 'session-test' };
    });
    (nativeCapture.resume as jest.Mock).mockImplementation(async () => {
      currentSnapshot = { ...idle, status: 'recording', sessionId: 'session-test' };
    });
    (nativeCapture.stop as jest.Mock).mockImplementation(async () => {
      currentSnapshot = idle;
    });
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(true);
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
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

  it('requests microphone permission before starting a new session', async () => {
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {
      await result.current.start();
    });
    expect(AudioModule.requestRecordingPermissionsAsync).toHaveBeenCalledTimes(1);
    expect(nativeCapture.start).toHaveBeenCalledTimes(1);
  });

  it('does not start when microphone permission is denied', async () => {
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Microphone permission is not granted.');
    });
    expect(nativeCapture.start).not.toHaveBeenCalled();
  });

  it('refuses to resume until consent, permission and persisted session state are verified', async () => {
    currentSnapshot = { ...idle, status: 'interrupted', sessionId: 'session-test' };
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    const { result } = renderHook(() => useRecordingSession());
    await act(async () => {
      await expect(result.current.resume()).rejects.toThrow('Microphone permission is not granted.');
    });
    expect(nativeCapture.resume).not.toHaveBeenCalled();
  });

  it('forwards controls after the native state is valid', async () => {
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
