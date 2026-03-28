import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { KeyEntryModal } from '@/components/KeyEntryModal';

describe('KeyEntryModal', () => {
  beforeEach(() => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ hasKey: false }),
    });
  });

  it('renders API key input and Save button when hasKey is false', async () => {
    render(<KeyEntryModal />);
    await waitFor(() => {
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });
    expect(screen.getByRole('button', { name: /save/i })).toBeInTheDocument();
  });

  it('does not show modal when hasKey is true', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ hasKey: true }),
    });
    const { container } = render(<KeyEntryModal />);
    await waitFor(() => {
      expect(container.querySelector('[data-testid="key-modal"]')).toBeNull();
    });
  });
});
