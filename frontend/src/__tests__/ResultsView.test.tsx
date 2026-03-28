import React from 'react';
import { render, screen } from '@testing-library/react';
import { ResultsView } from '@/components/ResultsView';

describe('ResultsView', () => {
  it('renders nothing when result is null', () => {
    const { container } = render(
      <ResultsView result={null} onAddToDashboard={jest.fn()} />
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('renders SQL and row count when result is provided', () => {
    const result = {
      id: 'q1',
      sql: 'SELECT * FROM orders',
      data: [{ id: 1 }],
      columns: ['id'],
      rowCount: 1,
      chartType: 'table' as const,
    };
    render(<ResultsView result={result} onAddToDashboard={jest.fn()} />);
    expect(screen.getByText(/SELECT \* FROM orders/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /add to dashboard/i })).toBeInTheDocument();
  });
});
