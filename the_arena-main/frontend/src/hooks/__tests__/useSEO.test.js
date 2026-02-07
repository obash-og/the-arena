import { renderHook } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import useSEO from '../useSEO';

describe('useSEO', () => {
  beforeEach(() => {
    // Clear head before each test
    document.head.innerHTML = '';
  });

  afterEach(() => {
    // Clean up after each test
    document.head.innerHTML = '';
  });

  it('should set page title', () => {
    renderHook(() => useSEO({ title: 'Test Page' }));
    expect(document.title).toBe('⚽ Test Page');
  });

  it('should set default title when no title provided', () => {
    renderHook(() => useSEO({}));
    expect(document.title).toBe('⚽ The Arena Hive');
  });

  it('should set meta description', () => {
    const description = 'This is a test description';
    renderHook(() => useSEO({ description }));
    
    const metaTag = document.querySelector('meta[name="description"]');
    expect(metaTag).toBeTruthy();
    expect(metaTag.getAttribute('content')).toBe(description);
  });

  it('should set Open Graph tags', () => {
    const seoData = {
      title: 'Test Page',
      description: 'Test description',
      image: 'https://example.com/image.jpg',
      url: 'https://example.com/test',
      type: 'article'
    };

    renderHook(() => useSEO(seoData));

    expect(document.querySelector('meta[property="og:title"]').getAttribute('content')).toBe('Test Page');
    expect(document.querySelector('meta[property="og:description"]').getAttribute('content')).toBe('Test description');
    expect(document.querySelector('meta[property="og:image"]').getAttribute('content')).toBe('https://example.com/image.jpg');
    expect(document.querySelector('meta[property="og:url"]').getAttribute('content')).toBe('https://example.com/test');
    expect(document.querySelector('meta[property="og:type"]').getAttribute('content')).toBe('article');
  });

  it('should set Twitter Card tags', () => {
    const seoData = {
      title: 'Test Page',
      description: 'Test description',
      image: 'https://example.com/image.jpg',
      twitterCard: 'summary'
    };

    renderHook(() => useSEO(seoData));

    expect(document.querySelector('meta[name="twitter:card"]').getAttribute('content')).toBe('summary');
    expect(document.querySelector('meta[name="twitter:title"]').getAttribute('content')).toBe('Test Page');
    expect(document.querySelector('meta[name="twitter:description"]').getAttribute('content')).toBe('Test description');
    expect(document.querySelector('meta[name="twitter:image"]').getAttribute('content')).toBe('https://example.com/image.jpg');
  });

  it('should set canonical URL', () => {
    const url = 'https://example.com/test';
    renderHook(() => useSEO({ url }));
    
    const canonicalLink = document.querySelector('link[rel="canonical"]');
    expect(canonicalLink).toBeTruthy();
    expect(canonicalLink.getAttribute('href')).toBe(url);
  });

  it('should set structured data', () => {
    const structuredData = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: 'Test Article'
    };

    renderHook(() => useSEO({ structuredData }));

    const scriptTag = document.querySelector('script[type="application/ld+json"]');
    expect(scriptTag).toBeTruthy();
    expect(JSON.parse(scriptTag.textContent)).toEqual(structuredData);
  });

  it('should update meta tags when props change', () => {
    const { rerender } = renderHook(
      ({ title }) => useSEO({ title }),
      { initialProps: { title: 'Initial Title' } }
    );

    expect(document.title).toBe('⚽ Initial Title');

    rerender({ title: 'Updated Title' });
    expect(document.title).toBe('⚽ Updated Title');
  });

  it('should restore default title on unmount', () => {
    const { unmount } = renderHook(() => useSEO({ title: 'Test Page' }));
    expect(document.title).toBe('⚽ Test Page');
    
    unmount();
    expect(document.title).toBe('⚽ The Arena Hive');
  });
});
