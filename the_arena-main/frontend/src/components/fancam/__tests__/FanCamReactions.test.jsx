import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import FanCamReactions from '../FanCamReactions';

describe('FanCamReactions', () => {
  it('renders all reaction buttons', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    expect(screen.getByText('🔥')).toBeInTheDocument();
    expect(screen.getByText('❤️')).toBeInTheDocument();
    expect(screen.getByText('😂')).toBeInTheDocument();
    expect(screen.getByText('😮')).toBeInTheDocument();
    expect(screen.getByText('😢')).toBeInTheDocument();
  });

  it('renders reaction labels', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    expect(screen.getByText('Fire')).toBeInTheDocument();
    expect(screen.getByText('Heart')).toBeInTheDocument();
    expect(screen.getByText('Laugh')).toBeInTheDocument();
    expect(screen.getByText('Wow')).toBeInTheDocument();
    expect(screen.getByText('Sad')).toBeInTheDocument();
  });

  it('calls onReact with correct reaction type when fire is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const fireButton = screen.getByLabelText('React with Fire');
    fireEvent.click(fireButton);
    
    expect(mockOnReact).toHaveBeenCalledWith('fire');
  });

  it('calls onReact with correct reaction type when heart is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const heartButton = screen.getByLabelText('React with Heart');
    fireEvent.click(heartButton);
    
    expect(mockOnReact).toHaveBeenCalledWith('heart');
  });

  it('calls onReact with correct reaction type when laugh is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const laughButton = screen.getByLabelText('React with Laugh');
    fireEvent.click(laughButton);
    
    expect(mockOnReact).toHaveBeenCalledWith('laugh');
  });

  it('calls onReact with correct reaction type when wow is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const wowButton = screen.getByLabelText('React with Wow');
    fireEvent.click(wowButton);
    
    expect(mockOnReact).toHaveBeenCalledWith('wow');
  });

  it('calls onReact with correct reaction type when sad is clicked', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const sadButton = screen.getByLabelText('React with Sad');
    fireEvent.click(sadButton);
    
    expect(mockOnReact).toHaveBeenCalledWith('sad');
  });

  it('applies hover styles to buttons', () => {
    const mockOnReact = vi.fn();
    render(<FanCamReactions contentId={1} onReact={mockOnReact} />);
    
    const fireButton = screen.getByLabelText('React with Fire');
    expect(fireButton).toHaveClass('hover:bg-gray-200');
  });
});
