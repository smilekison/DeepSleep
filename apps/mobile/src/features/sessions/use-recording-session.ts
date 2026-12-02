import { useContext } from 'react';
import { RecordingContext } from './recording-context';

export function useRecordingSession() {
  const context = useContext(RecordingContext);
  if (!context) throw new Error('useRecordingSession must be used within RecordingProvider.');
  return context;
}
