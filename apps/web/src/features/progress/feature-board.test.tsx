import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FeatureBoard } from './feature-board';

describe('FeatureBoard', () => {
  it('renders the inventory with an evidence disclaimer', () => {
    render(<FeatureBoard />);
    expect(screen.getByText(/capabilities/)).toBeTruthy();
    expect(screen.getByText('Status reflects committed implementation evidence')).toBeTruthy();
  });

  it('filters by search query', () => {
    render(<FeatureBoard />);
    fireEvent.change(screen.getByLabelText('Search Phase 1 features'), { target: { value: 'snoring inference' } });
    expect(screen.getByText('On-device snoring inference')).toBeTruthy();
    expect(screen.queryByText('Configurable local notifications')).toBeNull();
  });

  it('filters by implementation status', () => {
    render(<FeatureBoard />);
    fireEvent.click(screen.getByRole('button', { name: 'Not started' }));
    expect(screen.getByText('On-device snoring inference')).toBeTruthy();
    expect(screen.queryByText('Modular monorepo workspace')).toBeNull();
  });
});
