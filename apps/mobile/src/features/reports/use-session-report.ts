import { useCallback, useEffect, useState } from 'react';
import { nativeCapture, type SoundEvent } from '@/platform/audio/native-capture';
import { getCaptureCoverageSummary, getSessionById, type CaptureCoverageSummary, type StoredSession } from '@/services/session-store';

export interface SessionReportState {
  storedSession: StoredSession | null;
  coverage: CaptureCoverageSummary | null;
  coverageError: string | null;
  events: SoundEvent[];
  reviewingId: string | null;
  reviewError: string | null;
  reviewEvent: (eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain') => Promise<void>;
}

export function useSessionReport(sessionId: string | null, historicalSessionId?: string): SessionReportState {
  const [storedSession, setStoredSession] = useState<StoredSession | null>(null);
  const [coverage, setCoverage] = useState<CaptureCoverageSummary | null>(null);
  const [coverageError, setCoverageError] = useState<string | null>(null);
  const [events, setEvents] = useState<SoundEvent[]>([]);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    if (!historicalSessionId) {
      return () => { active = false; };
    }
    void getSessionById(historicalSessionId).then((record) => {
      if (active) setStoredSession(record);
    }).catch((cause) => {
      if (active) setCoverageError(cause instanceof Error ? cause.message : 'The selected session could not be loaded.');
    });
    return () => { active = false; };
  }, [historicalSessionId]);

  const refresh = useCallback(async () => {
    setCoverageError(null);
    setReviewError(null);
    setReviewingId(null);
    if (!sessionId) {
      setCoverage(null);
      setEvents([]);
      setCoverageError(null);
      return;
    }
    try {
      const [summary, detected] = await Promise.all([
        getCaptureCoverageSummary(sessionId),
        nativeCapture.getSoundEvents(sessionId),
      ]);
      setCoverage(summary);
      setEvents(detected);
      setCoverageError(null);
    } catch (cause) {
      setCoverageError(cause instanceof Error ? cause.message : 'Capture coverage could not be loaded.');
      setEvents([]);
    }
  }, [sessionId]);

  useEffect(() => {
    let active = true;
    const task = Promise.resolve().then(() => { if (active) return refresh(); });
    return () => { active = false; void task; };
  }, [refresh]);

  const reviewEvent = useCallback(async (eventId: string, reviewState: 'confirmed' | 'dismissed' | 'uncertain') => {
    if (!sessionId || reviewingId) return;
    setReviewingId(eventId);
    setReviewError(null);
    try {
      setEvents(await nativeCapture.updateSoundEventReview(sessionId, eventId, reviewState));
    } catch (cause) {
      setReviewError(cause instanceof Error ? cause.message : 'The event review could not be saved.');
    } finally {
      setReviewingId(null);
    }
  }, [sessionId, reviewingId]);

  return { storedSession, coverage, coverageError, events, reviewingId, reviewError, reviewEvent };
}
