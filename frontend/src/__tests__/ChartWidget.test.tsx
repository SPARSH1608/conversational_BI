import React from 'react';
import { render, screen } from '@testing-library/react';
import { ChartWidget } from '@/components/ChartWidget';

describe('ChartWidget', () => {
  it('renders HTML table when chartType is table', () => {
    render(
      <ChartWidget
        data={[{ name: 'A', value: 1 }]}
        columns={['name', 'value']}
        chartType="table"
      />
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders table when chartType is null', () => {
    render(
      <ChartWidget
        data={[{ name: 'A', value: 1 }]}
        columns={['name', 'value']}
        chartType={null}
      />
    );
    expect(screen.getByRole('table')).toBeInTheDocument();
  });

  it('renders gauge as stat value div when chartType is gauge', () => {
    render(
      <ChartWidget
        data={[{ total: 42000 }]}
        columns={['total']}
        chartType="gauge"
      />
    );
    expect(screen.getByTestId('gauge-value')).toBeInTheDocument();
    expect(screen.getByTestId('gauge-value')).toHaveTextContent('42000');
  });
});
