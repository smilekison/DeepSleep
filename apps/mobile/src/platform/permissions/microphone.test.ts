import { AudioModule } from 'expo-audio';
import { ensureMicrophonePermission, hasMicrophonePermission } from './microphone';

jest.mock('expo-audio', () => ({
  AudioModule: {
    getRecordingPermissionsAsync: jest.fn(),
    requestRecordingPermissionsAsync: jest.fn(),
  },
}));

const getPermission = AudioModule.getRecordingPermissionsAsync as jest.Mock;
const requestPermission = AudioModule.requestRecordingPermissionsAsync as jest.Mock;

describe('microphone permission adapter', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does not prompt when microphone permission is already granted', async () => {
    getPermission.mockResolvedValue({ granted: true });
    await expect(ensureMicrophonePermission()).resolves.toBeUndefined();
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('requests microphone permission only when needed', async () => {
    getPermission.mockResolvedValue({ granted: false });
    requestPermission.mockResolvedValue({ granted: true });
    await expect(ensureMicrophonePermission()).resolves.toBeUndefined();
    expect(requestPermission).toHaveBeenCalledTimes(1);
  });

  it('rejects when the user denies microphone permission', async () => {
    getPermission.mockResolvedValue({ granted: false });
    requestPermission.mockResolvedValue({ granted: false });
    await expect(ensureMicrophonePermission()).rejects.toThrow('Microphone permission is required');
  });

  it('reports the current permission without prompting', async () => {
    getPermission.mockResolvedValue({ granted: false });
    await expect(hasMicrophonePermission()).resolves.toBe(false);
    expect(requestPermission).not.toHaveBeenCalled();
  });
});
