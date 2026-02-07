import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import RightSidebar from '../RightSidebar';
import { ThemeProvider } from '../../../contexts/ThemeContext';

// Mock API
vi.mock('../../../services/api', () => ({
  api: {
    get: vi.fn((url) => {
      if (url === '/hashtags/trending/') {
        return Promise.resolve({ data: {} });
      }
      if (url === '/users/suggested/') {
        return Promise.resolve({ data: [] });
      }
      if (url === '/announcements/') {
        return Promise.resolve({
          data: [
            {
              id: 1,
              title: 'Welcome!',
              message: 'Test announcement',
              created_at: new Date().toISOString(),
            },
          ],
        });
      }
      return Promise.resolve({ data: { results: [] } });
    }),
  },
}));

const Wrapper = ({ children }) => (
  <BrowserRouter>
    <ThemeProvider>
      {children}
    </ThemeProvider>
  </BrowserRouter>
);

describe('RightSidebar', () => {
  it('renders all sections', async () => {
    render(
      <Wrapper>
        <RightSidebar />
      </Wrapper>
    );

    expect(screen.getByText('Trending Hashtags')).toBeInTheDocument();
    expect(screen.getByText('Suggested Users')).toBeInTheDocument();
    expect(screen.getByText('Hot Discussions Now')).toBeInTheDocument();
    expect(screen.getByText('Platform Announcements')).toBeInTheDocument();
  });

  it('renders trending hashtags component', () => {
    render(
      <Wrapper>
        <RightSidebar />
      </Wrapper>
    );

    expect(screen.getByText('Trending Hashtags')).toBeInTheDocument();
  });

  it('renders suggested users component', () => {
    render(
      <Wrapper>
        <RightSidebar />
      </Wrapper>
    );

    expect(screen.getByText('Suggested Users')).toBeInTheDocument();
  });

  it('renders hot discussions component', () => {
    render(
      <Wrapper>
        <RightSidebar />
      </Wrapper>
    );

    expect(screen.getByText('Hot Discussions Now')).toBeInTheDocument();
  });

  it('renders platform announcements component', () => {
    render(
      <Wrapper>
        <RightSidebar />
      </Wrapper>
    );

    expect(screen.getByText('Platform Announcements')).toBeInTheDocument();
  });
});
