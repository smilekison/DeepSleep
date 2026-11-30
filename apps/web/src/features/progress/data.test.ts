import { describe, expect, it } from 'vitest';
import { phaseOneFeatures, releaseGates } from './data';

describe('Phase 1 progress catalogue', () => {
  it('has unique stable feature identifiers', () => {
    const ids = phaseOneFeatures.map((feature) => feature.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('keeps every feature tied to implementation evidence', () => {
    for (const feature of phaseOneFeatures) {
      expect(feature.name.length).toBeGreaterThan(5);
      expect(feature.description.length).toBeGreaterThan(10);
      expect(feature.evidence.length).toBeGreaterThan(10);
    }
  });

  it('uses valid status values and P0/P1 priorities', () => {
    const statuses = ['complete', 'in-progress', 'not-started', 'blocked', 'needs-validation'];
    for (const feature of phaseOneFeatures) {
      expect(statuses).toContain(feature.status);
      expect(['P0', 'P1']).toContain(feature.priority);
    }
  });

  it('has unique release gate identifiers', () => {
    expect(new Set(releaseGates.map((gate) => gate.id)).size).toBe(releaseGates.length);
  });
});
