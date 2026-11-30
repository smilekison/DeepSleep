import * as SQLite from 'expo-sqlite';

export type SessionStatus = 'idle' | 'preparing' | 'recording' | 'paused' | 'interrupted' | 'finalising' | 'completed' | 'failed';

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

export async function deleteSessionRecord(sessionId: string): Promise<boolean> {
  const db = await database();
  const result = await db.runAsync('DELETE FROM sleep_sessions WHERE id = ?', sessionId);
  return result.changes > 0;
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
  if (session.recordingUri) {
    const { deleteRecordingFile } = await import('./recording-files');
    fileDeleted = await deleteRecordingFile(session.recordingUri);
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
