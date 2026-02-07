import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import CommunitiesList from '../CommunitiesList';

const mockCommunities = [
  {
    id: 1,
    slug: 'manchester-united',
    name: 'Manchester United',
    description: 'Official Manchester United community',
    logo: '/logos/man-utd.png',
    league: { code: 'EPL', name: 'English Premier League' },
    member_count: 1500
  },
  {
    id: 2,
    slug: 'real-madrid',
    name: 'Real Madrid',
    description: 'Official Real Madrid community',
    logo: '/logos/real-madrid.png',
    league: { code: 'LAL', name: 'La Liga' },
    member_count: 2000
  },
  {
    id: 3,
    slug: 'liverpool',
    name: 'Liverpool FC',
    description: 'Official Liverpool community',
    logo: '/logos/liverpool.png',
    league: { code: 'EPL', name: 'English Premier League' },
    member_count: 1800
  }
];

const renderCommunitiesList = (props = {}) => {
  const defaultProps = {
    communities: mockCommunities,
    isLoading: false,
    selectedLeague: 'all',
    onLeagueChange: vi.fn(),
    onJoin: vi.fn(),
    onLeave: vi.fn(),
    userMemberships: [],
    membershipLoading: null,
    ...props
  };

  return render(
    <BrowserRouter>
      <CommunitiesList {...defaultProps} />
    </BrowserRouter>
  );
};

describe('CommunitiesList', () => {
  it('renders all communities when no league filter is selected', () => {
    renderCommunitiesList();
    
    expect(screen.getByText('Manchester United')).toBeInTheDocument();
    expect(screen.getByText('Real Madrid')).toBeInTheDocument();
    expect(screen.getByText('Liverpool FC')).toBeInTheDocument();
  });

  it('displays league filter buttons', () => {
    renderCommunitiesList();
    
    const buttons = screen.getAllByRole('button');
    const buttonTexts = buttons.map(btn => btn.textContent);
    
    expect(buttonTexts).toContain('All Leagues');
    expect(buttonTexts).toContain('English Premier League');
    expect(buttonTexts).toContain('La Liga');
    expect(buttonTexts).toContain('Serie A');
    expect(buttonTexts).toContain('Bundesliga');
    expect(buttonTexts).toContain('Ligue 1');
  });

  it('filters communities by selected league', () => {
    renderCommunitiesList({ selectedLeague: 'EPL' });
    
    expect(screen.getByText('Manchester United')).toBeInTheDocument();
    expect(screen.getByText('Liverpool FC')).toBeInTheDocument();
    expect(screen.queryByText('Real Madrid')).not.toBeInTheDocument();
  });

  it('calls onLeagueChange when league filter is clicked', () => {
    const onLeagueChange = vi.fn();
    renderCommunitiesList({ onLeagueChange });
    
    const buttons = screen.getAllByRole('button');
    const laLigaButton = buttons.find(btn => btn.textContent === 'La Liga');
    fireEvent.click(laLigaButton);
    
    expect(onLeagueChange).toHaveBeenCalledWith('LAL');
  });

  it('displays member count for each community', () => {
    renderCommunitiesList();
    
    expect(screen.getByText('1,500 members')).toBeInTheDocument();
    expect(screen.getByText('2,000 members')).toBeInTheDocument();
    expect(screen.getByText('1,800 members')).toBeInTheDocument();
  });

  it('shows Join Community button for non-member communities', () => {
    renderCommunitiesList({ userMemberships: [] });
    
    const joinButtons = screen.getAllByText('Join Community');
    expect(joinButtons).toHaveLength(3);
  });

  it('shows Leave button for member communities', () => {
    renderCommunitiesList({ userMemberships: ['manchester-united'] });
    
    expect(screen.getByText('Leave')).toBeInTheDocument();
    expect(screen.getAllByText('Join Community')).toHaveLength(2);
  });

  it('calls onJoin when Join Community button is clicked', () => {
    const onJoin = vi.fn();
    renderCommunitiesList({ onJoin });
    
    const joinButtons = screen.getAllByText('Join Community');
    fireEvent.click(joinButtons[0]);
    
    expect(onJoin).toHaveBeenCalledWith('manchester-united');
  });

  it('calls onLeave when Leave button is clicked', () => {
    const onLeave = vi.fn();
    renderCommunitiesList({ 
      userMemberships: ['manchester-united'],
      onLeave 
    });
    
    const leaveButton = screen.getByText('Leave');
    fireEvent.click(leaveButton);
    
    expect(onLeave).toHaveBeenCalledWith('manchester-united');
  });

  it('shows loading state', () => {
    renderCommunitiesList({ isLoading: true });
    
    expect(screen.queryByText('Manchester United')).not.toBeInTheDocument();
  });

  it('shows empty state when no communities match filter', () => {
    renderCommunitiesList({ 
      communities: mockCommunities,
      selectedLeague: 'SA' 
    });
    
    expect(screen.getByText('No communities found for this league.')).toBeInTheDocument();
  });

  it('disables button when membership action is loading', () => {
    renderCommunitiesList({ membershipLoading: 'manchester-united' });
    
    const buttons = screen.getAllByRole('button');
    const loadingButton = buttons.find(btn => btn.textContent === 'Loading...');
    
    expect(loadingButton).toBeDisabled();
  });

  it('displays community descriptions', () => {
    renderCommunitiesList();
    
    expect(screen.getByText('Official Manchester United community')).toBeInTheDocument();
    expect(screen.getByText('Official Real Madrid community')).toBeInTheDocument();
    expect(screen.getByText('Official Liverpool community')).toBeInTheDocument();
  });
});
