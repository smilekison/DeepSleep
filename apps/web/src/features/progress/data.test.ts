import { describe, expect, it } from 'vitest';
import { getFeatureSummary, phaseOneFeatures } from './data';

describe('Phase 1 progress catalogue', () => {
  it('keeps feature identifiers unique', () => {
    const ids = phaseOneFeatures.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('does not mark unvalidated snoring inference as complete', () => {
    expect(phaseOneFeatures.find((feature) => feature.id === 'snoring-model')?.status).not.toBe('complete');
  });

  it('never claims iOS capture is complete before a physical-device test', () => {
    expect(phaseOneFeatures.find((feature) => feature.id === 'ios-capture')?.status).not.toBe('complete');
  });

  it('calculates progress from complete statuses only', () => {
    const sample = [
      { ...phaseOneFeatures[0]!, status: 'complete' as const },
      { ...phaseOneFeatures[1]!, status: 'in-progress' as const },
      { ...phaseOneFeatures[2]!, status: 'not-started' as const },
    ];
    expect(getFeatureSummary(sample)).toMatchObject({ total: 3, complete: 1, inProgress: 1, notStarted: 1, percent: 33 });
  });

  it('handles an empty catalogue', () => {
    expect(getFeatureSummary([]).percent).toBe(0);
  });
});
