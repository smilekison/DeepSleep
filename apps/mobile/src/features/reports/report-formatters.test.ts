import { buildSessionCsv, buildSessionPdfHtml, type SessionReportExportData } from './report-formatters';

const baseEvent = {
  id: 'event-1',
  type: 'snoring_candidate' as const,
  label: 'Snoring "possible"',
  startedAtUtc: '2026-12-02T23:00:00.000Z',
  endedAtUtc: '2026-12-02T23:00:04.000Z',
  durationMs: 4_000,
  score: 0.7,
  detector: 'yamnet-audioset',
  detectorVersion: 'yamnet-1',
  reviewState: 'unreviewed' as const,
};

const base: SessionReportExportData = {
  sessionId: 'sleep-1',
  startedAtUtc: '2026-12-02T21:00:00.000Z',
  endedAtUtc: '2026-12-03T05:00:00.000Z',
  durationSeconds: 8 * 60 * 60,
  coverage: {
    sessionId: 'sleep-1',
    segmentCount: 2,
    capturedSeconds: 28_800,
    gapSeconds: 0,
    coveragePercent: 100,
    observedStartUtc: '2026-12-02T21:00:00.000Z',
    observedEndUtc: '2026-12-03T05:00:00.000Z',
  },
  events: [baseEvent],
};

describe('session report formatters', () => {
  it('rejects invalid session IDs before writing an export file', async () => {
    const { exportSessionCsv, exportSessionPdf } = await import('./session-export');
    const invalid = { ...base, sessionId: '../outside' };
    await expect(exportSessionCsv(invalid)).rejects.toThrow('Invalid session identifier.');
    await expect(exportSessionPdf(invalid)).rejects.toThrow('Invalid session identifier.');
  });


  it('generates a correctly escaped CSV without including raw audio', () => {
    const csv = buildSessionCsv(base);
    expect(csv).toContain('"recordType","sessionId"');
    expect(csv).toContain('"Snoring ""possible"""');
    expect(csv).toContain('"0.7"');
    expect(csv).not.toContain('.dsa');
    expect(csv.split('\n')).toHaveLength(3);
  });

  it('escapes user-controlled labels and session identifiers in the PDF HTML', () => {
    const html = buildSessionPdfHtml({
      ...base,
      sessionId: '<night&1>',
      events: [{
        ...baseEvent,
        label: '<img src=x onerror=alert(1)> & "noise"',
      }],
    });
    expect(html).toContain('&lt;night&amp;1&gt;');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;noise&quot;');
    expect(html).not.toContain('<img src=x');
  });

  it('rejects unsafe session IDs before export paths can be created', () => {
    expect(() => buildSessionCsv({ ...base, sessionId: '../outside' })).not.toThrow();
    expect(buildSessionPdfHtml({ ...base, sessionId: '<invalid>' })).toContain('&lt;invalid&gt;');
  });

  it('states the medical and privacy limitations in the exported report', () => {
    const html = buildSessionPdfHtml(base);
    expect(html).toContain('not validated for medical use');
    expect(html).toContain('does not diagnose sleep apnoea');
    expect(html).toContain('Audio is not included in this report');
  });
});
