import { describe, expect, it } from 'vitest';
import { getFeatureSummary, phaseOneFeatures } from './data';

describe('Phase 1 progress catalogue', () => {
  it('keeps all feature identifiers unique', () => {
    const ids = phaseOneFeatures.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('does not describe the missing snoring model as shipped', () => {
    expect(phaseOneFeatures.find((feature) => feature.id === 'snoring-model')?.status).toBe('not-started');
  });

  it('computes progress from complete statuses only', () => {
    expect(getFeatureSummary([
      { ...phaseOneFeatures[0], status: 'complete' },
      { ...phaseOneFeatures[1], status: 'in-progress' },
      { ...phaseOneFeatures[2], status: 'not-started' },
    ])).toMatchObject({ total: 3, complete: 1, inProgress: 1, notStarted: 1, percent: 33 });
  });

  it('handles an empty catalogue', () => {
    expect(getFeatureSummary([]).percent).toBe(0);
  });
});
