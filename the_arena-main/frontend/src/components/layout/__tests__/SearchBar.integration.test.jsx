import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import SearchBar from '../SearchBar';
import * as apiHelpers from '../../../services/apiHelpers';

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

describe('SearchBar API Integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('calls getSearchSuggestions with correct parameters', async () => {
    const spy = vi.spyOn(apiHelpers, 'getSearchSuggestions').mockResolvedValue({
      posts: [],
      users: [],
      communities: [],
      hashtags: []
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test query' } });
    
    // Wait for debounce (300ms) and API call
    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith('test query', 5);
    }, { timeout: 500 });
  });

  it('handles API errors gracefully', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    vi.spyOn(apiHelpers, 'getSearchSuggestions').mockRejectedValue({
      status: 500,
      message: 'Server error'
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for error handling
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalled();
    }, { timeout: 500 });
    
    // Component should still be functional
    expect(input).toBeInTheDocument();
    
    consoleErrorSpy.mockRestore();
  });

  it('tracks analytics when suggestion is clicked', async () => {
    const trackSpy = vi.spyOn(apiHelpers, 'trackSearchAnalytics').mockResolvedValue(undefined);
    
    vi.spyOn(apiHelpers, 'getSearchSuggestions').mockResolvedValue({
      posts: [
        { id: 1, title: 'Test Post', author: 'user1', preview: 'Preview' }
      ],
      users: [],
      communities: [],
      hashtags: []
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for suggestions
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).toBeInTheDocument();
    }, { timeout: 500 });
    
    // Click on suggestion
    const suggestion = screen.getByText('Test Post');
    fireEvent.click(suggestion);
    
    // Verify analytics was tracked
    expect(trackSpy).toHaveBeenCalledWith('test', 'post', 1);
  });

  it('tracks analytics when full search is submitted', async () => {
    const trackSpy = vi.spyOn(apiHelpers, 'trackSearchAnalytics').mockResolvedValue(undefined);

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test query' } });
    fireEvent.submit(input.closest('form'));
    
    // Verify analytics was tracked
    expect(trackSpy).toHaveBeenCalledWith('test query', 'full_search', null);
  });

  it('handles 401 authentication error gracefully', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    vi.spyOn(apiHelpers, 'getSearchSuggestions').mockRejectedValue({
      status: 401,
      message: 'Unauthorized'
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for error to be logged
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalled();
    }, { timeout: 500 });
    
    // Component should still be functional
    expect(input).toBeInTheDocument();
    expect(input.value).toBe('test');
    
    consoleErrorSpy.mockRestore();
  });

  it('handles 429 rate limit error gracefully', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    
    vi.spyOn(apiHelpers, 'getSearchSuggestions').mockRejectedValue({
      status: 429,
      message: 'Too many requests'
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'test' } });
    
    // Wait for error to be logged
    await waitFor(() => {
      expect(consoleErrorSpy).toHaveBeenCalled();
    }, { timeout: 500 });
    
    // Component should still be functional
    expect(input).toBeInTheDocument();
    expect(input.value).toBe('test');
    
    consoleErrorSpy.mockRestore();
  });

  it('displays categorized suggestions from API response', async () => {
    vi.spyOn(apiHelpers, 'getSearchSuggestions').mockResolvedValue({
      posts: [
        { id: 1, title: 'Football Match', author: 'user1', preview: 'Great game' }
      ],
      users: [
        { id: 2, username: 'footballer', avatar: null, badge: 'Gold' }
      ],
      communities: [
        { id: 3, name: 'Football Fans', slug: 'football-fans', member_count: 500 }
      ],
      hashtags: [
        { tag: 'FOOTBALL', post_count: 100 }
      ]
    });

    renderSearchBar();
    const input = screen.getByPlaceholderText(/search posts, users, communities/i);
    
    fireEvent.change(input, { target: { value: 'football' } });
    
    // Wait for all categories to appear
    await waitFor(() => {
      expect(screen.getByText('Football Match')).toBeInTheDocument();
      expect(screen.getByText('footballer')).toBeInTheDocument();
      expect(screen.getByText('Football Fans')).toBeInTheDocument();
      expect(screen.getByText('#FOOTBALL')).toBeInTheDocument();
    }, { timeout: 500 });
  });
});
