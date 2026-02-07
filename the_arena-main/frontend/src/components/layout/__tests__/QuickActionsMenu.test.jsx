import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import QuickActionsMenu from '../QuickActionsMenu';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

// Mock API helpers
const mockGetCurrentGameWeek = vi.fn();
vi.mock('../../../services/apiHelpers', () => ({
  getCurrentGameWeek: () => mockGetCurrentGameWeek(),
}));

const renderQuickActionsMenu = (props = {}) => {
  return render(
    <BrowserRouter>
      <QuickActionsMenu {...props} />
    </BrowserRouter>
  );
};

describe('QuickActionsMenu', () => {
  beforeEach(() => {
    mockNavigate.mockClear();
    mockGetCurrentGameWeek.mockClear();
  });

  it('should render the quick actions trigger button', () => {
    mockGetCurrentGameWeek.mockResolvedValue(null);
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    expect(button).toBeInTheDocument();
  });

  it('should display "Create" text', () => {
    mockGetCurrentGameWeek.mockResolvedValue(null);
    renderQuickActionsMenu();
    
    expect(screen.getByText('Create')).toBeInTheDocument();
  });

  it('should open menu when trigger button is clicked', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Create Post')).toBeInTheDocument();
      expect(screen.getByText('Submit Predictions')).toBeInTheDocument();
      expect(screen.getByText('Upload Fan-Cam')).toBeInTheDocument();
    });
  });

  it('should call onCreatePost when Create Post is clicked', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    const mockOnCreatePost = vi.fn();
    renderQuickActionsMenu({ onCreatePost: mockOnCreatePost });
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const createPostButton = screen.getByText('Create Post');
      fireEvent.click(createPostButton);
    });
    
    expect(mockOnCreatePost).toHaveBeenCalled();
  });

  it('should navigate to predictions when Submit Predictions is clicked and available', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    // Wait for game week to be fetched
    await waitFor(() => {
      expect(mockGetCurrentGameWeek).toHaveBeenCalled();
    });
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const predictionsButton = screen.getByText('Submit Predictions');
      fireEvent.click(predictionsButton);
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/predictions');
  });

  it('should navigate to fancam when Upload Fan-Cam is clicked', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const fancamButton = screen.getByText('Upload Fan-Cam');
      fireEvent.click(fancamButton);
    });
    
    expect(mockNavigate).toHaveBeenCalledWith('/fancam');
  });

  it('should show disabled state for Submit Predictions when game week is closed', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: true });
    renderQuickActionsMenu();
    
    // Wait for game week to be fetched
    await waitFor(() => {
      expect(mockGetCurrentGameWeek).toHaveBeenCalled();
    });
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const predictionsButton = screen.getByText('Submit Predictions');
      expect(predictionsButton).toHaveAttribute('aria-disabled', 'true');
      // Verify it has disabled styling
      expect(predictionsButton.className).toContain('cursor-not-allowed');
    });
  });

  it('should show disabled state for Submit Predictions when no active game week', async () => {
    mockGetCurrentGameWeek.mockResolvedValue(null);
    renderQuickActionsMenu();
    
    // Wait for game week to be fetched
    await waitFor(() => {
      expect(mockGetCurrentGameWeek).toHaveBeenCalled();
    });
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const predictionsButton = screen.getByText('Submit Predictions');
      expect(predictionsButton).toHaveAttribute('aria-disabled', 'true');
      // Verify it has disabled styling
      expect(predictionsButton.className).toContain('cursor-not-allowed');
    });
  });

  it('should close menu when clicking outside', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Create Post')).toBeInTheDocument();
    });
    
    // Click outside
    fireEvent.mouseDown(document.body);
    
    await waitFor(() => {
      expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
    });
  });

  it('should close menu when pressing Escape key', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByText('Create Post')).toBeInTheDocument();
    });
    
    // Press Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    
    await waitFor(() => {
      expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
    });
  });

  it('should have proper ARIA attributes', () => {
    mockGetCurrentGameWeek.mockResolvedValue(null);
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    expect(button).toHaveAttribute('aria-haspopup', 'true');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('should update aria-expanded when menu is opened', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(button).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('should close menu after action is selected', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.click(button);
    
    await waitFor(() => {
      const fancamButton = screen.getByText('Upload Fan-Cam');
      fireEvent.click(fancamButton);
    });
    
    await waitFor(() => {
      expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
    });
  });

  it('should support keyboard navigation with Enter key', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.keyDown(button, { key: 'Enter' });
    
    await waitFor(() => {
      expect(screen.getByText('Create Post')).toBeInTheDocument();
    });
  });

  it('should support keyboard navigation with Space key', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    const button = screen.getByRole('button', { name: /quick actions/i });
    fireEvent.keyDown(button, { key: ' ' });
    
    await waitFor(() => {
      expect(screen.getByText('Create Post')).toBeInTheDocument();
    });
  });

  it('should fetch active game week on mount', async () => {
    mockGetCurrentGameWeek.mockResolvedValue({ is_closed: false });
    renderQuickActionsMenu();
    
    await waitFor(() => {
      expect(mockGetCurrentGameWeek).toHaveBeenCalled();
    });
  });

  it('should handle API error gracefully', async () => {
    mockGetCurrentGameWeek.mockRejectedValue(new Error('API Error'));
    renderQuickActionsMenu();
    
    // Wait for API call to complete
    await waitFor(() => {
      expect(mockGetCurrentGameWeek).toHaveBeenCalled();
    });
    
    // Should still render without crashing
    const button = screen.getByRole('button', { name: /quick actions/i });
    expect(button).toBeInTheDocument();
  });
});
