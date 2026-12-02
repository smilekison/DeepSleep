import { createContext } from 'react';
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
