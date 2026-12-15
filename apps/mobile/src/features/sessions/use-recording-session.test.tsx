import React from 'react';
import { act, renderHook, type RenderHookResult } from '@testing-library/react-native';
import { RecordingProvider } from './recording-provider';
import { useRecordingSession } from './use-recording-session';
import type { RecordingContextValue } from './recording-context';
import { AudioModule } from 'expo-audio';
import { hasCurrentRecordingConsent, readRecordingConsent, withdrawRecordingConsent } from '@/services/recording-consent';
import { loadLatestSession, saveCaptureSegment, saveSessionRecord } from '@/services/session-store';
import { loadPreferences } from '@/services/preferences';
import { syncNativeResponse } from '@/services/native-response-sync';
import { nativeCapture } from '@/platform/audio/native-capture';

jest.mock('expo-audio', () => ({
  AudioModule: { getRecordingPermissionsAsync: jest.fn(), requestRecordingPermissionsAsync: jest.fn() },
}));
jest.mock('@/services/session-store', () => ({
  loadLatestSession: jest.fn().mockResolvedValue(null),
  saveSessionRecord: jest.fn().mockResolvedValue(undefined),
  saveCaptureSegment: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/services/native-response-sync', () => ({ syncNativeResponse: jest.fn().mockResolvedValue(undefined) }));
jest.mock('@/services/preferences', () => ({ loadPreferences: jest.fn().mockResolvedValue({ maxSessionDurationHours: 8 }) }));
jest.mock('@/services/recording-consent', () => ({
  hasCurrentRecordingConsent: jest.fn(),
  readRecordingConsent: jest.fn(),
  withdrawRecordingConsent: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('@/platform/audio/native-capture', () => ({
  nativeCapture: {
    getSnapshot: jest.fn(), start: jest.fn(), pause: jest.fn(), resume: jest.fn(), stop: jest.fn(),
    subscribe: jest.fn(() => () => undefined),
  },
}));
const wrapper = ({ children }: { children: React.ReactNode }) => <RecordingProvider>{children}</RecordingProvider>;
const idle = { status: 'idle' as const, sessionId: null, startedAtUtc: null, lastCommittedAudioAtUtc: null, capturedSeconds: 0, gapCount: 0 };
async function mountRecordingHook() {
  let mounted: RenderHookResult<RecordingContextValue, unknown> | undefined;
  await act(async () => { mounted = await renderHook<RecordingContextValue, unknown>(() => useRecordingSession(), { wrapper }); });
  if (!mounted) throw new Error('Recording hook failed to mount.');
  return mounted;
}
describe('native recording provider', () => {
  beforeEach(() => {
    jest.useFakeTimers(); jest.clearAllMocks();
    (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({ ...idle });
    (nativeCapture.start as jest.Mock).mockImplementation(async (sessionId: string) => {
      (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({ ...idle, status: 'recording', sessionId, startedAtUtc: new Date().toISOString() });
    });
    (nativeCapture.pause as jest.Mock).mockImplementation(async () => {
      const state = await nativeCapture.getSnapshot();
      (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({ ...state, status: 'paused' });
    });
    (nativeCapture.resume as jest.Mock).mockImplementation(async () => {
      const state = await nativeCapture.getSnapshot();
      (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({ ...state, status: 'recording' });
    });
    (nativeCapture.stop as jest.Mock).mockImplementation(async () => {
      const state = await nativeCapture.getSnapshot();
      (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({ ...state, status: 'completed' });
    });
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(true);
    (readRecordingConsent as jest.Mock).mockResolvedValue({ granted: true, consentVersion: 'v1' });
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: true });
    (loadLatestSession as jest.Mock).mockResolvedValue(null);
    (loadPreferences as jest.Mock).mockResolvedValue({ maxSessionDurationHours: 8 });
  });
  afterEach(() => { jest.runOnlyPendingTimers(); jest.useRealTimers(); });
  it('requires consent and OS permission before native start', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { await result.current.start(); });
    expect(nativeCapture.start).toHaveBeenCalledWith(expect.stringMatching(/^sleep-/), 'v1');
    // Saved retention/response choices reach the native layer before capture starts.
    expect(syncNativeResponse).toHaveBeenCalledTimes(1);
    expect((syncNativeResponse as jest.Mock).mock.invocationCallOrder[0]!).toBeLessThan((nativeCapture.start as jest.Mock).mock.invocationCallOrder[0]!);
    expect(result.current.snapshot.status).toBe('recording');
    expect(saveSessionRecord).toHaveBeenCalledWith(expect.objectContaining({ status: 'recording' }));
  });
  it('fails closed when consent is missing', async () => {
    (hasCurrentRecordingConsent as jest.Mock).mockResolvedValue(false);
    const { result } = await mountRecordingHook();
    await act(async () => { await expect(result.current.start()).rejects.toThrow('Recording consent is required'); });
    expect(nativeCapture.start).not.toHaveBeenCalled();
  });
  it('fails closed when microphone permission is denied', async () => {
    (AudioModule.getRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    (AudioModule.requestRecordingPermissionsAsync as jest.Mock).mockResolvedValue({ granted: false });
    const { result } = await mountRecordingHook();
    await act(async () => { await expect(result.current.start()).rejects.toThrow('Microphone permission is required'); });
    expect(nativeCapture.start).not.toHaveBeenCalled();
  });
  it('pauses and resumes through the same native session', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { await result.current.start(); });
    await act(async () => { await result.current.pause(); });
    expect(result.current.snapshot.status).toBe('paused');
    await act(async () => { await result.current.resume(); });
    expect(nativeCapture.resume).toHaveBeenCalledTimes(1);
    expect(result.current.snapshot.status).toBe('recording');
  });
  it('does not mark capture complete without native finalisation confirmation', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { await result.current.start(); });
    (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({
      status: 'interrupted', sessionId: result.current.snapshot.sessionId,
      startedAtUtc: result.current.snapshot.startedAtUtc, lastCommittedAudioAtUtc: null,
      capturedSeconds: 12, gapCount: 1, reason: 'Audio read failed',
    });
    await act(async () => { await expect(result.current.stop()).rejects.toThrow(); });
    expect(result.current.snapshot.status).toBe('interrupted');
    expect(saveSessionRecord).not.toHaveBeenLastCalledWith(expect.objectContaining({ status: 'completed' }));
  });
  it('persists committed duration and native gap count', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { await result.current.start(); });
    (nativeCapture.getSnapshot as jest.Mock).mockResolvedValue({
      status: 'recording', sessionId: result.current.snapshot.sessionId,
      startedAtUtc: result.current.snapshot.startedAtUtc, lastCommittedAudioAtUtc: null,
      capturedSeconds: 30, gapCount: 2,
    });
    await act(async () => { await result.current.stop(); });
    expect(result.current.snapshot.status).toBe('completed');
    expect(result.current.snapshot.durationSeconds).toBe(30);
    expect(saveCaptureSegment).toHaveBeenCalledWith(expect.objectContaining({ capturedSeconds: 30, gapBeforeSeconds: 2 }));
  });
  it('withdraws consent before stopping active capture', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { await result.current.start(); });
    await act(async () => { await result.current.withdrawConsent(); });
    expect(withdrawRecordingConsent).toHaveBeenCalled();
    expect(nativeCapture.stop).toHaveBeenCalled();
  });
  it('clamps session duration to one through twelve hours', async () => {
    const { result } = await mountRecordingHook();
    await act(async () => { result.current.updateRecordingPreferences({ maxSessionDurationHours: 24 }); });
    expect(result.current.preferences.maxSessionDurationHours).toBe(12);
  });
});
