import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import OnboardingCompletion from '../OnboardingCompletion';
import useOnboarding from '../../../hooks/useOnboarding';

// Mock the useOnboarding hook
vi.mock('../../../hooks/useOnboarding');

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

describe('OnboardingCompletion', () => {
  const mockCompleteOnboarding = vi.fn();

  const defaultUserData = {
    username: 'testuser',
    first_name: 'John',
    last_name: 'Doe',
  };

  const defaultLeagues = [
    { id: 1, name: 'Premier League' },
    { id: 2, name: 'La Liga' },
  ];

  const defaultTeams = ['Manchester United', 'Real Madrid'];

  beforeEach(() => {
    vi.clearAllMocks();
    
    useOnboarding.mockReturnValue({
      completeOnboarding: mockCompleteOnboarding,
      loading: false,
    });
  });

  const renderComponent = (props = {}) => {
    return render(
      <BrowserRouter>
        <OnboardingCompletion
          userData={defaultUserData}
          selectedLeagues={defaultLeagues}
          selectedTeams={defaultTeams}
          {...props}
        />
      </BrowserRouter>
    );
  };

  it('renders congratulations message', () => {
    renderComponent();
    expect(screen.getByText(/You're All Set!/i)).toBeInTheDocument();
    expect(screen.getByText(/Welcome to The Arena Hive community/i)).toBeInTheDocument();
  });

  it('renders profile summary heading', () => {
    renderComponent();
    expect(screen.getByText('Your Profile Summary')).toBeInTheDocument();
  });

  it('displays username in summary', () => {
    renderComponent();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('@testuser')).toBeInTheDocument();
  });

  it('displays full name in summary', () => {
    renderComponent();
    expect(screen.getByText('Full Name')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('displays favorite leagues in summary', () => {
    renderComponent();
    expect(screen.getByText('Favorite Leagues')).toBeInTheDocument();
    expect(screen.getByText('Premier League, La Liga')).toBeInTheDocument();
  });

  it('displays favorite teams in summary', () => {
    renderComponent();
    expect(screen.getByText('Favorite Teams')).toBeInTheDocument();
    expect(screen.getByText('Manchester United, Real Madrid')).toBeInTheDocument();
  });

  it('does not display full name section if not provided', () => {
    renderComponent({
      userData: { username: 'testuser' },
    });
    expect(screen.queryByText('Full Name')).not.toBeInTheDocument();
  });

  it('does not display leagues section if empty', () => {
    renderComponent({
      selectedLeagues: [],
    });
    expect(screen.queryByText('Favorite Leagues')).not.toBeInTheDocument();
  });

  it('does not display teams section if empty', () => {
    renderComponent({
      selectedTeams: [],
    });
    expect(screen.queryByText('Favorite Teams')).not.toBeInTheDocument();
  });

  it('renders Start Exploring button', () => {
    renderComponent();
    const button = screen.getByLabelText('Start exploring The Arena Hive');
    expect(button).toBeInTheDocument();
    expect(button).toHaveTextContent('Start Exploring');
  });

  it('calls completeOnboarding and navigates to feed on button click', async () => {
    mockCompleteOnboarding.mockResolvedValue({ success: true });
    
    renderComponent();
    
    const button = screen.getByLabelText('Start exploring The Arena Hive');
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/feed');
    });
  });

  it('navigates to feed even if completeOnboarding fails', async () => {
    mockCompleteOnboarding.mockResolvedValue({ success: false, error: 'API error' });
    
    renderComponent();
    
    const button = screen.getByLabelText('Start exploring The Arena Hive');
    fireEvent.click(button);

    await waitFor(() => {
      expect(mockCompleteOnboarding).toHaveBeenCalledTimes(1);
      expect(mockNavigate).toHaveBeenCalledWith('/feed');
    });
  });

  it('shows loading state when completing', async () => {
    mockCompleteOnboarding.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    renderComponent();
    
    const button = screen.getByLabelText('Start exploring The Arena Hive');
    fireEvent.click(button);

    await waitFor(() => {
      expect(screen.getByText('Completing...')).toBeInTheDocument();
    });
  });

  it('disables button while completing', async () => {
    mockCompleteOnboarding.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    renderComponent();
    
    const button = screen.getByLabelText('Start exploring The Arena Hive');
    fireEvent.click(button);

    await waitFor(() => {
      expect(button).toBeDisabled();
    });
  });

  it('renders trophy icon', () => {
    const { container } = renderComponent();
    const svgs = container.querySelectorAll('svg');
    expect(svgs.length).toBeGreaterThan(0);
  });

  it('renders call to action text', () => {
    renderComponent();
    expect(screen.getByText(/You're ready to make predictions, join communities, and compete with fans worldwide!/i)).toBeInTheDocument();
  });
});
