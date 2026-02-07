import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import Button from '../shared/Button';
import PostEngagementFooter from '../posts/PostEngagementFooter';

describe('Responsive Touch Targets', () => {
  describe('Button Component', () => {
    it('should have minimum 44px height for small buttons', () => {
      const { container } = render(<Button size="sm">Click me</Button>);
      const button = container.querySelector('button');
      
      expect(button).toHaveClass('min-h-[44px]');
    });

    it('should have minimum 44px height for medium buttons', () => {
      const { container } = render(<Button size="md">Click me</Button>);
      const button = container.querySelector('button');
      
      expect(button).toHaveClass('min-h-[44px]');
    });

    it('should have minimum 48px height for large buttons', () => {
      const { container } = render(<Button size="lg">Click me</Button>);
      const button = container.querySelector('button');
      
      expect(button).toHaveClass('min-h-[48px]');
    });
  });

  describe('PostEngagementFooter', () => {
    const mockPost = {
      id: 1,
      upvote_count: 10,
      downvote_count: 2,
      like_count: 5,
      comment_count: 3,
      user_has_upvoted: false,
      user_has_downvoted: false,
      user_has_liked: false,
      user_has_saved: false,
    };

    const mockHandlers = {
      onUpvote: () => {},
      onDownvote: () => {},
      onLike: () => {},
      onComment: () => {},
      onShare: () => {},
      onSave: () => {},
    };

    it('should have minimum 44px touch targets for all engagement buttons', () => {
      const { container } = render(
        <PostEngagementFooter post={mockPost} {...mockHandlers} />
      );

      const buttons = container.querySelectorAll('button');
      
      buttons.forEach(button => {
        expect(button).toHaveClass('min-w-[44px]');
        expect(button).toHaveClass('min-h-[44px]');
      });
    });

    it('should have proper spacing between buttons on mobile', () => {
      const { container } = render(
        <PostEngagementFooter post={mockPost} {...mockHandlers} />
      );

      const buttonContainer = container.querySelector('.flex');
      expect(buttonContainer).toHaveClass('gap-1');
      expect(buttonContainer).toHaveClass('sm:gap-2');
    });

    it('should render all engagement buttons', () => {
      const { container } = render(
        <PostEngagementFooter post={mockPost} {...mockHandlers} />
      );

      const buttons = container.querySelectorAll('button');
      
      // Should have upvote, downvote, like, comment, share, and save buttons
      expect(buttons.length).toBeGreaterThanOrEqual(6);
    });
  });
});
