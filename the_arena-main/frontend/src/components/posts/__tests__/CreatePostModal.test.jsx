import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CreatePostModal from '../CreatePostModal';
import { FeedProvider } from '../../../contexts/FeedContext';
import { AuthProvider } from '../../../contexts/AuthContext';

// Mock the hooks
vi.mock('../../../hooks/usePostCreation', () => ({
  default: () => ({
    createPost: vi.fn().mockResolvedValue({ success: true, data: { id: 1 } }),
    loading: false,
    error: null,
  }),
}));

// Mock API
vi.mock('../../../services/api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const mockOnClose = vi.fn();
const mockOnPostCreated = vi.fn();

const renderWithProviders = (component) => {
  return render(
    <AuthProvider>
      <FeedProvider>
        {component}
      </FeedProvider>
    </AuthProvider>
  );
};

describe('CreatePostModal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders modal when isOpen is true', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    expect(screen.getByText('Create Post')).toBeInTheDocument();
  });

  it('does not render modal when isOpen is false', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={false}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    expect(screen.queryByText('Create Post')).not.toBeInTheDocument();
  });

  it('displays all three tabs (Text, Image, Video)', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    expect(screen.getByText(/Text/)).toBeInTheDocument();
    expect(screen.getByText(/Image/)).toBeInTheDocument();
    expect(screen.getByText(/Video/)).toBeInTheDocument();
  });

  it('switches between tabs when clicked', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    // Click on Image tab
    const imageTab = screen.getByText(/Image/);
    fireEvent.click(imageTab);

    // Check if image upload area is displayed
    expect(screen.getByText(/Upload Image/)).toBeInTheDocument();

    // Click on Video tab
    const videoTab = screen.getByText(/Video/);
    fireEvent.click(videoTab);

    // Check if video URL input is displayed
    expect(screen.getByText(/Video URL/)).toBeInTheDocument();
  });

  it('displays character counter for text post', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    expect(screen.getByText(/0 \/ 5000/)).toBeInTheDocument();
  });

  it('updates character count when typing in text area', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const textarea = screen.getByPlaceholderText(/Share your thoughts/);
    fireEvent.change(textarea, { target: { value: 'Hello World' } });

    expect(screen.getByText(/11 \/ 5000/)).toBeInTheDocument();
  });

  it('disables submit button when text content is empty', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const submitButton = screen.getByRole('button', { name: /Post/i });
    expect(submitButton).toBeDisabled();
  });

  it('enables submit button when text content is provided', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const textarea = screen.getByPlaceholderText(/Share your thoughts/);
    fireEvent.change(textarea, { target: { value: 'Test post content' } });

    const submitButton = screen.getByRole('button', { name: /Post/i });
    expect(submitButton).not.toBeDisabled();
  });

  it('displays league tag selector', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    expect(screen.getByText(/Tag Leagues/)).toBeInTheDocument();
    expect(screen.getByText('EPL')).toBeInTheDocument();
    expect(screen.getByText('LAL')).toBeInTheDocument();
    expect(screen.getByText('SA')).toBeInTheDocument();
    expect(screen.getByText('BL')).toBeInTheDocument();
    expect(screen.getByText('L1')).toBeInTheDocument();
  });

  it('allows selecting and deselecting league tags', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const eplButton = screen.getByText('EPL');
    
    // Select EPL
    fireEvent.click(eplButton);
    expect(eplButton).toHaveClass('bg-primary-600');

    // Deselect EPL
    fireEvent.click(eplButton);
    expect(eplButton).not.toHaveClass('bg-primary-600');
  });

  it('calls onClose when Cancel button is clicked', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const cancelButton = screen.getByRole('button', { name: /Cancel/i });
    fireEvent.click(cancelButton);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('calls onClose when clicking outside modal', () => {
    renderWithProviders(
      <CreatePostModal
        isOpen={true}
        onClose={mockOnClose}
        onPostCreated={mockOnPostCreated}
      />
    );

    const backdrop = screen.getByRole('dialog').parentElement;
    fireEvent.click(backdrop);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });
});
