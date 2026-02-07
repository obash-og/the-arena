import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import LeaderboardTable from '../LeaderboardTable';

// Mock the Avatar and Badge components
vi.mock('../../shared/Avatar', () => ({
  default: ({ alt }) => <div data-testid="avatar">{alt}</div>,
}));

vi.mock('../../shared/Badge', () => ({
  default: ({ tier }) => <div data-testid="badge">{tier}</div>,
}));

const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('LeaderboardTable', () => {
  const mockUsers = [
    {
      id: 1,
      username: 'user1',
      profile_picture: null,
      current_badge: 'Platinum Oracle',
      total_points: 2500,
      rank: 1,
    },
    {
      id: 2,
      username: 'user2',
      profile_picture: null,
      current_badge: 'Gold Master',
      total_points: 1500,
      rank: 2,
    },
    {
      id: 3,
      username: 'user3',
      profile_picture: null,
      current_badge: 'Silver Expert',
      total_points: 800,
      rank: 3,
    },
  ];

  it('should render loading state', () => {
    renderWithRouter(
      <LeaderboardTable users={[]} currentUserId={1} loading={true} />
    );

    const spinner = document.querySelector('.animate-spin');
    expect(spinner).toBeInTheDocument();
  });

  it('should render empty state when no users', () => {
    renderWithRouter(
      <LeaderboardTable users={[]} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('No leaderboard data available yet')).toBeInTheDocument();
  });

  it('should render user list', () => {
    renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getAllByText('user1').length).toBeGreaterThan(0);
    expect(screen.getAllByText('user2').length).toBeGreaterThan(0);
    expect(screen.getAllByText('user3').length).toBeGreaterThan(0);
  });

  it('should display rank numbers', () => {
    renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('#3')).toBeInTheDocument();
  });

  it('should display points', () => {
    renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('2500')).toBeInTheDocument();
    expect(screen.getByText('1500')).toBeInTheDocument();
    expect(screen.getByText('800')).toBeInTheDocument();
  });

  it('should highlight current user', () => {
    const { container } = renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('(You)')).toBeInTheDocument();
    
    // Check if the row has the highlight class
    const userRow = container.querySelector('tr.bg-blue-50');
    expect(userRow).toBeInTheDocument();
  });

  it('should display badges', () => {
    renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('Platinum Oracle')).toBeInTheDocument();
    expect(screen.getByText('Gold Master')).toBeInTheDocument();
    expect(screen.getByText('Silver Expert')).toBeInTheDocument();
  });

  it('should display medal emojis for top 3', () => {
    renderWithRouter(
      <LeaderboardTable users={mockUsers} currentUserId={1} loading={false} />
    );

    expect(screen.getByText('🥇')).toBeInTheDocument();
    expect(screen.getByText('🥈')).toBeInTheDocument();
    expect(screen.getByText('🥉')).toBeInTheDocument();
  });
});
