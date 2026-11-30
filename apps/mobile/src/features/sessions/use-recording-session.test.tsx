import React from 'react';
import { act, renderHook } from '@testing-library/react-native';
import { AudioModule, setAudioModeAsync, useAudioRecorder, useAudioRecorderState } from 'expo-audio';
import { RecordingProvider, useRecordingSession } from './recording-provider';
import { hasCurrentRecordingConsent, withdrawRecordingConsent } from '@/services/recording-consent';
import { saveSessionRecord } from '@/services/session-store';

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
  saveCaptureSegment: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/services/recording-consent', () => ({
  hasCurrentRecordingConsent: jest.fn(),
  withdrawRecordingConsent: jest.fn().mockResolvedValue(undefined),
}));

const wrapper = ({ children }: { children: React.ReactNode }) => <RecordingProvider>{children}</RecordingProvider>;

describe('recording provider', () => {
  beforeEach(() => {
    jest.useFakeTimers();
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

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  it('starts a real recorder only after consent and microphone permission', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => { await result.current.start(); });
    expect(setAudioModeAsync).toHaveBeenCalledWith(expect.objectContaining({ allowsBackgroundRecording: true }));
    expect(mockRecorder.prepareToRecordAsync).toHaveBeenCalled();
    expect(mockRecorder.record).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('recording');
    expect(result.current.snapshot.sessionId).toMatch(/^sleep-/);
    expect(saveSessionRecord).toHaveBeenCalledWith(expect.objectContaining({ status: 'recording' }));
  });

  it('does not record without current in-app consent', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(false);
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Recording consent is required.');
    });
    expect(mockRecorder.record).not.toHaveBeenCalled();
  });

  it('does not record when microphone permission is denied', async () => {
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => {
      await expect(result.current.start()).rejects.toThrow('Microphone permission is required');
    });
    expect(mockRecorder.record).not.toHaveBeenCalled();
  });

  it('pauses and resumes only after rechecking consent and permission', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => { await result.current.start(); await result.current.pause(); });
    expect(result.current.snapshot.status).toBe('paused');
    await act(async () => { await result.current.resume(); });
    expect(mockRecorder.record).toHaveBeenCalledTimes(2);
    expect(result.current.snapshot.status).toBe('recording');
  });

  it('refuses to resume when microphone permission was revoked', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => { await result.current.start(); await result.current.pause(); });
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    await act(async () => {
      await expect(result.current.resume()).rejects.toThrow('Microphone permission is no longer available');
    });
    expect(result.current.snapshot.status).toBe('interrupted');
  });

  it('stops and persists the recording URI on the device', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => { await result.current.start(); await result.current.stop(); });
    expect(mockRecorder.stop).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('completed');
    expect(result.current.snapshot.recordingUri).toBe(mockRecorder.uri);
    expect(saveSessionRecord).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'completed', recordingUri: mockRecorder.uri }));
  });

  it('automatically stops after the configured maximum duration', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    act(() => result.current.updateRecordingPreferences({ maxSessionDurationHours: 1 }));
    await act(async () => { await result.current.start(); });
    await act(async () => { jest.advanceTimersByTime(60 * 60 * 1000); });
    expect(mockRecorder.stop).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('completed');
  });

  it('withdraws consent and stops an active recording', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    await act(async () => { await result.current.start(); });
    await act(async () => { await result.current.withdrawConsent(); });
    expect(result.current.snapshot.status).toBe('completed');
    expect(saveSessionRecord).toHaveBeenLastCalledWith(expect.objectContaining({ status: 'completed' }));
    expect(withdrawRecordingConsent).toHaveBeenCalled();
  });

  it('clamps the maximum duration to one through twelve hours', async () => {
    let hookResult: Awaited<ReturnType<typeof renderHook>>;
    await act(async () => { hookResult = await renderHook(() => useRecordingSession(), { wrapper }); });
    const { result } = hookResult!;
    act(() => result.current.updateRecordingPreferences({ maxSessionDurationHours: 48 }));
    expect(result.current.preferences.maxSessionDurationHours).toBe(12);
  });
});
