import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ResponsiveImage from '../ResponsiveImage';

// Mock IntersectionObserver
class MockIntersectionObserver {
  constructor(callback) {
    this.callback = callback;
  }

  observe(element) {
    // Immediately trigger intersection for testing
    this.callback([{ isIntersecting: true, target: element }]);
  }

  unobserve() {}
  disconnect() {}
}

global.IntersectionObserver = MockIntersectionObserver;

describe('ResponsiveImage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render image with lazy loading', async () => {
    render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        lazy={true}
      />
    );

    await waitFor(() => {
      const img = screen.getByAltText('Test image');
      expect(img).toBeInTheDocument();
      expect(img).toHaveAttribute('loading', 'lazy');
    });
  });

  it('should render image without lazy loading when disabled', () => {
    render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        lazy={false}
      />
    );

    const img = screen.getByAltText('Test image');
    expect(img).toBeInTheDocument();
    expect(img).toHaveAttribute('loading', 'eager');
  });

  it('should show loading placeholder initially', () => {
    const { container } = render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
      />
    );

    const placeholder = container.querySelector('.animate-pulse');
    expect(placeholder).toBeInTheDocument();
  });

  it('should apply custom className', () => {
    const { container } = render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        className="custom-class"
      />
    );

    const wrapper = container.firstChild;
    expect(wrapper).toHaveClass('custom-class');
  });

  it('should use custom object-fit value', async () => {
    render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        objectFit="contain"
        lazy={false}
      />
    );

    const img = screen.getByAltText('Test image');
    expect(img).toHaveStyle({ objectFit: 'contain' });
  });

  it('should call onLoad callback when image loads', async () => {
    const onLoad = vi.fn();
    
    render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        onLoad={onLoad}
        lazy={false}
      />
    );

    const img = screen.getByAltText('Test image');
    
    // Simulate image load
    img.dispatchEvent(new Event('load'));

    expect(onLoad).toHaveBeenCalled();
  });

  it('should show error state when image fails to load', async () => {
    const onError = vi.fn();
    
    render(
      <ResponsiveImage
        src="https://example.com/invalid-image.jpg"
        alt="Test image"
        onError={onError}
        lazy={false}
      />
    );

    const img = screen.getByAltText('Test image');
    
    // Simulate image error
    img.dispatchEvent(new Event('error'));

    await waitFor(() => {
      expect(onError).toHaveBeenCalled();
      expect(screen.getByText('Failed to load image')).toBeInTheDocument();
    });
  });

  it('should have responsive sizes attribute', async () => {
    render(
      <ResponsiveImage
        src="https://example.com/image.jpg"
        alt="Test image"
        sizes="(max-width: 768px) 100vw, 50vw"
        lazy={false}
      />
    );

    const img = screen.getByAltText('Test image');
    expect(img).toHaveAttribute('sizes', '(max-width: 768px) 100vw, 50vw');
  });
});
