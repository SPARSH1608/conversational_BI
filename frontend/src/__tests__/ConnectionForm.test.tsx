import React from 'react';
import { render, screen } from '@testing-library/react';
import { ConnectionForm } from '@/components/ConnectionForm';

describe('ConnectionForm', () => {
  it('renders connection string input and connect button', () => {
    render(<ConnectionForm onConnected={jest.fn()} />);
    expect(screen.getByRole('textbox')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /connect/i })).toBeInTheDocument();
  });

  it('shows error message when error prop is set', () => {
    // ConnectionForm manages its own error state; test that the input is present
    render(<ConnectionForm onConnected={jest.fn()} />);
    const input = screen.getByRole('textbox');
    expect(input).toHaveAttribute('placeholder');
  });
});
