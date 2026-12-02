import { createContext, useContext } from 'react';
import type { RecordingSnapshot } from './recording-types';

export interface RecordingPreferences {
  maxSessionDurationHours: number;
}

export interface RecordingContextValue {
  snapshot: RecordingSnapshot;
  busy: boolean;
  start: () => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
  stop: () => Promise<void>;
  withdrawConsent: () => Promise<void>;
  preferences: RecordingPreferences;
  updateRecordingPreferences: (next: RecordingPreferences) => void;
}

export const RecordingContext = createContext<RecordingContextValue | null>(null);

export function useRecordingSession() {
  const context = useContext(RecordingContext);
  if (!context) throw new Error('useRecordingSession must be used within RecordingProvider.');
  return context;
}
