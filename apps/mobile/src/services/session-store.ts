import * as SQLite from 'expo-sqlite';
import { deleteRecordingFile } from './recording-files';
import { nativeCapture } from '@/platform/audio/native-capture';

export type SessionStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';
export type CaptureSegmentStatus = 'recording' | 'paused' | 'interrupted' | 'completed';

export interface CaptureSegment {
  id: string;
  sessionId: string;
  startedAtUtc: string;
  endedAtUtc: string | null;
  capturedSeconds: number;
  status: CaptureSegmentStatus;
  gapBeforeSeconds: number;
  recordingUri: string | null;
}


export interface StoredSession {
  id: string;
  status: SessionStatus;
  startedAtUtc: string | null;
  endedAtUtc: string | null;
  durationSeconds: number;
  recordingUri: string | null;
  updatedAtUtc: string;
}

type SessionSnapshot = Omit<StoredSession, 'id' | 'updatedAtUtc'> & { sessionId: string | null };

let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function database(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = (async () => {
      const db = await SQLite.openDatabaseAsync('deepsleep-local.db');
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;
        CREATE TABLE IF NOT EXISTS sleep_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          status TEXT NOT NULL,
          started_at_utc TEXT,
          ended_at_utc TEXT,
          duration_seconds INTEGER NOT NULL DEFAULT 0,
          recording_uri TEXT,
          updated_at_utc TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_sleep_sessions_updated
          ON sleep_sessions(updated_at_utc DESC);

        CREATE TABLE IF NOT EXISTS capture_segments (
          id TEXT PRIMARY KEY NOT NULL,
          session_id TEXT NOT NULL REFERENCES sleep_sessions(id) ON DELETE CASCADE,
          started_at_utc TEXT NOT NULL,
          ended_at_utc TEXT,
          captured_seconds INTEGER NOT NULL DEFAULT 0,
          status TEXT NOT NULL,
          gap_before_seconds INTEGER NOT NULL DEFAULT 0,
          recording_uri TEXT
        );
        CREATE INDEX IF NOT EXISTS idx_capture_segments_session
          ON capture_segments(session_id, started_at_utc ASC);
      `);
      return db;
    })().catch((error) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

/** Persist session metadata locally; audio bytes never leave the device. */
export async function saveSessionRecord(snapshot: SessionSnapshot): Promise<void> {
  if (!snapshot.sessionId) return;
  const db = await database();
  await db.runAsync(
    `INSERT INTO sleep_sessions
      (id, status, started_at_utc, ended_at_utc, duration_seconds, recording_uri, updated_at_utc)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       status = excluded.status,
       ended_at_utc = excluded.ended_at_utc,
       duration_seconds = excluded.duration_seconds,
       recording_uri = excluded.recording_uri,
       updated_at_utc = excluded.updated_at_utc`,
    snapshot.sessionId,
    snapshot.status,
    snapshot.startedAtUtc,
    snapshot.endedAtUtc,
    Math.max(0, Math.floor(snapshot.durationSeconds)),
    snapshot.recordingUri,
    new Date().toISOString(),
  );
}

/**
 * Append or update one bounded capture segment in the local session manifest.
 * Segment times represent observed capture, not estimated sleep time.
 */
export async function saveCaptureSegment(segment: CaptureSegment): Promise<void> {
  if (!segment.id || !segment.sessionId) throw new Error('Segment and session identifiers are required.');
  if (!Number.isFinite(segment.capturedSeconds) || segment.capturedSeconds < 0) {
    throw new Error('Captured seconds must be a non-negative finite number.');
  }
  if (!Number.isInteger(segment.gapBeforeSeconds) || segment.gapBeforeSeconds < 0) {
    throw new Error('Gap duration must be a non-negative integer.');
  }
  if (!Number.isFinite(Date.parse(segment.startedAtUtc))) throw new Error('Segment start time must be valid.');
  if (segment.endedAtUtc && Date.parse(segment.endedAtUtc) < Date.parse(segment.startedAtUtc)) {
    throw new Error('Segment end time cannot precede its start time.');
  }
  const db = await database();
  await db.runAsync(
    `INSERT INTO capture_segments
      (id, session_id, started_at_utc, ended_at_utc, captured_seconds, status, gap_before_seconds, recording_uri)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       ended_at_utc = excluded.ended_at_utc,
       captured_seconds = excluded.captured_seconds,
       status = excluded.status,
       gap_before_seconds = excluded.gap_before_seconds,
       recording_uri = excluded.recording_uri`,
    segment.id,
    segment.sessionId,
    segment.startedAtUtc,
    segment.endedAtUtc,
    Math.floor(segment.capturedSeconds),
    segment.status,
    segment.gapBeforeSeconds,
    segment.recordingUri,
  );
}

/** Return the observed audio segments for one session in chronological order. */
export async function listCaptureSegments(sessionId: string): Promise<CaptureSegment[]> {
  const db = await database();
  return db.getAllAsync<CaptureSegment>(
    `SELECT id, session_id AS sessionId, started_at_utc AS startedAtUtc,
      ended_at_utc AS endedAtUtc, captured_seconds AS capturedSeconds,
      status, gap_before_seconds AS gapBeforeSeconds, recording_uri AS recordingUri
     FROM capture_segments WHERE session_id = ?
     ORDER BY started_at_utc ASC`,
    sessionId,
  );
}

export async function deleteSessionRecord(sessionId: string): Promise<boolean> {
  const db = await database();
  const result = await db.runAsync('DELETE FROM sleep_sessions WHERE id = ?', sessionId);
  return result.changes > 0;
}

export async function getSessionById(sessionId: string): Promise<StoredSession | null> {
  if (!sessionId || sessionId.length > 80 || !/^[A-Za-z0-9_-]+$/.test(sessionId)) {
    throw new Error('Invalid session identifier.');
  }
  const db = await database();
  return db.getFirstAsync<StoredSession>(
    `SELECT id, status, started_at_utc AS startedAtUtc,
      ended_at_utc AS endedAtUtc, duration_seconds AS durationSeconds,
      recording_uri AS recordingUri, updated_at_utc AS updatedAtUtc
     FROM sleep_sessions WHERE id = ? LIMIT 1`,
    sessionId,
  );
}

export async function loadLatestSession(): Promise<StoredSession | null> {
  const db = await database();
  return db.getFirstAsync<StoredSession>(
    `SELECT id, status, started_at_utc AS startedAtUtc,
      ended_at_utc AS endedAtUtc, duration_seconds AS durationSeconds,
      recording_uri AS recordingUri, updated_at_utc AS updatedAtUtc
     FROM sleep_sessions ORDER BY updated_at_utc DESC LIMIT 1`,
  );
}

export interface SessionDeletionResult {
  deleted: boolean;
  fileDeleted: boolean;
}

/**
 * Removes a session record and its app-private recording file.
 * If file deletion fails, the database row is retained so cleanup can be retried.
 */
export async function deleteSessionAndAudio(sessionId: string): Promise<SessionDeletionResult> {
  const db = await database();
  const session = await db.getFirstAsync<Pick<StoredSession, 'recordingUri'>>(
    'SELECT recording_uri AS recordingUri FROM sleep_sessions WHERE id = ?',
    sessionId,
  );
  if (!session) return { deleted: false, fileDeleted: false };

  let fileDeleted = true;
  try {
    await nativeCapture.deleteSession(sessionId);
    if (session.recordingUri) fileDeleted = await deleteRecordingFile(session.recordingUri);
  } catch {
    return { deleted: false, fileDeleted: false };
  }
  if (!fileDeleted) return { deleted: false, fileDeleted: false };

  const result = await db.runAsync('DELETE FROM sleep_sessions WHERE id = ?', sessionId);
  return { deleted: result.changes > 0, fileDeleted };
}

export async function listRecentSessions(days = 7): Promise<StoredSession[]> {
  const db = await database();
  const requestedDays = Number.isFinite(days) ? Math.floor(days) : 7;
  const safeDays = Math.max(1, Math.min(30, requestedDays));
  return db.getAllAsync<StoredSession>(
    `SELECT id, status, started_at_utc AS startedAtUtc,
      ended_at_utc AS endedAtUtc, duration_seconds AS durationSeconds,
      recording_uri AS recordingUri, updated_at_utc AS updatedAtUtc
     FROM sleep_sessions
     WHERE updated_at_utc >= ?
     ORDER BY updated_at_utc DESC`,
    new Date(Date.now() - safeDays * 24 * 60 * 60 * 1000).toISOString(),
  );
}

/** Finished sessions (any age) that may still hold encrypted audio; the caller applies the retention rule. */
export async function listFinishedSessions(limit = 500): Promise<StoredSession[]> {
  const db = await database();
  return db.getAllAsync<StoredSession>(
    `SELECT id, status, started_at_utc AS startedAtUtc,
      ended_at_utc AS endedAtUtc, duration_seconds AS durationSeconds,
      recording_uri AS recordingUri, updated_at_utc AS updatedAtUtc
     FROM sleep_sessions
     WHERE status IN ('completed', 'failed', 'interrupted')
     ORDER BY updated_at_utc ASC LIMIT ?`,
    Math.max(1, Math.min(2000, Math.floor(limit))),
  );
}

/** Coverage summary for a session's observed capture segments. */
export interface CaptureCoverageSummary {
  sessionId: string;
  segmentCount: number;
  capturedSeconds: number;
  gapSeconds: number;
  coveragePercent: number | null;
  observedStartUtc: string | null;
  observedEndUtc: string | null;
}

/**
 * Summarise only timestamps and captured-segment metadata. A missing interval
 * is a capture gap, not evidence that the user was asleep or awake.
 */
export async function getCaptureCoverageSummary(sessionId: string): Promise<CaptureCoverageSummary> {
  const segments = await listCaptureSegments(sessionId);
  if (segments.length === 0) {
    return {
      sessionId,
      segmentCount: 0,
      capturedSeconds: 0,
      gapSeconds: 0,
      coveragePercent: null,
      observedStartUtc: null,
      observedEndUtc: null,
    };
  }

  const ordered = [...segments].sort((a, b) => Date.parse(a.startedAtUtc) - Date.parse(b.startedAtUtc));
  const capturedSeconds = ordered.reduce((total, segment) => total + Math.max(0, segment.capturedSeconds), 0);
  const gaps = ordered.reduce((total, segment) => total + Math.max(0, segment.gapBeforeSeconds), 0);
  const firstStart = ordered[0]?.startedAtUtc ?? null;
  const lastEnd = ordered.reduce<string | null>((latest, segment) => {
    const candidate = segment.endedAtUtc;
    if (!candidate) return latest;
    return !latest || Date.parse(candidate) > Date.parse(latest) ? candidate : latest;
  }, null);
  const elapsedSeconds = firstStart && lastEnd
    ? Math.max(0, (Date.parse(lastEnd) - Date.parse(firstStart)) / 1000)
    : null;
  const coveragePercent = elapsedSeconds === null || elapsedSeconds === 0
    ? null
    : Math.min(100, Math.round((capturedSeconds / elapsedSeconds) * 100));

  return {
    sessionId,
    segmentCount: ordered.length,
    capturedSeconds,
    gapSeconds: gaps,
    coveragePercent,
    observedStartUtc: firstStart,
    observedEndUtc: lastEnd,
  };
}
