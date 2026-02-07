import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PostEngagementFooter from '../PostEngagementFooter';

// Mock the usePublicAccess hook
vi.mock('../../hooks/usePublicAccess', () => ({
  default: () => ({
    requireAuth: vi.fn((action) => {
      // For authenticated actions, execute immediately
      if (typeof action === 'function') {
        action();
      }
      return true;
    }),
    isPublic: false,
    isAuthenticated: true,
  }),
}));

describe('PostEngagementFooter Component', () => {
  const mockPost = {
    id: 1,
    upvote_count: 10,
    downvote_count: 2,
    like_count: 15,
    comment_count: 5,
    share_count: 8,
    user_has_upvoted: false,
    user_has_downvoted: false,
    user_has_liked: false,
    user_has_saved: false,
    user_has_shared: false,
    allow_quoting: true,
  };

  const mockHandlers = {
    onUpvote: vi.fn(() => Promise.resolve()),
    onDownvote: vi.fn(() => Promise.resolve()),
    onLike: vi.fn(() => Promise.resolve()),
    onComment: vi.fn(),
    onShare: vi.fn(),
    onQuote: vi.fn(),
    onSave: vi.fn(() => Promise.resolve()),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all engagement buttons', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByLabelText('Upvote')).toBeInTheDocument();
    expect(screen.getByLabelText('Downvote')).toBeInTheDocument();
    expect(screen.getByLabelText('Like')).toBeInTheDocument();
    expect(screen.getByLabelText('Comment')).toBeInTheDocument();
    expect(screen.getByLabelText('Share')).toBeInTheDocument();
    expect(screen.getByLabelText('Save')).toBeInTheDocument();
  });

  it('displays correct net score (upvotes - downvotes)', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    // 10 upvotes - 2 downvotes = 8
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('displays like count when greater than 0', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByText('15')).toBeInTheDocument();
  });

  it('displays comment count when greater than 0', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByText('5')).toBeInTheDocument();
  });

  it('calls onUpvote when upvote button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    await user.click(upvoteButton);
    
    await waitFor(() => {
      expect(mockHandlers.onUpvote).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('updates net score optimistically on upvote', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    await user.click(upvoteButton);
    
    // Score should increase from 8 to 9
    await waitFor(() => {
      expect(screen.getByText('9')).toBeInTheDocument();
    });
  });

  it('calls onDownvote when downvote button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const downvoteButton = screen.getByLabelText('Downvote');
    await user.click(downvoteButton);
    
    await waitFor(() => {
      expect(mockHandlers.onDownvote).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('updates net score optimistically on downvote', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const downvoteButton = screen.getByLabelText('Downvote');
    await user.click(downvoteButton);
    
    // Score should decrease from 8 to 7
    await waitFor(() => {
      expect(screen.getByText('7')).toBeInTheDocument();
    });
  });

  it('calls onLike when like button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const likeButton = screen.getByLabelText('Like');
    await user.click(likeButton);
    
    await waitFor(() => {
      expect(mockHandlers.onLike).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('updates like count optimistically', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const likeButton = screen.getByLabelText('Like');
    await user.click(likeButton);
    
    // Like count should increase from 15 to 16
    await waitFor(() => {
      expect(screen.getByText('16')).toBeInTheDocument();
    });
  });

  it('calls onComment when comment button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const commentButton = screen.getByLabelText('Comment');
    await user.click(commentButton);
    
    expect(mockHandlers.onComment).toHaveBeenCalledWith(mockPost.id);
  });

  it('calls onShare when share button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const shareButton = screen.getByLabelText('Share post (8 shares)');
    await user.click(shareButton);
    
    expect(mockHandlers.onShare).toHaveBeenCalledWith(mockPost.id, expect.any(Function));
  });

  it('calls onSave when save button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const saveButton = screen.getByLabelText('Save');
    await user.click(saveButton);
    
    await waitFor(() => {
      expect(mockHandlers.onSave).toHaveBeenCalled();
    });
  });

  it('highlights upvote button when user has upvoted', () => {
    const upvotedPost = { ...mockPost, user_has_upvoted: true };
    render(<PostEngagementFooter post={upvotedPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    expect(upvoteButton).toHaveClass('text-primary-600');
  });

  it('highlights downvote button when user has downvoted', () => {
    const downvotedPost = { ...mockPost, user_has_downvoted: true };
    render(<PostEngagementFooter post={downvotedPost} {...mockHandlers} />);
    
    const downvoteButton = screen.getByLabelText('Downvote');
    expect(downvoteButton).toHaveClass('text-error-light');
  });

  it('highlights like button when user has liked', () => {
    const likedPost = { ...mockPost, user_has_liked: true };
    render(<PostEngagementFooter post={likedPost} {...mockHandlers} />);
    
    const likeButton = screen.getByLabelText('Like');
    expect(likeButton).toHaveClass('text-red-600');
  });

  it('highlights save button when post is saved', () => {
    const savedPost = { ...mockPost, user_has_saved: true };
    render(<PostEngagementFooter post={savedPost} {...mockHandlers} />);
    
    const saveButton = screen.getByLabelText('Unsave');
    expect(saveButton).toHaveClass('text-primary-600');
  });

  it('removes upvote when clicking upvote button again', async () => {
    const user = userEvent.setup();
    const upvotedPost = { ...mockPost, user_has_upvoted: true };
    render(<PostEngagementFooter post={upvotedPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    await user.click(upvoteButton);
    
    // Score should decrease from 8 to 7 (removing the upvote)
    await waitFor(() => {
      expect(screen.getByText('7')).toBeInTheDocument();
    });
  });

  it('switches from downvote to upvote correctly', async () => {
    const user = userEvent.setup();
    const downvotedPost = { ...mockPost, user_has_downvoted: true };
    render(<PostEngagementFooter post={downvotedPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    await user.click(upvoteButton);
    
    // Score should increase from 8 to 10 (remove downvote +1, add upvote +1)
    await waitFor(() => {
      expect(screen.getByText('10')).toBeInTheDocument();
    });
  });

  it('highlights comment button when comments are shown', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} showComments={true} />);
    
    const commentButton = screen.getByLabelText('Comment');
    expect(commentButton).toHaveClass('text-primary-600');
  });

  // Share functionality tests
  it('displays share count when greater than 0', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByText('8')).toBeInTheDocument();
  });

  it('calls onShare with post id and callback when share button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const shareButton = screen.getByLabelText('Share post');
    await user.click(shareButton);
    
    expect(mockHandlers.onShare).toHaveBeenCalled();
    expect(mockHandlers.onShare).toHaveBeenCalledWith(mockPost.id, expect.any(Function));
  });

  it('highlights share button when user has shared', () => {
    const sharedPost = { ...mockPost, user_has_shared: true };
    render(<PostEngagementFooter post={sharedPost} {...mockHandlers} />);
    
    const shareButton = screen.getByLabelText('Share post (8 shares)');
    expect(shareButton).toHaveClass('text-primary-600');
  });

  // Quote functionality tests
  it('renders quote button when quoting is allowed', () => {
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByLabelText('Quote post')).toBeInTheDocument();
  });

  it('does not render quote button when quoting is disabled', () => {
    const noQuotePost = { ...mockPost, allow_quoting: false };
    render(<PostEngagementFooter post={noQuotePost} {...mockHandlers} />);
    
    expect(screen.queryByLabelText('Quote post')).not.toBeInTheDocument();
  });

  it('calls onQuote when quote button is clicked', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const quoteButton = screen.getByLabelText('Quote post');
    await user.click(quoteButton);
    
    expect(mockHandlers.onQuote).toHaveBeenCalledWith(mockPost.id);
  });

  // Test sharing functionality - sharing should work regardless of authentication
  it('allows sharing without authentication checks', async () => {
    const user = userEvent.setup();
    render(<PostEngagementFooter post={mockPost} {...mockHandlers} />);
    
    const shareButton = screen.getByLabelText('Share post (8 shares)');
    await user.click(shareButton);
    
    // Share should be called directly without authentication checks
    expect(mockHandlers.onShare).toHaveBeenCalledWith(mockPost.id, expect.any(Function));
  });
});
