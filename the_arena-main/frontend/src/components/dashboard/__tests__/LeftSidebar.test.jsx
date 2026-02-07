import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import LeftSidebar from '../LeftSidebar';
import { ThemeProvider } from '../../../contexts/ThemeContext';
import { FeedProvider } from '../../../contexts/FeedContext';
import { AuthProvider } from '../../../contexts/AuthContext';

// Mock API
vi.mock('../../../services/api', () => ({
  default: {
    get: vi.fn(() => Promise.resolve({ data: { results: [] } })),
    post: vi.fn(() => Promise.resolve({ data: {} })),
  },
  api: {
    get: vi.fn(() => Promise.resolve({ data: { results: [] } })),
  },
}));

const Wrapper = ({ children }) => (
  <BrowserRouter>
    <ThemeProvider>
      <AuthProvider>
        <FeedProvider>
          {children}
        </FeedProvider>
      </AuthProvider>
    </ThemeProvider>
  </BrowserRouter>
);

describe('LeftSidebar', () => {
  const mockProps = {
    onCreatePost: vi.fn(),
    isNetworkFilterActive: false,
    onNetworkFilterToggle: vi.fn(),
    selectedLeagues: [],
    onLeagueToggle: vi.fn(),
  };

  it('renders create post button', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    expect(screen.getByText('Create Post')).toBeInTheDocument();
  });

  it('opens modal when create button is clicked', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    const createButton = screen.getByText('Create Post');
    fireEvent.click(createButton);
    
    // Modal should open (check for modal title)
    expect(screen.getByText('Create Post', { selector: 'h2' })).toBeInTheDocument();
  });

  it('renders network filter', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    expect(screen.getByText('My Network')).toBeInTheDocument();
  });

  it('calls onNetworkFilterToggle when network filter is clicked', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    fireEvent.click(screen.getByText('My Network'));
    expect(mockProps.onNetworkFilterToggle).toHaveBeenCalled();
  });

  it('renders league filters', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    expect(screen.getByText('Leagues')).toBeInTheDocument();
  });

  it('renders my communities section', () => {
    render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    expect(screen.getByText('My Communities')).toBeInTheDocument();
  });

  it('highlights network filter when active', () => {
    const { rerender } = render(
      <Wrapper>
        <LeftSidebar {...mockProps} />
      </Wrapper>
    );

    const networkButton = screen.getByText('My Network').closest('button');
    expect(networkButton).not.toHaveClass('bg-blue-50');

    rerender(
      <Wrapper>
        <LeftSidebar {...mockProps} isNetworkFilterActive={true} />
      </Wrapper>
    );

    expect(networkButton).toHaveClass('bg-blue-50');
  });
});
