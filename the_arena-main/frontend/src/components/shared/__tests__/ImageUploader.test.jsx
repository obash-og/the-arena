import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import ImageUploader from '../ImageUploader';

// Mock the API
vi.mock('../../../services/api', () => ({
  default: {
    post: vi.fn(),
  },
}));

// Mock image compression utilities
vi.mock('../../../utils/imageCompression', () => ({
  compressImage: vi.fn((file) => Promise.resolve(file)),
  formatFileSize: vi.fn((bytes) => `${bytes} bytes`),
  getImageDimensions: vi.fn(() => Promise.resolve({ width: 800, height: 600 })),
}));

describe('ImageUploader Component', () => {
  const mockOnUpload = vi.fn();
  const mockOnError = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should render drag and drop zone initially', () => {
    render(<ImageUploader onUpload={mockOnUpload} />);
    expect(screen.getByText(/drag and drop an image/i)).toBeInTheDocument();
  });

  it('should display file size limit in drop zone', () => {
    render(<ImageUploader onUpload={mockOnUpload} maxSize={5} />);
    expect(screen.getByText(/up to 5MB/i)).toBeInTheDocument();
  });

  it('should validate file type', async () => {
    render(<ImageUploader onUpload={mockOnUpload} onError={mockOnError} />);
    
    const input = screen.getByLabelText(/upload image/i);
    const invalidFile = new File(['content'], 'test.txt', { type: 'text/plain' });
    
    fireEvent.change(input, { target: { files: [invalidFile] } });
    
    await waitFor(() => {
      expect(mockOnError).toHaveBeenCalledWith(
        expect.stringContaining('Only JPEG, PNG, and GIF')
      );
    });
  });

  it('should validate file size', async () => {
    render(<ImageUploader onUpload={mockOnUpload} onError={mockOnError} maxSize={1} />);
    
    const input = screen.getByLabelText(/upload image/i);
    // Create a file larger than 1MB
    const largeFile = new File(['x'.repeat(2 * 1024 * 1024)], 'large.jpg', { 
      type: 'image/jpeg' 
    });
    
    fireEvent.change(input, { target: { files: [largeFile] } });
    
    await waitFor(() => {
      expect(mockOnError).toHaveBeenCalledWith(
        expect.stringContaining('must be less than 1MB')
      );
    });
  });

  it('should show preview after valid file selection', async () => {
    render(<ImageUploader onUpload={mockOnUpload} />);
    
    const input = screen.getByLabelText(/upload image/i);
    const validFile = new File(['content'], 'test.jpg', { type: 'image/jpeg' });
    
    // Mock FileReader
    const mockFileReader = {
      readAsDataURL: vi.fn(),
      onloadend: null,
      result: 'data:image/jpeg;base64,mockdata',
    };
    
    global.FileReader = vi.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [validFile] } });
    
    // Trigger the onloadend callback
    if (mockFileReader.onloadend) {
      mockFileReader.onloadend();
    }
    
    await waitFor(() => {
      expect(screen.getByAltText('Preview')).toBeInTheDocument();
    });
  });

  it('should show upload button when file is selected', async () => {
    render(<ImageUploader onUpload={mockOnUpload} />);
    
    const input = screen.getByLabelText(/upload image/i);
    const validFile = new File(['content'], 'test.jpg', { type: 'image/jpeg' });
    
    // Mock FileReader
    const mockFileReader = {
      readAsDataURL: vi.fn(),
      onloadend: null,
      result: 'data:image/jpeg;base64,mockdata',
    };
    
    global.FileReader = vi.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [validFile] } });
    
    // Trigger the onloadend callback
    if (mockFileReader.onloadend) {
      mockFileReader.onloadend();
    }
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /upload image/i })).toBeInTheDocument();
    });
  });

  it('should disable upload button when uploading', async () => {
    const { default: api } = await import('../../../services/api');
    api.post.mockImplementation(() => new Promise(() => {})); // Never resolves
    
    render(<ImageUploader onUpload={mockOnUpload} />);
    
    const input = screen.getByLabelText(/upload image/i);
    const validFile = new File(['content'], 'test.jpg', { type: 'image/jpeg' });
    
    // Mock FileReader
    const mockFileReader = {
      readAsDataURL: vi.fn(),
      onloadend: null,
      result: 'data:image/jpeg;base64,mockdata',
    };
    
    global.FileReader = vi.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [validFile] } });
    
    // Trigger the onloadend callback
    if (mockFileReader.onloadend) {
      mockFileReader.onloadend();
    }
    
    await waitFor(() => {
      const uploadButton = screen.getByRole('button', { name: /upload image/i });
      fireEvent.click(uploadButton);
    });
    
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /uploading/i })).toBeDisabled();
    });
  });

  it('should show compression preview when enabled', async () => {
    render(
      <ImageUploader 
        onUpload={mockOnUpload} 
        showCompressionPreview={true}
      />
    );
    
    const input = screen.getByLabelText(/upload image/i);
    const validFile = new File(['content'], 'test.jpg', { type: 'image/jpeg' });
    
    // Mock FileReader
    const mockFileReader = {
      readAsDataURL: vi.fn(),
      onloadend: null,
      result: 'data:image/jpeg;base64,mockdata',
    };
    
    global.FileReader = vi.fn(() => mockFileReader);
    
    fireEvent.change(input, { target: { files: [validFile] } });
    
    // Trigger the onloadend callback
    if (mockFileReader.onloadend) {
      mockFileReader.onloadend();
    }
    
    await waitFor(() => {
      expect(screen.getByText(/image information/i)).toBeInTheDocument();
    });
  });

  it('should handle drag and drop', () => {
    render(<ImageUploader onUpload={mockOnUpload} />);
    
    const dropZone = screen.getByText(/drag and drop an image/i).closest('div');
    
    fireEvent.dragEnter(dropZone);
    expect(screen.getByText(/drop image here/i)).toBeInTheDocument();
    
    fireEvent.dragLeave(dropZone);
    expect(screen.getByText(/drag and drop an image/i)).toBeInTheDocument();
  });
});
