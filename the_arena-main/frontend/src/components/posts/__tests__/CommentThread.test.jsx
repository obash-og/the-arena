import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import CommentThread from '../CommentThread';
import { AuthProvider } from '../../../contexts/AuthContext';
import { commentAPI } from '../../../services/apiHelpers';

// Mock the API helpers
vi.mock('../../../services/apiHelpers', () => ({
  commentAPI: {
    getComments: vi.fn(),
    addComment: vi.fn(),
    updateComment: vi.fn(),
    deleteComment: vi.fn(),
  },
}));

const mockComments = [
  {
    id: 1,
    author: {
      id: 2,
      username: 'commenter1',
      profile_picture: null,
    },
    content: 'Great post!',
    created_at: '2024-01-15T10:00:00Z',
    updated_at: '2024-01-15T10:00:00Z',
  },
  {
    id: 2,
    author: {
      id: 3,
      username: 'commenter2',
      profile_picture: null,
    },
    content: 'I agree with this.',
    created_at: '2024-01-15T11:00:00Z',
    updated_at: '2024-01-15T11:00:00Z',
  },
];

const mockUser = {
  id: 1,
  username: 'currentuser',
  email: 'current@test.com',
  profile_picture: null,
};

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider value={{ user: mockUser, isAuthenticated: true }}>
        {component}
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('CommentThread Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('fetches and displays comments on mount', async () => {
    commentAPI.getComments.mockResolvedValue(mockComments);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('Great post!')).toBeInTheDocument();
      expect(screen.getByText('I agree with this.')).toBeInTheDocument();
    });
  });

  it('displays loading state while fetching comments', () => {
    commentAPI.getComments.mockImplementation(() => new Promise(() => {}));

    renderWithProviders(<CommentThread postId={1} />);

    expect(screen.getByRole('status')).toBeInTheDocument(); // Loader component
  });

  it('displays error message when fetching fails', async () => {
    commentAPI.getComments.mockRejectedValue(new Error('Failed to fetch'));

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('Failed to load comments')).toBeInTheDocument();
    });
  });

  it('displays empty state when no comments exist', async () => {
    commentAPI.getComments.mockResolvedValue([]);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('No comments yet. Be the first to comment!')).toBeInTheDocument();
    });
  });

  it('renders comment input field', async () => {
    commentAPI.getComments.mockResolvedValue([]);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
    });
  });

  it('adds new comment when submitted', async () => {
    const user = userEvent.setup();
    const newComment = {
      id: 3,
      author: mockUser,
      content: 'New comment',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    commentAPI.getComments.mockResolvedValue([]);
    commentAPI.addComment.mockResolvedValue(newComment);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText('Write a comment...');
    const submitButton = screen.getByText('Comment');

    await user.type(textarea, 'New comment');
    await user.click(submitButton);

    await waitFor(() => {
      expect(commentAPI.addComment).toHaveBeenCalledWith(1, 'New comment');
      expect(screen.getByText('New comment')).toBeInTheDocument();
    });
  });

  it('clears input after successful comment submission', async () => {
    const user = userEvent.setup();
    const newComment = {
      id: 3,
      author: mockUser,
      content: 'New comment',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    commentAPI.getComments.mockResolvedValue([]);
    commentAPI.addComment.mockResolvedValue(newComment);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText('Write a comment...');
    const submitButton = screen.getByText('Comment');

    await user.type(textarea, 'New comment');
    await user.click(submitButton);

    await waitFor(() => {
      expect(textarea).toHaveValue('');
    });
  });

  it('displays character count for comment input', async () => {
    const user = userEvent.setup();
    commentAPI.getComments.mockResolvedValue([]);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('0/1000')).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText('Write a comment...');
    await user.type(textarea, 'Test');

    expect(screen.getByText('4/1000')).toBeInTheDocument();
  });

  it('disables submit button when comment is empty', async () => {
    commentAPI.getComments.mockResolvedValue([]);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      const submitButton = screen.getByText('Comment');
      expect(submitButton).toBeDisabled();
    });
  });

  it('enables submit button when comment has content', async () => {
    const user = userEvent.setup();
    commentAPI.getComments.mockResolvedValue([]);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText('Write a comment...');
    await user.type(textarea, 'Test comment');

    const submitButton = screen.getByText('Comment');
    expect(submitButton).not.toBeDisabled();
  });

  it('displays retry button on error', async () => {
    commentAPI.getComments.mockRejectedValue(new Error('Failed to fetch'));

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('Try again')).toBeInTheDocument();
    });
  });

  it('retries fetching comments when retry button is clicked', async () => {
    const user = userEvent.setup();
    commentAPI.getComments
      .mockRejectedValueOnce(new Error('Failed to fetch'))
      .mockResolvedValueOnce(mockComments);

    renderWithProviders(<CommentThread postId={1} />);

    await waitFor(() => {
      expect(screen.getByText('Try again')).toBeInTheDocument();
    });

    const retryButton = screen.getByText('Try again');
    await user.click(retryButton);

    await waitFor(() => {
      expect(screen.getByText('Great post!')).toBeInTheDocument();
    });
  });
});
