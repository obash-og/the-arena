import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import PostCard from '../PostCard';
import { AuthProvider } from '../../../contexts/AuthContext';
import { FeedProvider } from '../../../contexts/FeedContext';

// Mock API
vi.mock('../../../services/api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { results: [] } })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
    put: vi.fn(() => Promise.resolve({ data: {} })),
    delete: vi.fn(() => Promise.resolve({ data: {} })),
  },
}));

// Mock the API helpers
vi.mock('../../../services/apiHelpers', () => ({
  postAPI: {
    upvotePost: vi.fn(),
    downvotePost: vi.fn(),
    likePost: vi.fn(),
    savePost: vi.fn(),
    unsavePost: vi.fn(),
  },
  commentAPI: {
    getComments: vi.fn(() => Promise.resolve({ data: [] })),
    addComment: vi.fn(),
    updateComment: vi.fn(),
    deleteComment: vi.fn(),
  },
  userAPI: {
    followUser: vi.fn(),
    unfollowUser: vi.fn(),
  },
}));

const mockPost = {
  id: 1,
  author: {
    id: 2,
    username: 'testuser',
    profile_picture: null,
    is_following: false,
  },
  content: 'This is a test post #football',
  post_type: 'text',
  created_at: '2024-01-15T10:00:00Z',
  upvote_count: 5,
  downvote_count: 1,
  like_count: 10,
  comment_count: 3,
  user_has_upvoted: false,
  user_has_downvoted: false,
  user_has_liked: false,
  user_has_saved: false,
  league_tags: [],
  prediction: null,
  community: null,
};

const mockUser = {
  id: 1,
  username: 'currentuser',
  email: 'current@test.com',
};

// Mock useAuth hook
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: () => ({
    user: mockUser,
    isAuthenticated: true,
  }),
  AuthProvider: ({ children }) => children,
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <FeedProvider>
          {component}
        </FeedProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('PostCard Component', () => {
  const mockHandlers = {
    onUpvote: vi.fn(),
    onDownvote: vi.fn(),
    onLike: vi.fn(),
    onSave: vi.fn(),
    onFollowChange: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders post content correctly', () => {
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    // Text is split by hashtag link, so check for parts
    expect(screen.getByText(/This is a test post/)).toBeInTheDocument();
    expect(screen.getByText('#football')).toBeInTheDocument();
    expect(screen.getByText('testuser')).toBeInTheDocument();
  });

  it('displays author information', () => {
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByText('testuser')).toBeInTheDocument();
  });

  it('displays engagement counts', () => {
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    // Net score (upvotes - downvotes) = 5 - 1 = 4
    expect(screen.getByText('4')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument(); // likes
    expect(screen.getByText('3')).toBeInTheDocument(); // comments
  });

  it('calls onUpvote when upvote button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    await user.click(upvoteButton);
    
    await waitFor(() => {
      expect(mockHandlers.onUpvote).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('calls onDownvote when downvote button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    const downvoteButton = screen.getByLabelText('Downvote');
    await user.click(downvoteButton);
    
    await waitFor(() => {
      expect(mockHandlers.onDownvote).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('calls onLike when like button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    const likeButton = screen.getByLabelText('Like');
    await user.click(likeButton);
    
    await waitFor(() => {
      expect(mockHandlers.onLike).toHaveBeenCalledWith(mockPost.id);
    });
  });

  it('toggles comment thread when comment button is clicked', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    const commentButton = screen.getByLabelText('Comment');
    
    // Comments should not be visible initially
    expect(screen.queryByPlaceholderText('Write a comment...')).not.toBeInTheDocument();
    
    // Click to show comments
    await user.click(commentButton);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText('Write a comment...')).toBeInTheDocument();
    });
  });

  it('displays prediction tag when post has prediction', () => {
    const postWithPrediction = {
      ...mockPost,
      prediction: {
        predicted_result: '1',
      },
    };
    
    renderWithProviders(<PostCard post={postWithPrediction} {...mockHandlers} />);
    
    expect(screen.getByText(/Prediction:/)).toBeInTheDocument();
    expect(screen.getByText(/Home Win/)).toBeInTheDocument();
  });

  it('displays league tags when present', () => {
    const postWithLeagues = {
      ...mockPost,
      league_tags: [
        { code: 'EPL', name: 'English Premier League' },
        { code: 'LAL', name: 'La Liga' },
      ],
    };
    
    renderWithProviders(<PostCard post={postWithLeagues} {...mockHandlers} />);
    
    expect(screen.getByText('English Premier League')).toBeInTheDocument();
    expect(screen.getByText('La Liga')).toBeInTheDocument();
  });

  it('displays image when post type is image', () => {
    const imagePost = {
      ...mockPost,
      post_type: 'image',
      image: 'https://example.com/image.jpg',
    };
    
    renderWithProviders(<PostCard post={imagePost} {...mockHandlers} />);
    
    const image = screen.getByAltText('Post content');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/image.jpg');
  });

  it('shows follow button for other users posts', () => {
    renderWithProviders(<PostCard post={mockPost} {...mockHandlers} />);
    
    expect(screen.getByText('Follow')).toBeInTheDocument();
  });

  it('does not show follow button for own posts', () => {
    const ownPost = {
      ...mockPost,
      author: {
        ...mockPost.author,
        id: mockUser.id,
      },
    };
    
    renderWithProviders(<PostCard post={ownPost} {...mockHandlers} />);
    
    expect(screen.queryByText('Follow')).not.toBeInTheDocument();
  });

  it('highlights upvote button when user has upvoted', () => {
    const upvotedPost = {
      ...mockPost,
      user_has_upvoted: true,
    };
    
    renderWithProviders(<PostCard post={upvotedPost} {...mockHandlers} />);
    
    const upvoteButton = screen.getByLabelText('Upvote');
    expect(upvoteButton).toHaveClass('text-primary-600');
  });

  it('highlights like button when user has liked', () => {
    const likedPost = {
      ...mockPost,
      user_has_liked: true,
    };
    
    renderWithProviders(<PostCard post={likedPost} {...mockHandlers} />);
    
    const likeButton = screen.getByLabelText('Like');
    expect(likeButton).toHaveClass('text-red-600');
  });
});
