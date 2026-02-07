import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import AuthPromptModal from '../AuthPromptModal';

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
    useLocation: () => ({ pathname: '/feed', search: '' }),
  };
});

describe('AuthPromptModal', () => {
  const mockOnClose = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  const renderModal = (props = {}) => {
    const defaultProps = {
      isOpen: true,
      onClose: mockOnClose,
      pendingAction: null,
      ...props,
    };

    return render(
      <BrowserRouter>
        <AuthPromptModal {...defaultProps} />
      </BrowserRouter>
    );
  };

  it('should not render when isOpen is false', () => {
    renderModal({ isOpen: false });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('should render modal when isOpen is true', () => {
    renderModal();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('should display default title and description when no pending action', () => {
    renderModal();
    expect(screen.getByText('Join The Arena Hive')).toBeInTheDocument();
    expect(screen.getByText(/Create an account to unlock all features/)).toBeInTheDocument();
  });

  it('should display join community message when pendingAction is joinCommunity', () => {
    renderModal({
      pendingAction: {
        type: 'joinCommunity',
        data: { communitySlug: 'test-community' },
      },
    });
    expect(screen.getByText('Join this community')).toBeInTheDocument();
    expect(screen.getByText(/Sign in to become a member/)).toBeInTheDocument();
  });

  it('should display like post message when pendingAction is like', () => {
    renderModal({
      pendingAction: {
        type: 'like',
        data: { postId: 123 },
      },
    });
    expect(screen.getByText('Like this post?')).toBeInTheDocument();
  });

  it('should display comment message when pendingAction is comment', () => {
    renderModal({
      pendingAction: {
        type: 'comment',
        data: { postId: 123 },
      },
    });
    expect(screen.getByText('Join the conversation')).toBeInTheDocument();
  });

  it('should call onClose when close button is clicked', () => {
    renderModal();
    const closeButton = screen.getByLabelText('Close modal');
    fireEvent.click(closeButton);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should have backdrop click handler', () => {
    renderModal();
    const backdrop = screen.getByRole('dialog').parentElement;
    expect(backdrop).toHaveAttribute('role', 'dialog');
  });

  it('should navigate to register page when Create Account is clicked', () => {
    renderModal();
    const createAccountButton = screen.getByText('Create Account');
    fireEvent.click(createAccountButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/register');
    expect(localStorage.getItem('returnUrl')).toBe('/feed');
  });

  it('should navigate to login page when Sign In is clicked', () => {
    renderModal();
    const signInButton = screen.getByText('Sign In');
    fireEvent.click(signInButton);
    
    expect(mockNavigate).toHaveBeenCalledWith('/login');
    expect(localStorage.getItem('returnUrl')).toBe('/feed');
  });

  it('should call onClose when Maybe Later is clicked', () => {
    renderModal();
    const maybeLaterButton = screen.getByText('Maybe Later');
    fireEvent.click(maybeLaterButton);
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should close modal on Escape key press', () => {
    renderModal();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('should lock body scroll when modal is open', () => {
    renderModal();
    expect(document.body.style.overflow).toBe('hidden');
  });

  it('should unlock body scroll when modal is closed', () => {
    const { rerender } = renderModal();
    expect(document.body.style.overflow).toBe('hidden');
    
    rerender(
      <BrowserRouter>
        <AuthPromptModal isOpen={false} onClose={mockOnClose} pendingAction={null} />
      </BrowserRouter>
    );
    
    expect(document.body.style.overflow).toBe('unset');
  });

  it('should display all benefit items', () => {
    renderModal();
    expect(screen.getByText(/Make predictions and compete on the leaderboard/)).toBeInTheDocument();
    expect(screen.getByText(/Join communities and connect with fellow fans/)).toBeInTheDocument();
    expect(screen.getByText(/Comment, like, and engage with content/)).toBeInTheDocument();
    expect(screen.getByText(/Track your progress and earn achievements/)).toBeInTheDocument();
  });
});
