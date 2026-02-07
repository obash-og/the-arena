import { describe, it, expect, vi } from 'vitest';
import { needsCompression, formatFileSize } from '../imageCompression';

describe('imageCompression utility', () => {
  describe('needsCompression', () => {
    it('should return true for files larger than default threshold (1MB)', () => {
      const largeFile = { size: 2 * 1024 * 1024 }; // 2MB
      expect(needsCompression(largeFile)).toBe(true);
    });

    it('should return false for files smaller than default threshold (1MB)', () => {
      const smallFile = { size: 500 * 1024 }; // 500KB
      expect(needsCompression(smallFile)).toBe(false);
    });

    it('should respect custom threshold', () => {
      const file = { size: 800 * 1024 }; // 800KB
      expect(needsCompression(file, 500 * 1024)).toBe(true);
      expect(needsCompression(file, 1024 * 1024)).toBe(false);
    });
  });

  describe('formatFileSize', () => {
    it('should format bytes correctly', () => {
      expect(formatFileSize(0)).toBe('0 Bytes');
      expect(formatFileSize(500)).toBe('500 Bytes');
    });

    it('should format kilobytes correctly', () => {
      expect(formatFileSize(1024)).toBe('1 KB');
      expect(formatFileSize(1536)).toBe('1.5 KB');
    });

    it('should format megabytes correctly', () => {
      expect(formatFileSize(1024 * 1024)).toBe('1 MB');
      expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
    });

    it('should format gigabytes correctly', () => {
      expect(formatFileSize(1024 * 1024 * 1024)).toBe('1 GB');
    });
  });
});
