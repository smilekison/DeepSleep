import { act, renderHook } from '@testing-library/react-native';
import { AudioModule, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { RecordingProvider, useRecordingSession } from './recording-provider';
import { hasCurrentRecordingConsent } from '@/services/recording-consent';

const mockRecorder = {
  prepareToRecordAsync: jest.fn(),
  record: jest.fn(),
  pause: jest.fn(),
  stop: jest.fn(),
  uri: 'file:///private/deepsleep/session.m4a',
};

jest.mock('expo-audio', () => ({
  AudioModule: {
    getRecordingPermissionsAsync: jest.fn(),
    requestRecordingPermissionsAsync: jest.fn(),
  },
  RecordingPresets: { HIGH_QUALITY: { extension: '.m4a', sampleRate: 44100 } },
  setAudioModeAsync: jest.fn(),
  useAudioRecorder: jest.fn(),
  useAudioRecorderState: jest.fn(),
}));
jest.mock('@/services/session-store', () => ({
  loadLatestSession: jest.fn().mockResolvedValue(null),
  saveSessionRecord: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/services/recording-consent', () => ({
  hasCurrentRecordingConsent: jest.fn(),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => <RecordingProvider>{children}</RecordingProvider>;

describe('recording provider', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (useAudioRecorder as jest.Mock).mockReturnValue(mockRecorder);
    (useAudioRecorderState as jest.Mock).mockReturnValue({ durationMillis: 0, isRecording: false });
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(true);
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (mockRecorder.prepareToRecordAsync as jest.Mock).mockResolvedValue(undefined);
    (mockRecorder.record as jest.Mock).mockReturnValue(undefined);
    (mockRecorder.pause as jest.Mock).mockReturnValue(undefined);
    (mockRecorder.stop as jest.Mock).mockResolvedValue(undefined);
  });

  it('starts a real recorder only after consent and microphone permission', async () => {
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => { await result.current.start(); });
    expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ allowsBackgroundRecording: true }));
    expect(mockRecorder.prepareToRecordAsync).toHaveBeenCalled();
    expect(mockRecorder.record).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('recording');
    expect(result.current.snapshot.sessionId).toMatch(/^sleep-/);
  });

  it('does not record without current in-app consent', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(false);
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Recording consent is required.');
    });
    expect(mockRecorder.record).not.toHaveBeenCalled();
  });

  it('does not record when microphone permission is denied', async () => {
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Microphone permission is required');
    });
    expect(mockRecorder.record).not.toHaveBeenCalled();
  });

  it('pauses and resumes only after rechecking consent and permission', async () => {
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => { await result.current.start(); await result.current.pause(); });
    expect(result.current.snapshot.status).toBe('paused');
    await act(async () => { await result.current.resume(); });
    expect(mockRecorder.record).toHaveBeenCalledTimes(2);
    expect(result.current.snapshot.status).toBe('recording');
  });

  it('refuses to resume when microphone permission was revoked', async () => {
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => { await result.current.start(); await result.current.pause(); });
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    await act(async () => {
      await expect(result.current.resume()).rejects.toThrow('Microphone permission is no longer available');
    });
    expect(result.current.snapshot.status).toBe('interrupted');
  });

  it('stops the recorder and exposes its locally saved file URI', async () => {
    const { result } = await renderHook(() => useRecordingSession(), { wrapper });
    await act(async () => { await result.current.start(); await result.current.stop(); });
    expect(mockRecorder.stop).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('completed');
    expect(result.current.snapshot.recordingUri).toBe(mockRecorder.uri);
  });
});
