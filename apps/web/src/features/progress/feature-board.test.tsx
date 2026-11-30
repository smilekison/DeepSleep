import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FeatureBoard } from './feature-board';

describe('FeatureBoard', () => {
  it('renders the capability inventory with its evidence disclaimer', () => {
    render(<FeatureBoard />);
    expect(screen.getByText(/capabilities/)).toBeInTheDocument();
    expect(screen.getByText('Status reflects committed implementation evidence')).toBeInTheDocument();
  });

  it('filters capabilities by search text', () => {
    render(<FeatureBoard />);
    fireEvent.change(screen.getByLabelText('Search Phase 1 features'), { target: { value: 'snoring inference' } });
    expect(screen.getByText('On-device snoring inference')).toBeInTheDocument();
    expect(screen.queryByText('Configurable local notifications')).not.toBeInTheDocument();
  });

  it('filters capabilities by delivery status', () => {
    render(<FeatureBoard />);
    fireEvent.click(screen.getByRole('button', { name: 'Not started' }));
    expect(screen.getByText('On-device snoring inference')).toBeInTheDocument();
    expect(screen.queryByText('Modular monorepo workspace')).not.toBeInTheDocument();
  });
});
