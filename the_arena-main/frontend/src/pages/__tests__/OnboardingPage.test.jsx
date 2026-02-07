import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import OnboardingPage from '../OnboardingPage';

// Mock the hooks
vi.mock('../../hooks/useOnboarding', () => ({
  default: () => ({
    status: null,
    error: null,
    fetchStatus: vi.fn().mockResolvedValue({
      success: true,
      data: {
        onboarding_completed: false,
        current_step: 0,
        user_data: {
          username: '',
          email: 'test@example.com',
        },
      },
    }),
    uploadProfilePicture: vi.fn().mockResolvedValue({ success: true }),
    setFullName: vi.fn().mockResolvedValue({ success: true }),
    setFavoriteLeagues: vi.fn().mockResolvedValue({ success: true }),
    setFavoriteTeams: vi.fn().mockResolvedValue({ success: true }),
    completeOnboarding: vi.fn().mockResolvedValue({ success: true }),
    skipStep: vi.fn().mockResolvedValue({ success: true }),
  }),
}));

vi.mock('../../hooks/useOnboardingState', () => ({
  default: () => ({
    currentStep: 0,
    totalSteps: 7,
    formData: {
      username: '',
      profilePicture: null,
      firstName: '',
      lastName: '',
      favoriteLeagues: [],
      favoriteTeams: [],
    },
    nextStep: vi.fn(),
    prevStep: vi.fn(),
    goToStep: vi.fn(),
    updateFormData: vi.fn(),
    clearStorage: vi.fn(),
  }),
}));

// Mock the onboarding components
vi.mock('../../components/onboarding', () => ({
  OnboardingLayout: ({ children }) => <div data-testid="onboarding-layout">{children}</div>,
  OnboardingWelcome: ({ onContinue }) => (
    <div data-testid="onboarding-welcome">
      <button onClick={onContinue}>Get Started</button>
    </div>
  ),
  OnboardingUsername: () => <div data-testid="onboarding-username">Username Step</div>,
  OnboardingProfilePicture: () => <div data-testid="onboarding-profile-picture">Profile Picture Step</div>,
  OnboardingFullName: () => <div data-testid="onboarding-full-name">Full Name Step</div>,
  OnboardingLeagueSelection: () => <div data-testid="onboarding-league-selection">League Selection Step</div>,
  OnboardingTeamSelection: () => <div data-testid="onboarding-team-selection">Team Selection Step</div>,
  OnboardingCompletion: () => <div data-testid="onboarding-completion">Completion Step</div>,
}));

// Mock SuspenseLoader
vi.mock('../../components/shared/SuspenseLoader', () => ({
  default: () => <div data-testid="suspense-loader">Loading...</div>,
}));

describe('OnboardingPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders the onboarding page', async () => {
    render(
      <BrowserRouter>
        <OnboardingPage />
      </BrowserRouter>
    );

    // Wait for initialization to complete
    await waitFor(() => {
      expect(screen.queryByTestId('suspense-loader')).not.toBeInTheDocument();
    });

    // Should render the onboarding layout
    expect(screen.getByTestId('onboarding-layout')).toBeInTheDocument();
  });

  it('renders the welcome step initially', async () => {
    render(
      <BrowserRouter>
        <OnboardingPage />
      </BrowserRouter>
    );

    // Wait for initialization
    await waitFor(() => {
      expect(screen.queryByTestId('suspense-loader')).not.toBeInTheDocument();
    });

    // Should show the welcome step
    expect(screen.getByTestId('onboarding-welcome')).toBeInTheDocument();
  });

  it('shows loading state during initialization', () => {
    render(
      <BrowserRouter>
        <OnboardingPage />
      </BrowserRouter>
    );

    // Should show loader initially
    expect(screen.getByTestId('suspense-loader')).toBeInTheDocument();
  });
});
