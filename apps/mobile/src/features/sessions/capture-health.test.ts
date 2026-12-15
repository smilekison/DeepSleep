import { describeCaptureHealth, formatCoverage, STALE_AFTER_SECONDS } from './capture-health';

const base = {
  status: 'recording',
  startedAtUtc: '2026-12-15T22:00:00.000Z',
  capturedSeconds: 600,
  lastCommittedAudioAtUtc: '2026-12-15T22:10:00.000Z',
  gapCount: 0,
  detectionStatus: 'ready' as const,
  nowMs: Date.parse('2026-12-15T22:10:05.000Z'),
};

describe('describeCaptureHealth', () => {
  it('reports healthy listening with coverage', () => {
    const health = describeCaptureHealth(base);
    expect(health.level).toBe('good');
    expect(health.coverage).toBeCloseTo(600 / 605, 3);
  });

  it('flags stalled audio as a problem instead of showing a healthy state', () => {
    const health = describeCaptureHealth({ ...base, nowMs: Date.parse('2026-12-15T22:10:00.000Z') + (STALE_AFTER_SECONDS + 5) * 1000 });
    expect(health.level).toBe('problem');
    expect(health.headline).toMatch(/stopped saving/i);
  });

  it('is honest about gaps and missing detection', () => {
    expect(describeCaptureHealth({ ...base, gapCount: 2 }).detail).toMatch(/2 interruptions/);
    expect(describeCaptureHealth({ ...base, gapCount: 1 }).detail).toMatch(/1 interruption /);
    expect(describeCaptureHealth({ ...base, detectionStatus: 'unavailable' }).level).toBe('attention');
  });

  it('treats interrupted and failed sessions as problems with next steps', () => {
    expect(describeCaptureHealth({ ...base, status: 'interrupted' }).level).toBe('problem');
    expect(describeCaptureHealth({ ...base, status: 'failed' }).detail).toMatch(/try again/i);
  });

  it('does not invent coverage in the first minute or without a start time', () => {
    expect(describeCaptureHealth({ ...base, nowMs: Date.parse('2026-12-15T22:00:30.000Z'), lastCommittedAudioAtUtc: null, capturedSeconds: 0 }).coverage).toBeNull();
    expect(describeCaptureHealth({ ...base, startedAtUtc: null }).coverage).toBeNull();
  });

  it('never calls recorded time sleep', () => {
    for (const status of ['recording', 'paused', 'completed', 'finalising']) {
      const text = JSON.stringify(describeCaptureHealth({ ...base, status }));
      expect(text).not.toMatch(/you slept|sleep duration/i);
    }
  });

  it('formats coverage', () => {
    expect(formatCoverage(null)).toBe('Measuring…');
    expect(formatCoverage(0.987)).toBe('99% of the night captured so far');
  });
});
