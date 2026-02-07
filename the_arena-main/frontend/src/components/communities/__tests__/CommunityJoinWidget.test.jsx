import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import CommunityJoinWidget from '../CommunityJoinWidget';

const mockCommunity = {
  slug: 'test-community',
  name: 'Test Community',
  is_private: false,
};

const mockPrivateCommunity = {
  slug: 'private-community',
  name: 'Private Community',
  is_private: true,
};

describe('CommunityJoinWidget', () => {
  let mockOnJoin;
  let mockOnRequestJoin;
  let mockOnSignIn;

  beforeEach(() => {
    mockOnJoin = vi.fn();
    mockOnRequestJoin = vi.fn();
    mockOnSignIn = vi.fn();
    vi.clearAllMocks();
  });

  describe('Public Community - Authenticated User', () => {
    it('renders Join button for non-member', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = screen.getByRole('button', { name: /Join/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Join');
    });

    it('calls onJoin when Join button is clicked', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = screen.getByRole('button', { name: /Join/i });
      fireEvent.click(button);

      expect(mockOnJoin).toHaveBeenCalledTimes(1);
    });

    it('renders Joined badge for member', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={true}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const joinedBadge = badges.find(badge => badge.textContent.includes('Joined'));
      expect(joinedBadge).toHaveTextContent('Joined');
      expect(joinedBadge).toHaveAttribute('aria-label', 'You are a member of Test Community');
    });
  });

  describe('Private Community - Authenticated User', () => {
    it('renders Request to Join button for non-member', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const button = screen.getByRole('button', { name: /Request to Join/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Request to Join');
    });

    it('calls onRequestJoin when Request to Join button is clicked', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const button = screen.getByRole('button', { name: /Request to Join/i });
      fireEvent.click(button);

      expect(mockOnRequestJoin).toHaveBeenCalledTimes(1);
    });

    it('renders Pending badge when join request is pending', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          joinRequestStatus="pending"
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const pendingBadge = badges.find(badge => badge.textContent.includes('Pending'));
      expect(pendingBadge).toHaveTextContent('Pending');
      expect(pendingBadge).toHaveAttribute('aria-label', 'Join request pending for Private Community. You will be notified when approved.');
    });
  });

  describe('Unauthenticated User', () => {
    it('renders Sign in to Join button for unauthenticated user', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={false}
          onSignIn={mockOnSignIn}
        />
      );

      const button = screen.getByRole('button', { name: /Sign in to Join/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveTextContent('Sign in to Join');
    });

    it('calls onSignIn when Sign in to Join button is clicked', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={false}
          onSignIn={mockOnSignIn}
        />
      );

      const button = screen.getByRole('button', { name: /Sign in to Join/i });
      fireEvent.click(button);

      expect(mockOnSignIn).toHaveBeenCalledTimes(1);
    });
  });

  describe('Loading State', () => {
    it('shows loading spinner and disables button when loading', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
          loading={true}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveTextContent('Loading...');
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('does not call onClick when button is loading', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
          loading={true}
        />
      );

      const button = screen.getByRole('button');
      fireEvent.click(button);

      expect(mockOnJoin).not.toHaveBeenCalled();
    });
  });

  describe('Badge States', () => {
    it('Joined badge is not clickable', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={true}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const joinedBadge = badges.find(badge => badge.textContent.includes('Joined'));
      expect(joinedBadge.tagName).toBe('SPAN');
    });

    it('Pending badge is not clickable', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          joinRequestStatus="pending"
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const pendingBadge = badges.find(badge => badge.textContent.includes('Pending'));
      expect(pendingBadge.tagName).toBe('SPAN');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA labels for Join button', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Join Test Community');
    });

    it('has proper ARIA labels for Request to Join button', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Request to join Private Community. Your request will need approval.');
    });

    it('has proper ARIA labels for Sign in button', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={false}
          onSignIn={mockOnSignIn}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label', 'Sign in to join Test Community');
    });

    it('has proper ARIA labels for Joined badge', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={true}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const joinedBadge = badges.find(badge => badge.textContent.includes('Joined'));
      expect(joinedBadge).toHaveAttribute('aria-label', 'You are a member of Test Community');
    });

    it('has proper ARIA labels for Pending badge', () => {
      render(
        <CommunityJoinWidget
          community={mockPrivateCommunity}
          isMember={false}
          joinRequestStatus="pending"
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      const badges = screen.getAllByRole('status');
      const pendingBadge = badges.find(badge => badge.textContent.includes('Pending'));
      expect(pendingBadge).toHaveAttribute('aria-label', 'Join request pending for Private Community. You will be notified when approved.');
    });

    it('has aria-busy attribute when loading', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
          loading={true}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-busy', 'true');
    });

    it('has aria-disabled attribute when disabled', () => {
      render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
          loading={true}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });

    it('has screen reader announcement region', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const announcementRegion = container.querySelector('[role="status"][aria-live="polite"]');
      expect(announcementRegion).toBeInTheDocument();
      expect(announcementRegion).toHaveClass('sr-only');
    });

    it('icons have aria-hidden attribute', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const icon = container.querySelector('svg');
      expect(icon).toHaveAttribute('aria-hidden', 'true');
    });

    it('has focus-visible styles for keyboard navigation', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('focus-visible:outline-none');
      expect(button).toHaveClass('focus-visible:ring-2');
      expect(button).toHaveClass('focus-visible:ring-primary-500');
    });

    it('meets minimum touch target size (44x44px)', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('min-h-[44px]');
      expect(button).toHaveClass('min-w-[44px]');
    });
  });

  describe('Responsive Design', () => {
    it('applies responsive text sizing', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('text-xs', 'sm:text-sm');
    });

    it('applies responsive padding', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('py-2', 'sm:py-1.5');
    });

    it('prevents text overflow with truncate and max-width', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const textSpan = container.querySelector('button span');
      expect(textSpan).toHaveClass('truncate');
      expect(textSpan).toHaveClass('max-w-[120px]', 'sm:max-w-none');
    });

    it('uses whitespace-nowrap to prevent button text wrapping', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const button = container.querySelector('button');
      expect(button).toHaveClass('whitespace-nowrap');
    });

    it('icons have flex-shrink-0 to prevent squishing', () => {
      const { container } = render(
        <CommunityJoinWidget
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const icon = container.querySelector('svg');
      expect(icon).toHaveClass('flex-shrink-0');
    });
  });
});
