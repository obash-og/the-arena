import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import CommunityCard from '../CommunityCard';

// Mock the usePublicAccess hook
vi.mock('../../../hooks/usePublicAccess', () => ({
  default: vi.fn(() => ({
    requireAuth: vi.fn((action) => {
      action();
      return true;
    }),
    isPublic: false,
    isAuthenticated: true,
  })),
}));

const mockCommunity = {
  id: 1,
  slug: 'manchester-united',
  name: 'Manchester United',
  description: 'Official Manchester United community for fans worldwide',
  logo: '/logos/man-utd.png',
  league: { code: 'EPL', name: 'English Premier League' },
  member_count: 1500
};

const renderCommunityCard = (props = {}) => {
  const defaultProps = {
    community: mockCommunity,
    onJoin: vi.fn(),
    onLeave: vi.fn(),
    isMember: false,
    isLoading: false,
    ...props
  };

  return render(
    <BrowserRouter>
      <CommunityCard {...defaultProps} />
    </BrowserRouter>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('CommunityCard', () => {
  it('renders community information', () => {
    renderCommunityCard();
    
    expect(screen.getByText('Manchester United')).toBeInTheDocument();
    expect(screen.getByText('English Premier League')).toBeInTheDocument();
    expect(screen.getByText(/Official Manchester United community/)).toBeInTheDocument();
    expect(screen.getByText('1,500 members')).toBeInTheDocument();
  });

  it('displays Join Community button for non-members', () => {
    renderCommunityCard({ isMember: false });
    
    expect(screen.getByText('Join Community')).toBeInTheDocument();
  });

  it('displays Leave button for members', () => {
    renderCommunityCard({ isMember: true });
    
    expect(screen.getByText('Leave')).toBeInTheDocument();
  });

  it('calls onJoin when Join Community button is clicked', () => {
    const onJoin = vi.fn();
    renderCommunityCard({ onJoin, isMember: false });
    
    const joinButton = screen.getByText('Join Community');
    fireEvent.click(joinButton);
    
    expect(onJoin).toHaveBeenCalledWith('manchester-united');
  });

  it('calls onLeave when Leave button is clicked', () => {
    const onLeave = vi.fn();
    renderCommunityCard({ onLeave, isMember: true });
    
    const leaveButton = screen.getByText('Leave');
    fireEvent.click(leaveButton);
    
    expect(onLeave).toHaveBeenCalledWith('manchester-united');
  });

  it('disables button when loading', () => {
    renderCommunityCard({ isLoading: true });
    
    const button = screen.getByRole('button');
    expect(button).toBeDisabled();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('links to community page', () => {
    renderCommunityCard();
    
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/communities/manchester-united');
  });

  it('handles community with string league instead of object', () => {
    const communityWithStringLeague = {
      ...mockCommunity,
      league: 'English Premier League'
    };
    
    renderCommunityCard({ community: communityWithStringLeague });
    
    expect(screen.getByText('English Premier League')).toBeInTheDocument();
  });

  it('handles missing member count', () => {
    const communityWithoutCount = {
      ...mockCommunity,
      member_count: undefined
    };
    
    renderCommunityCard({ community: communityWithoutCount });
    
    expect(screen.getByText('0 members')).toBeInTheDocument();
  });

  it('truncates long descriptions', () => {
    const communityWithLongDesc = {
      ...mockCommunity,
      description: 'This is a very long description that should be truncated after two lines to maintain a clean card layout and prevent the card from becoming too tall'
    };
    
    const { container } = renderCommunityCard({ community: communityWithLongDesc });
    
    const description = container.querySelector('.line-clamp-2');
    expect(description).toBeInTheDocument();
  });
});
