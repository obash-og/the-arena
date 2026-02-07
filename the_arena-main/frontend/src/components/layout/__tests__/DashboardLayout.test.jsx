import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BrowserRouter } from 'react-router-dom';
import DashboardLayout from '../DashboardLayout';
import { AuthProvider } from '../../../contexts/AuthContext';
import { ThemeProvider } from '../../../contexts/ThemeContext';

// Mock the Header and MobileNav components
vi.mock('../Header', () => ({
  default: ({ onMobileMenuToggle }) => (
    <div data-testid="header">
      <button onClick={onMobileMenuToggle}>Toggle Menu</button>
    </div>
  ),
}));

vi.mock('../MobileNav', () => ({
  default: ({ isOpen, onClose }) => (
    isOpen ? <div data-testid="mobile-nav">Mobile Nav</div> : null
  ),
}));

const renderWithProviders = (component) => {
  return render(
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          {component}
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
};

describe('DashboardLayout', () => {
  it('should render main content', () => {
    renderWithProviders(
      <DashboardLayout>
        <div>Main Content</div>
      </DashboardLayout>
    );

    expect(screen.getByText('Main Content')).toBeInTheDocument();
  });

  it('should render left sidebar when provided', () => {
    renderWithProviders(
      <DashboardLayout leftSidebar={<div>Left Sidebar</div>}>
        <div>Main Content</div>
      </DashboardLayout>
    );

    expect(screen.getByText('Left Sidebar')).toBeInTheDocument();
  });

  it('should render right sidebar when provided', () => {
    renderWithProviders(
      <DashboardLayout rightSidebar={<div>Right Sidebar</div>}>
        <div>Main Content</div>
      </DashboardLayout>
    );

    expect(screen.getByText('Right Sidebar')).toBeInTheDocument();
  });

  it('should render both sidebars when provided', () => {
    renderWithProviders(
      <DashboardLayout 
        leftSidebar={<div>Left Sidebar</div>}
        rightSidebar={<div>Right Sidebar</div>}
      >
        <div>Main Content</div>
      </DashboardLayout>
    );

    expect(screen.getByText('Left Sidebar')).toBeInTheDocument();
    expect(screen.getByText('Right Sidebar')).toBeInTheDocument();
    expect(screen.getByText('Main Content')).toBeInTheDocument();
  });

  it('should have proper responsive classes', () => {
    const { container } = renderWithProviders(
      <DashboardLayout 
        leftSidebar={<div>Left Sidebar</div>}
        rightSidebar={<div>Right Sidebar</div>}
      >
        <div>Main Content</div>
      </DashboardLayout>
    );

    // Check for responsive grid classes
    const gridContainer = container.querySelector('.grid');
    expect(gridContainer).toHaveClass('grid-cols-1');
    expect(gridContainer).toHaveClass('md:grid-cols-12');
  });

  it('should hide sidebars on mobile with proper classes', () => {
    const { container } = renderWithProviders(
      <DashboardLayout 
        leftSidebar={<div>Left Sidebar</div>}
        rightSidebar={<div>Right Sidebar</div>}
      >
        <div>Main Content</div>
      </DashboardLayout>
    );

    const sidebars = container.querySelectorAll('aside');
    sidebars.forEach(sidebar => {
      expect(sidebar).toHaveClass('hidden');
      expect(sidebar).toHaveClass('md:block');
    });
  });
});
