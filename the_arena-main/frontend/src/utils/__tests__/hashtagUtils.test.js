import { describe, it, expect } from 'vitest';
import {
  extractHashtags,
  highlightHashtags,
  renderTextWithHashtags,
  isValidHashtag,
  formatHashtag,
} from '../hashtagUtils';

describe('hashtagUtils', () => {
  describe('extractHashtags', () => {
    it('extracts single hashtag from text', () => {
      const text = 'This is a #test post';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['test']);
    });

    it('extracts multiple hashtags from text', () => {
      const text = 'Check out #football #EPL #ManUtd';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['football', 'EPL', 'ManUtd']);
    });

    it('removes duplicate hashtags', () => {
      const text = '#football is great #football';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['football']);
    });

    it('handles hashtags with numbers', () => {
      const text = 'Game #2024 is #top10';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['2024', 'top10']);
    });

    it('handles hashtags with underscores', () => {
      const text = 'Check #man_utd and #premier_league';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['man_utd', 'premier_league']);
    });

    it('returns empty array for text without hashtags', () => {
      const text = 'This is a regular post';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual([]);
    });

    it('returns empty array for empty text', () => {
      const hashtags = extractHashtags('');
      expect(hashtags).toEqual([]);
    });

    it('returns empty array for null text', () => {
      const hashtags = extractHashtags(null);
      expect(hashtags).toEqual([]);
    });

    it('handles hashtags at start of text', () => {
      const text = '#football is amazing';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['football']);
    });

    it('handles hashtags at end of text', () => {
      const text = 'Great game #football';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['football']);
    });

    it('handles multiple hashtags in a row', () => {
      const text = '#EPL#LaLiga#SerieA';
      const hashtags = extractHashtags(text);
      expect(hashtags).toEqual(['EPL', 'LaLiga', 'SerieA']);
    });
  });

  describe('highlightHashtags', () => {
    it('wraps hashtags in span elements', () => {
      const text = 'This is a #test post';
      const highlighted = highlightHashtags(text);
      expect(highlighted).toContain('<span');
      expect(highlighted).toContain('#test');
      expect(highlighted).toContain('</span>');
    });

    it('highlights multiple hashtags', () => {
      const text = '#football #EPL #ManUtd';
      const highlighted = highlightHashtags(text);
      expect(highlighted).toContain('#football');
      expect(highlighted).toContain('#EPL');
      expect(highlighted).toContain('#ManUtd');
    });

    it('returns empty string for empty text', () => {
      const highlighted = highlightHashtags('');
      expect(highlighted).toBe('');
    });

    it('preserves non-hashtag text', () => {
      const text = 'This is a #test post';
      const highlighted = highlightHashtags(text);
      expect(highlighted).toContain('This is a');
      expect(highlighted).toContain('post');
    });
  });

  describe('renderTextWithHashtags', () => {
    it('splits text into parts with hashtags', () => {
      const text = 'This is a #test post';
      const parts = renderTextWithHashtags(text);
      
      expect(parts).toHaveLength(3);
      expect(parts[0]).toEqual({ type: 'text', content: 'This is a ' });
      expect(parts[1]).toEqual({ type: 'hashtag', content: '#test', tag: 'test' });
      expect(parts[2]).toEqual({ type: 'text', content: ' post' });
    });

    it('handles text with multiple hashtags', () => {
      const text = '#football is #great';
      const parts = renderTextWithHashtags(text);
      
      expect(parts).toHaveLength(3);
      expect(parts[0]).toEqual({ type: 'hashtag', content: '#football', tag: 'football' });
      expect(parts[1]).toEqual({ type: 'text', content: ' is ' });
      expect(parts[2]).toEqual({ type: 'hashtag', content: '#great', tag: 'great' });
    });

    it('returns empty array for empty text', () => {
      const parts = renderTextWithHashtags('');
      expect(parts).toEqual([]);
    });

    it('handles text without hashtags', () => {
      const text = 'This is a regular post';
      const parts = renderTextWithHashtags(text);
      
      expect(parts).toHaveLength(1);
      expect(parts[0]).toEqual({ type: 'text', content: 'This is a regular post' });
    });
  });

  describe('isValidHashtag', () => {
    it('validates hashtag with alphanumeric characters', () => {
      expect(isValidHashtag('football')).toBe(true);
      expect(isValidHashtag('#football')).toBe(true);
      expect(isValidHashtag('EPL2024')).toBe(true);
    });

    it('validates hashtag with underscores', () => {
      expect(isValidHashtag('man_utd')).toBe(true);
      expect(isValidHashtag('#premier_league')).toBe(true);
    });

    it('rejects hashtag with special characters', () => {
      expect(isValidHashtag('foot-ball')).toBe(false);
      expect(isValidHashtag('foot@ball')).toBe(false);
      expect(isValidHashtag('foot ball')).toBe(false);
    });

    it('rejects empty hashtag', () => {
      expect(isValidHashtag('')).toBe(false);
      expect(isValidHashtag('#')).toBe(false);
    });

    it('rejects hashtag longer than 50 characters', () => {
      const longTag = 'a'.repeat(51);
      expect(isValidHashtag(longTag)).toBe(false);
    });

    it('accepts hashtag with exactly 50 characters', () => {
      const tag = 'a'.repeat(50);
      expect(isValidHashtag(tag)).toBe(true);
    });
  });

  describe('formatHashtag', () => {
    it('adds # symbol if not present', () => {
      expect(formatHashtag('football')).toBe('#football');
    });

    it('preserves # symbol if already present', () => {
      expect(formatHashtag('#football')).toBe('#football');
    });

    it('handles empty string', () => {
      expect(formatHashtag('')).toBe('#');
    });
  });
});
