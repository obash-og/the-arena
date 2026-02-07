import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import CommunityInfoBadge from '../CommunityInfoBadge';

const mockCommunity = {
  slug: 'test-community',
  name: 'Test Community',
  logo: 'https://example.com/logo.png',
  is_private: false,
};

const mockPrivateCommunity = {
  slug: 'private-community',
  name: 'Private Community',
  logo: 'https://example.com/private-logo.png',
  is_private: true,
};

// Wrapper component to provide Router context
const renderWithRouter = (component) => {
  return render(<BrowserRouter>{component}</BrowserRouter>);
};

describe('CommunityInfoBadge', () => {
  let mockOnJoin;
  let mockOnRequestJoin;
  let mockOnSignIn;

  beforeEach(() => {
    mockOnJoin = vi.fn();
    mockOnRequestJoin = vi.fn();
    mockOnSignIn = vi.fn();
    vi.clearAllMocks();
  });

  describe('Community Information Display', () => {
    it('renders community name and logo', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      expect(screen.getByText('Test Community')).toBeInTheDocument();
      expect(screen.getByAltText('Test Community')).toBeInTheDocument();
    });

    it('renders link to community page', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const link = screen.getByRole('link', { name: /View Test Community/i });
      expect(link).toHaveAttribute('href', '/communities/test-community');
    });

    it('handles missing community data gracefully', () => {
      const { container } = renderWithRouter(
        <CommunityInfoBadge
          community={null}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      expect(container.firstChild).toBeNull();
    });
  });

  describe('Join Widget Integration', () => {
    it('displays join widget by default', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      expect(screen.getByRole('button', { name: /Join/i })).toBeInTheDocument();
    });

    it('hides join widget when showJoinButton is false', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isMember={false}
          isAuthenticated={true}
          onJoin={mockOnJoin}
          showJoinButton={false}
        />
      );

      expect(screen.queryByRole('button', { name: /Join/i })).not.toBeInTheDocument();
    });

    it('passes correct props to CommunityJoinWidget', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isMember={true}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      expect(screen.getByRole('status')).toHaveTextContent('Joined');
    });

    it('displays Request to Join for private communities', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockPrivateCommunity}
          isMember={false}
          isAuthenticated={true}
          onRequestJoin={mockOnRequestJoin}
        />
      );

      expect(screen.getByRole('button', { name: /Request to Join/i })).toBeInTheDocument();
    });
  });

  describe('Responsive Layout', () => {
    it('applies responsive flex classes', () => {
      const { container } = renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('flex-wrap', 'sm:flex-nowrap');
    });

    it('applies responsive gap spacing', () => {
      const { container } = renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const wrapper = container.firstChild;
      expect(wrapper).toHaveClass('gap-2', 'sm:gap-3');
    });

    it('community info section is flexible', () => {
      const { container } = renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const link = screen.getByRole('link');
      expect(link).toHaveClass('flex-1', 'min-w-0');
    });

    it('applies responsive text sizing to community name', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const communityName = screen.getByText('Test Community');
      expect(communityName).toHaveClass('text-xs', 'sm:text-sm');
    });

    it('avatar has responsive sizing classes', () => {
      const { container } = renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const avatar = container.querySelector('.w-8');
      expect(avatar).toHaveClass('w-8', 'h-8', 'sm:w-10', 'sm:h-10');
    });
  });

  describe('Hover Effects', () => {
    it('applies hover transition classes to community link', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const link = screen.getByRole('link');
      expect(link).toHaveClass('group');
      
      const communityName = screen.getByText('Test Community');
      expect(communityName).toHaveClass('group-hover:text-primary-600', 'transition-colors');
    });
  });

  describe('Accessibility', () => {
    it('has proper aria-label for community link', () => {
      renderWithRouter(
        <CommunityInfoBadge
          community={mockCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const link = screen.getByRole('link');
      expect(link).toHaveAttribute('aria-label', 'View Test Community community');
    });

    it('truncates long community names', () => {
      const longNameCommunity = {
        ...mockCommunity,
        name: 'This is a very long community name that should be truncated',
      };

      renderWithRouter(
        <CommunityInfoBadge
          community={longNameCommunity}
          isAuthenticated={true}
          onJoin={mockOnJoin}
        />
      );

      const communityName = screen.getByText(longNameCommunity.name);
      expect(communityName).toHaveClass('truncate');
    });
  });
});
