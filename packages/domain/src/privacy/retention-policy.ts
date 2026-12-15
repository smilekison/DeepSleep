export const RETENTION_POLICY = Object.freeze({
  rawAudio: 'transient-processing-only',
  eventClips: { enabledByDefault: false, defaultRetentionDays: 7 },
  sessionMetadata: { defaultRetentionDays: 90 },
  cloudBackup: false,
  researchReuse: false,
});

export function calculateExpiryUtc(createdAtUtc: string, retentionDays: number): string {
  if (!Number.isFinite(retentionDays) || retentionDays < 0) throw new Error('Retention days must be non-negative.');
  const createdAt = Date.parse(createdAtUtc);
  if (!Number.isFinite(createdAt)) throw new Error('Created-at timestamp must be valid.');
  return new Date(createdAt + retentionDays * 86_400_000).toISOString();
}

export function isExpired(expiresAtUtc: string, nowUtc: string): boolean {
  const expiresAt = Date.parse(expiresAtUtc);
  const now = Date.parse(nowUtc);
  if (!Number.isFinite(expiresAt) || !Number.isFinite(now)) throw new Error('Timestamps must be valid.');
  return now >= expiresAt;
}

export interface AudioRetentionCandidate {
  readonly id: string;
  readonly status: string;
  readonly endedAtUtc: string | null;
  readonly updatedAtUtc: string;
}

const FINISHED_STATUSES: ReadonlySet<string> = new Set(['completed', 'failed', 'interrupted']);

/**
 * Sessions whose encrypted audio is past the user's retention period. Only finished sessions are
 * ever selected, so an active or paused recording can never lose audio. `retentionDays === 0`
 * means "process only": any leftover audio from a finished session is due immediately.
 */
export function selectSessionsForAudioCleanup(
  sessions: readonly AudioRetentionCandidate[],
  retentionDays: number,
  nowUtc: string,
): string[] {
  return sessions
    .filter((session) => {
      if (!FINISHED_STATUSES.has(session.status)) return false;
      const basis = session.endedAtUtc ?? session.updatedAtUtc;
      if (!Number.isFinite(Date.parse(basis))) return false;
      return isExpired(calculateExpiryUtc(basis, retentionDays), nowUtc);
    })
    .map((session) => session.id);
}
