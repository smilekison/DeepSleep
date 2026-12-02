import { AudioModule } from 'expo-audio';

export async function ensureMicrophonePermission(): Promise<void> {
  const current = await AudioModule.getRecordingPermissionsAsync();
  const result = current.granted ? current : await AudioModule.requestRecordingPermissionsAsync();
  if (!result.granted) {
    throw new Error('Microphone permission is required to record a sleep session.');
  }
}

export async function hasMicrophonePermission(): Promise<boolean> {
  const current = await AudioModule.getRecordingPermissionsAsync();
  return current.granted;
}
