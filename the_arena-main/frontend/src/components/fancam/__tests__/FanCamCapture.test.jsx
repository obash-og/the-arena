import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FanCamCapture from '../FanCamCapture';
import useFanCam from '../../../hooks/useFanCam';

// Mock the useFanCam hook
vi.mock('../../../hooks/useFanCam');

// Mock navigator.mediaDevices
global.navigator.mediaDevices = {
  getUserMedia: vi.fn(),
};

// Mock URL.createObjectURL
global.URL.createObjectURL = vi.fn(() => 'mock-url');

describe('FanCamCapture', () => {
  const mockUploadContent = vi.fn();
  const mockOnUploadSuccess = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    useFanCam.mockReturnValue({
      uploadContent: mockUploadContent,
      loading: false,
      error: null,
    });
  });

  it('renders the capture button', () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    const button = screen.getByText(/Share Fan-Cam/i);
    expect(button).toBeInTheDocument();
  });

  it('opens modal when button is clicked', () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    const button = screen.getByText(/Share Fan-Cam/i);
    fireEvent.click(button);
    
    expect(screen.getByText(/Share Your Fan-Cam/i)).toBeInTheDocument();
  });

  it('switches between photo and video modes', () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const photoButton = screen.getByText('📷 Photo');
    const videoButton = screen.getByText('🎥 Video');
    
    expect(photoButton).toHaveClass('bg-blue-600');
    
    fireEvent.click(videoButton);
    expect(videoButton).toHaveClass('bg-blue-600');
  });

  it('validates photo file size', async () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    // Create a large file (> 5MB)
    const largeFile = new File(['x'.repeat(6 * 1024 * 1024)], 'large.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [largeFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByText(/Photo size must be less than 5MB/i)).toBeInTheDocument();
    });
  });

  it('validates video file size', async () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    fireEvent.click(screen.getByText('🎥 Video'));
    
    // Create a large file (> 20MB)
    const largeFile = new File(['x'.repeat(21 * 1024 * 1024)], 'large.mp4', {
      type: 'video/mp4',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [largeFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByText(/Video size must be less than 20MB/i)).toBeInTheDocument();
    });
  });

  it('validates file type for photos', async () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const invalidFile = new File(['content'], 'file.txt', {
      type: 'text/plain',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [invalidFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByText(/Please select an image file/i)).toBeInTheDocument();
    });
  });

  it('shows caption input after file selection', async () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const validFile = new File(['content'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [validFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Add a caption/i)).toBeInTheDocument();
    });
  });

  it('uploads content with caption', async () => {
    mockUploadContent.mockResolvedValue({ id: 1 });
    
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const validFile = new File(['content'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [validFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Add a caption/i)).toBeInTheDocument();
    });
    
    const captionInput = screen.getByPlaceholderText(/Add a caption/i);
    fireEvent.change(captionInput, { target: { value: 'Great goal!' } });
    
    const uploadButton = screen.getByText('Upload');
    fireEvent.click(uploadButton);
    
    await waitFor(() => {
      expect(mockUploadContent).toHaveBeenCalledWith(
        1,
        validFile,
        'Great goal!',
        'photo'
      );
      expect(mockOnUploadSuccess).toHaveBeenCalled();
    });
  });

  it('enforces caption character limit', async () => {
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const validFile = new File(['content'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [validFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      const captionInput = screen.getByPlaceholderText(/Add a caption/i);
      expect(captionInput).toHaveAttribute('maxLength', '500');
    });
  });

  it('clears form after successful upload', async () => {
    mockUploadContent.mockResolvedValue({ id: 1 });
    
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const validFile = new File(['content'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [validFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Add a caption/i)).toBeInTheDocument();
    });
    
    const uploadButton = screen.getByText('Upload');
    fireEvent.click(uploadButton);
    
    await waitFor(() => {
      expect(screen.queryByText(/Share Your Fan-Cam/i)).not.toBeInTheDocument();
    });
  });

  it('displays error message on upload failure', async () => {
    mockUploadContent.mockRejectedValue(new Error('Upload failed'));
    
    render(<FanCamCapture gameId={1} onUploadSuccess={mockOnUploadSuccess} />);
    
    fireEvent.click(screen.getByText(/Share Fan-Cam/i));
    
    const validFile = new File(['content'], 'photo.jpg', {
      type: 'image/jpeg',
    });
    
    const input = document.querySelector('input[type="file"]');
    
    Object.defineProperty(input, 'files', {
      value: [validFile],
      writable: false,
    });
    
    fireEvent.change(input);
    
    await waitFor(() => {
      expect(screen.getByPlaceholderText(/Add a caption/i)).toBeInTheDocument();
    });
    
    const uploadButton = screen.getByText('Upload');
    fireEvent.click(uploadButton);
    
    await waitFor(() => {
      expect(screen.getByText(/Upload failed/i)).toBeInTheDocument();
    });
  });
});
