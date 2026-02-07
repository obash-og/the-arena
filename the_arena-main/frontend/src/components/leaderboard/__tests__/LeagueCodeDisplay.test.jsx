import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import LeagueCodeDisplay from '../LeagueCodeDisplay';

// Mock toast
vi.mock('../../../utils/toast', () => ({
  default: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('LeagueCodeDisplay', () => {
  const mockCode = 'ABC12345';

  beforeEach(() => {
    // Mock clipboard API
    Object.assign(navigator, {
      clipboard: {
        writeText: vi.fn(() => Promise.resolve()),
      },
    });
  });

  it('renders league code prominently', () => {
    render(<LeagueCodeDisplay code={mockCode} />);
    
    expect(screen.getByText(mockCode)).toBeInTheDocument();
    expect(screen.getByText('League Code')).toBeInTheDocument();
  });

  it('displays copy code button', () => {
    render(<LeagueCodeDisplay code={mockCode} />);
    
    const copyButton = screen.getByRole('button', { name: /copy league code/i });
    expect(copyButton).toBeInTheDocument();
  });

  it('generates and displays shareable invitation link', () => {
    render(<LeagueCodeDisplay code={mockCode} />);
    
    const expectedLink = `${window.location.origin}/mini-leagues/join?code=${mockCode}`;
    const linkInput = screen.getByDisplayValue(expectedLink);
    expect(linkInput).toBeInTheDocument();
  });

  it('copies code to clipboard when copy button is clicked', async () => {
    const toast = await import('../../../utils/toast');
    render(<LeagueCodeDisplay code={mockCode} />);
    
    const copyButton = screen.getByRole('button', { name: /copy league code/i });
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(mockCode);
      expect(toast.default.success).toHaveBeenCalledWith('League code copied to clipboard!');
    });
  });

  it('copies invitation link to clipboard when copy link button is clicked', async () => {
    const toast = await import('../../../utils/toast');
    render(<LeagueCodeDisplay code={mockCode} />);
    
    const expectedLink = `${window.location.origin}/mini-leagues/join?code=${mockCode}`;
    const copyLinkButton = screen.getByRole('button', { name: /copy invitation link/i });
    fireEvent.click(copyLinkButton);
    
    await waitFor(() => {
      expect(navigator.clipboard.writeText).toHaveBeenCalledWith(expectedLink);
      expect(toast.default.success).toHaveBeenCalledWith('Invitation link copied to clipboard!');
    });
  });

  it('shows success state after copying code', async () => {
    render(<LeagueCodeDisplay code={mockCode} />);
    
    const copyButton = screen.getByRole('button', { name: /copy league code/i });
    fireEvent.click(copyButton);
    
    await waitFor(() => {
      expect(screen.getByText('Copied!')).toBeInTheDocument();
    });
  });
});
