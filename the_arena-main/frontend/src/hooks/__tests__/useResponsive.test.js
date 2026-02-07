import { renderHook, act } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import useResponsive from '../useResponsive';

describe('useResponsive', () => {
  let originalInnerWidth;
  let originalInnerHeight;

  beforeEach(() => {
    originalInnerWidth = window.innerWidth;
    originalInnerHeight = window.innerHeight;
  });

  afterEach(() => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: originalInnerHeight,
    });
  });

  const setWindowSize = (width, height = 800) => {
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: width,
    });
    Object.defineProperty(window, 'innerHeight', {
      writable: true,
      configurable: true,
      value: height,
    });
  };

  it('should detect mobile viewport (< 768px)', () => {
    setWindowSize(375, 667); // iPhone size
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(true);
    expect(result.current.isTablet).toBe(false);
    expect(result.current.isDesktop).toBe(false);
    expect(result.current.width).toBe(375);
  });

  it('should detect tablet viewport (768px - 1024px)', () => {
    setWindowSize(768, 1024); // iPad size
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(false);
    expect(result.current.isTablet).toBe(true);
    expect(result.current.isDesktop).toBe(false);
    expect(result.current.width).toBe(768);
  });

  it('should detect desktop viewport (> 1024px)', () => {
    setWindowSize(1920, 1080); // Desktop size
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(false);
    expect(result.current.isTablet).toBe(false);
    expect(result.current.isDesktop).toBe(true);
    expect(result.current.width).toBe(1920);
  });

  it('should update on window resize', () => {
    setWindowSize(375, 667); // Start mobile
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(true);

    // Resize to desktop
    act(() => {
      setWindowSize(1920, 1080);
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(false);
    expect(result.current.isDesktop).toBe(true);
  });

  it('should handle tablet upper boundary correctly', () => {
    setWindowSize(1023, 800); // Just below desktop
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isTablet).toBe(true);
    expect(result.current.isDesktop).toBe(false);
  });

  it('should handle tablet lower boundary correctly', () => {
    setWindowSize(768, 800); // Exactly at tablet start
    
    const { result } = renderHook(() => useResponsive());

    act(() => {
      window.dispatchEvent(new Event('resize'));
    });

    expect(result.current.isMobile).toBe(false);
    expect(result.current.isTablet).toBe(true);
  });
});
