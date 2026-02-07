import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import {
  PostCardSkeleton,
  CommunityCardSkeleton,
  LeaderboardRowSkeleton,
  FeedSkeleton,
  CommunitiesGridSkeleton,
  LeaderboardSkeleton,
} from '../SkeletonLoader';

describe('SkeletonLoader Components', () => {
  describe('PostCardSkeleton', () => {
    it('should render skeleton for post card', () => {
      const { container } = render(<PostCardSkeleton />);
      expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });

    it('should have loading aria labels', () => {
      render(<PostCardSkeleton />);
      const loadingElements = screen.getAllByLabelText('Loading');
      expect(loadingElements.length).toBeGreaterThan(0);
    });
  });

  describe('CommunityCardSkeleton', () => {
    it('should render skeleton for community card', () => {
      const { container } = render(<CommunityCardSkeleton />);
      expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });
  });

  describe('LeaderboardRowSkeleton', () => {
    it('should render skeleton for leaderboard row', () => {
      const { container } = render(<LeaderboardRowSkeleton />);
      expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
    });
  });

  describe('FeedSkeleton', () => {
    it('should render multiple post skeletons', () => {
      const { container } = render(<FeedSkeleton count={3} />);
      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should render correct number of post cards', () => {
      const { container } = render(<FeedSkeleton count={5} />);
      // Each PostCardSkeleton is wrapped in a div, so we count direct children
      const postCards = container.querySelector('.space-y-4').children;
      expect(postCards.length).toBe(5);
    });
  });

  describe('CommunitiesGridSkeleton', () => {
    it('should render multiple community skeletons', () => {
      const { container } = render(<CommunitiesGridSkeleton count={6} />);
      const skeletons = container.querySelectorAll('.animate-pulse');
      expect(skeletons.length).toBeGreaterThan(0);
    });

    it('should render in grid layout', () => {
      const { container } = render(<CommunitiesGridSkeleton />);
      const grid = container.querySelector('.grid');
      expect(grid).toBeInTheDocument();
    });
  });

  describe('LeaderboardSkeleton', () => {
    it('should render multiple leaderboard rows', () => {
      const { container } = render(<LeaderboardSkeleton count={10} />);
      const rows = container.querySelectorAll('.animate-pulse');
      expect(rows.length).toBeGreaterThan(0);
    });
  });
});
