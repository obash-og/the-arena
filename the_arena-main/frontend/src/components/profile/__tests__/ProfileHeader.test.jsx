import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProfileHeader from '../ProfileHeader';
import { useAuth } from '../../../contexts/AuthContext';

// Mock the hooks
vi.mock('../../../contexts/AuthContext', () => ({
  useAuth: vi.fn(),
}));

vi.mock('../FollowButton', () => ({
  default: ({ userId }) => <button>Follow Button for {userId}</button>,
}));

const mockUser = {
  id: 1,
  username: 'testuser',
  email: 'testuser@example.com',
  bio: 'Test bio',
  profile_picture: 'https://example.com/avatar.jpg',
  current_badge: 'Bronze Expert',
  total_cumulative_score: 150,
  followers_count: 10,
  following_count: 20,
  posts_count: 5,
};

describe('ProfileHeader', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders user information correctly', () => {
    useAuth.mockReturnValue({ user: { id: 2 } });

    render(
      <ProfileHeader
        user={mockUser}
        isOwnProfile={false}
        onEditClick={vi.fn()}
      />
    );

    expect(screen.getByText('testuser@example.com')).toBeInTheDocument();
    expect(screen.getByText('@testuser')).toBeInTheDocument();
    expect(screen.getByText('Test bio')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
    expect(screen.getByText('Total Points')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
    expect(screen.getByText('Followers')).toBeInTheDocument();
    expect(screen.getByText('20')).toBeInTheDocument();
    expect(screen.getByText('Following')).toBeInTheDocument();
    expect(screen.getByText('5')).toBeInTheDocument();
    expect(screen.getByText('Posts')).toBeInTheDocument();
  });

  it('shows Edit Profile button for own profile', () => {
    useAuth.mockReturnValue({ user: { id: 1 } });

    const onEditClick = vi.fn();

    render(
      <ProfileHeader
        user={mockUser}
        isOwnProfile={true}
        onEditClick={onEditClick}
      />
    );

    const editButton = screen.getByRole('button', { name: /edit profile/i });
    expect(editButton).toBeInTheDocument();
  });

  it('calls onEditClick when Edit Profile button is clicked', async () => {
    useAuth.mockReturnValue({ user: { id: 1 } });

    const onEditClick = vi.fn();
    const user = userEvent.setup();

    render(
      <ProfileHeader
        user={mockUser}
        isOwnProfile={true}
        onEditClick={onEditClick}
      />
    );

    const editButton = screen.getByRole('button', { name: /edit profile/i });
    await user.click(editButton);

    expect(onEditClick).toHaveBeenCalledTimes(1);
  });

  it('shows Follow button for other users profile', () => {
    useAuth.mockReturnValue({ user: { id: 2 } });

    render(
      <ProfileHeader
        user={mockUser}
        isOwnProfile={false}
        onEditClick={vi.fn()}
      />
    );

    expect(screen.getByText(/Follow Button for 1/)).toBeInTheDocument();
  });

  it('renders without bio if not provided', () => {
    useAuth.mockReturnValue({ user: { id: 2 } });

    const userWithoutBio = { ...mockUser, bio: '' };

    render(
      <ProfileHeader
        user={userWithoutBio}
        isOwnProfile={false}
        onEditClick={vi.fn()}
      />
    );

    expect(screen.queryByText('Test bio')).not.toBeInTheDocument();
  });

  it('renders without badge if not provided', () => {
    useAuth.mockReturnValue({ user: { id: 2 } });

    const userWithoutBadge = { ...mockUser, current_badge: null };

    render(
      <ProfileHeader
        user={userWithoutBadge}
        isOwnProfile={false}
        onEditClick={vi.fn()}
      />
    );

    // Badge component should not be rendered
    expect(screen.queryByText('Bronze Expert')).not.toBeInTheDocument();
  });

  it('returns null if user is not provided', () => {
    useAuth.mockReturnValue({ user: { id: 2 } });

    const { container } = render(
      <ProfileHeader
        user={null}
        isOwnProfile={false}
        onEditClick={vi.fn()}
      />
    );

    expect(container.firstChild).toBeNull();
  });
});
