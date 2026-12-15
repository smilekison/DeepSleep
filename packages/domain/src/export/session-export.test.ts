import { buildSessionExport, SESSION_EXPORT_FORMAT } from './session-export';

describe('buildSessionExport', () => {
  const session = { id: 's1', status: 'completed', startedAtUtc: 'a', endedAtUtc: 'b', durationSeconds: 120 };
  const event = {
    id: 'e1', type: 'snoring_candidate', label: 'Snoring', startedAtUtc: 'a', endedAtUtc: 'b',
    durationMs: 2000, score: 0.7, reviewState: 'confirmed',
  };

  it('includes sessions with their events and a no-audio, no-diagnosis notice', () => {
    const result = buildSessionExport([session], { s1: [event] }, '2026-12-15T00:00:00.000Z');
    expect(result.format).toBe(SESSION_EXPORT_FORMAT);
    expect(result.sessions[0]?.events).toHaveLength(1);
    expect(result.notice).toMatch(/no audio/i);
    expect(result.notice).toMatch(/not a medical diagnosis/i);
    expect(result.sessions[0]).toHaveProperty('capturedSeconds', 120);
    expect(result.sessions[0]).not.toHaveProperty('durationSeconds');
  });

  it('exports only allow-listed fields', () => {
    const leaky = { ...event, recordingUri: 'file:///secret.dsa', extra: 1 } as typeof event;
    const json = JSON.stringify(buildSessionExport([{ ...session, recordingUri: 'file:///x' } as typeof session], { s1: [leaky] }, 'now'));
    expect(json).not.toContain('secret');
    expect(json).not.toContain('recordingUri');
    expect(json).not.toContain('file:///');
  });

  it('keeps response detail only when present and tolerates sessions with no events', () => {
    const result = buildSessionExport([session, { ...session, id: 's2' }], { s1: [{ ...event, detail: 'started=ambient' }] }, 'now');
    expect(result.sessions[0]?.events[0]).toHaveProperty('detail', 'started=ambient');
    expect(result.sessions[1]?.events).toEqual([]);
  });
});
