import * as FileSystem from 'expo-file-system/legacy';

/**
 * Deletes only files owned by DeepSleep's app-private document directory.
 * External paths and content URIs are deliberately refused.
 */
export async function deleteRecordingFile(uri: string): Promise<boolean> {
  const root = FileSystem.documentDirectory;
  if (!root || !uri.startsWith(root)) {
    throw new Error('The recording path is outside DeepSleep app storage; refusing to delete it.');
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (!info.exists) return true;
    await FileSystem.deleteAsync(uri, { idempotent: true });
    return true;
  } catch {
    return false;
  }
}
