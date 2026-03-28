import React from 'react';
import { render, screen } from '@testing-library/react';
import { DashboardBuilder } from '@/components/DashboardBuilder';

describe('DashboardBuilder', () => {
  it('renders Save Dashboard button when no dashboardId', () => {
    render(<DashboardBuilder />);
    expect(screen.getByRole('button', { name: /save dashboard/i })).toBeInTheDocument();
  });

  it('renders empty state message when no widgets', () => {
    render(<DashboardBuilder />);
    expect(screen.getByText(/no widgets/i)).toBeInTheDocument();
  });
});
