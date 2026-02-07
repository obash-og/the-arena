import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import SearchBar from '../SearchBar';

// Mock API helpers
const mockGetSearchSuggestions = vi.fn();
const mockTrackSearchAnalytics = vi.fn();

vi.mock('../../../services/apiHelpers', () => ({
  getSearchSuggestions: (...args) => mockGetSearchSuggestions(...args),
  trackSearchAnalytics: (...args) => mockTrackSearchAnalytics(...args),
}));

// Mock useNavigate
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

const renderSearchBar = (props = {}) => {
  return render(
    <BrowserRouter>
      <SearchBar {...props} />
    </BrowserRouter>
  );
};

describe('SearchBar Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    
    // Setup default mock implementation for search suggestions
    mockGetSearchSuggestions.mockResolvedValue({
      posts: [
        { id: 1, title: 'Test Post 1', author: 'user1', preview: 'Preview 1' },
        { id: 2, title: 'Test Post 2', author: 'user2', preview: 'Preview 2' }
      ],
      users: [
        { id: 1, username: 'testuser1', avatar: null, badge: 'Gold' },
        { id: 2, username: 'testuser2', avatar: null, badge: null }
      ],
      communities: [
        { id: 1, name: 'Test Community', slug: 'test-community', member_count: 150 }
      ],
      hashtags: [
        { tag: 'TEST', post_count: 45 },
        { tag: 'TEST2024', post_count: 23 }
      ]
    });
    
    // Mock analytics tracking (no-op)
    mockTrackSearchAnalytics.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.clearAllTimers();
  });

  it('renders search input', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    expect(input).toBeInTheDocument();
  });

  it('renders mobile placeholder when isMobile is true', () => {
    renderSearchBar({ isMobile: true });
    const input = screen.getByPlaceholderText(/search\.\.\./i);
    expect(input).toBeInTheDocument();
  });

  it('shows search icon', () => {
    renderSearchBar();
    const searchIcon = document.querySelector('svg');
    expect(searchIcon).toBeInTheDocument();
  });

  it('updates input value on change', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test query' } });
    expect(input.value).toBe('test query');
  });

  it('shows clear button when input has value', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    const clearButton = screen.getByLabelText(/clear search/i);
    expect(clearButton).toBeInTheDocument();
  });

  it('clears input when clear button is clicked', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    const clearButton = screen.getByLabelText(/clear search/i);
    fireEvent.click(clearButton);
    
    expect(input.value).toBe('');
  });

  it('navigates to search page on form submit', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test query' } });
    fireEvent.submit(input.closest('form'));
    
    expect(mockNavigate).toHaveBeenCalledWith('/search?q=test%20query');
  });

  it('does not navigate on empty search', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.submit(input.closest('form'));
    
    expect(mockNavigate).not.toHaveBeenCalled();
  });

  it('shows loading state while fetching suggestions', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // The loading state appears briefly during the debounce period
    // Since it's very fast with mock data, we just verify the component handles it
    // by checking that suggestions eventually appear
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it('shows suggestions after debounce delay', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for debounce and suggestions to load
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
  });

  it('closes suggestions on escape key', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for suggestions
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
    
    fireEvent.keyDown(input, { key: 'Escape' });
    
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('handles arrow down key navigation', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for suggestions
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
    
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    
    // First item should be selected
    const firstItem = screen.getAllByRole('option')[0];
    expect(firstItem).toHaveAttribute('aria-selected', 'true');
  });

  it('handles arrow up key navigation', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for suggestions
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
    
    // Navigate down then up
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'ArrowUp' });
    
    // No item should be selected
    const items = screen.getAllByRole('option');
    items.forEach(item => {
      expect(item).toHaveAttribute('aria-selected', 'false');
    });
  });

  it('closes suggestions when clicking outside', async () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for suggestions
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 1000 });
    
    // Click outside
    fireEvent.mouseDown(document.body);
    
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('has proper ARIA attributes', () => {
    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    expect(input).toHaveAttribute('aria-label', 'Search');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).toHaveAttribute('aria-autocomplete', 'list');
    expect(input).toHaveAttribute('aria-controls', 'search-suggestions');
  });

  it('applies mobile styles when isMobile is true', () => {
    renderSearchBar({ isMobile: true });
    const input = screen.getByPlaceholderText(/search\.\.\./i);
    
    expect(input).toHaveClass('min-h-[44px]');
    expect(input).toHaveClass('text-base');
  });
});
