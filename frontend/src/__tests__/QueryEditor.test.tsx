import React from 'react';
import { render, screen } from '@testing-library/react';
import { QueryEditor } from '@/components/QueryEditor';

describe('QueryEditor', () => {
  it('renders question textarea and Ask button', () => {
    render(<QueryEditor connectionString="postgres://test" onResult={jest.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ask/i })).toBeInTheDocument();
  });

  it('Ask button is disabled when textarea is empty', () => {
    render(<QueryEditor connectionString="postgres://test" onResult={jest.fn()} />);
    expect(screen.getByRole('button', { name: /ask/i })).toBeDisabled();
  });
});
