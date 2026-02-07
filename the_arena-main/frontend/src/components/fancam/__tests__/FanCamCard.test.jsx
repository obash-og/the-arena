import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import FanCamCard from '../FanCamCard';

describe('FanCamCard', () => {
  const mockContent = {
    id: 1,
    user: {
      username: 'testuser',
      profile_picture: 'https://example.com/avatar.jpg',
    },
    content_type: 'photo',
    media_file: 'https://example.com/photo.jpg',
    caption: 'Amazing goal!',
    created_at: new Date().toISOString(),
    reactions: [],
  };

  it('renders user information', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    expect(screen.getByText('testuser')).toBeInTheDocument();
  });

  it('renders photo content', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    const image = screen.getByAltText('Amazing goal!');
    expect(image).toBeInTheDocument();
    expect(image).toHaveAttribute('src', 'https://example.com/photo.jpg');
  });

  it('renders video content', () => {
    const videoContent = {
      ...mockContent,
      content_type: 'video',
      media_file: 'https://example.com/video.mp4',
    };
    
    const mockOnReact = vi.fn();
    const { container } = render(<FanCamCard content={videoContent} onReact={mockOnReact} />);
    
    const video = container.querySelector('video');
    expect(video).toBeInTheDocument();
    expect(video).toHaveAttribute('src', 'https://example.com/video.mp4');
  });

  it('renders caption', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    expect(screen.getByText('Amazing goal!')).toBeInTheDocument();
  });

  it('does not render caption section when caption is empty', () => {
    const contentWithoutCaption = {
      ...mockContent,
      caption: '',
    };
    
    const mockOnReact = vi.fn();
    const { container } = render(
      <FanCamCard content={contentWithoutCaption} onReact={mockOnReact} />
    );
    
    // Check that there's no paragraph with the caption
    const captionParagraphs = container.querySelectorAll('p');
    const hasCaptionText = Array.from(captionParagraphs).some(
      p => p.textContent === ''
    );
    expect(hasCaptionText).toBe(false);
  });

  it('shows react button', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    expect(screen.getByText('React')).toBeInTheDocument();
  });

  it('toggles reaction buttons when react button is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    const reactButton = screen.getByText('React');
    fireEvent.click(reactButton);
    
    expect(screen.getByText('Fire')).toBeInTheDocument();
    expect(screen.getByText('Heart')).toBeInTheDocument();
  });

  it('displays reaction counts', () => {
    const contentWithReactions = {
      ...mockContent,
      reactions: [
        { reaction_type: 'fire' },
        { reaction_type: 'fire' },
        { reaction_type: 'heart' },
      ],
    };
    
    const mockOnReact = vi.fn();
    render(<FanCamCard content={contentWithReactions} onReact={mockOnReact} />);
    
    expect(screen.getByText('🔥 2')).toBeInTheDocument();
    expect(screen.getByText('❤️ 1')).toBeInTheDocument();
  });

  it('calls onReact when a reaction is selected', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    const reactButton = screen.getByText('React');
    fireEvent.click(reactButton);
    
    const fireButton = screen.getByLabelText('React with Fire');
    fireEvent.click(fireButton);
    
    expect(mockOnReact).toHaveBeenCalledWith(1, 'fire');
  });

  it('hides reaction buttons after selecting a reaction', () => {
    const mockOnReact = vi.fn();
    render(<FanCamCard content={mockContent} onReact={mockOnReact} />);
    
    const reactButton = screen.getByText('React');
    fireEvent.click(reactButton);
    
    expect(screen.getByText('Fire')).toBeInTheDocument();
    
    const fireButton = screen.getByLabelText('React with Fire');
    fireEvent.click(fireButton);
    
    expect(screen.queryByText('Fire')).not.toBeInTheDocument();
  });

  it('formats timestamp correctly for recent content', () => {
    const recentContent = {
      ...mockContent,
      created_at: new Date(Date.now() - 30 * 60000).toISOString(), // 30 minutes ago
    };
    
    const mockOnReact = vi.fn();
    render(<FanCamCard content={recentContent} onReact={mockOnReact} />);
    
    expect(screen.getByText(/30m ago/i)).toBeInTheDocument();
  });

  it('handles missing user gracefully', () => {
    const contentWithoutUser = {
      ...mockContent,
      user: null,
    };
    
    const mockOnReact = vi.fn();
    render(<FanCamCard content={contentWithoutUser} onReact={mockOnReact} />);
    
    expect(screen.getByText('Anonymous')).toBeInTheDocument();
  });
});
