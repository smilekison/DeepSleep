/**
 * Phase 1 retention defaults. Raw audio is transient unless the user separately
 * enables encrypted event-clip retention. Session summaries are user-deletable.
 */
export const RETENTION_POLICY = Object.freeze({
  rawAudio: 'transient-processing-only',
  eventClips: {
    enabledByDefault: false,
    defaultRetentionDays: 7,
  },
  sessionMetadata: {
    defaultRetentionDays: 90,
  },
  cloudBackup: false,
  researchReuse: false,
});

export function calculateExpiryUtc(createdAtUtc: string, retentionDays: number): string {
  if (!Number.isFinite(retentionDays) || retentionDays < 0) {
    throw new Error('Retention days must be a non-negative finite number.');
  }
  const createdAt = Date.parse(createdAtUtc);
  if (!Number.isFinite(createdAt)) throw new Error('Created-at timestamp must be valid.');
  return new Date(createdAt + retentionDays * 24 * 60 * 60 * 1000).toISOString();
}

export function isExpired(expiresAtUtc: string, nowUtc: string): boolean {
  const expiresAt = Date.parse(expiresAtUtc);
  const now = Date.parse(nowUtc);
  if (!Number.isFinite(expiresAt) || !Number.isFinite(now)) {
    throw new Error('Expiry and current timestamps must be valid.');
  }
  return now >= expiresAt;
}
