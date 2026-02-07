import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import FeedbackForm from '../FeedbackForm';
import * as apiHelpers from '../../../services/apiHelpers';

// Mock the API helpers
vi.mock('../../../services/apiHelpers', () => ({
  submitFeedback: vi.fn(),
}));

describe('FeedbackForm Component', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders all form fields', () => {
    render(<FeedbackForm />);
    
    expect(screen.getByLabelText(/feedback type/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/subject/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/message/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /submit feedback/i })).toBeInTheDocument();
  });

  it('displays all feedback type options', () => {
    render(<FeedbackForm />);
    
    const select = screen.getByLabelText(/feedback type/i);
    expect(select).toBeInTheDocument();
    
    const options = screen.getAllByRole('option');
    expect(options).toHaveLength(4);
    expect(screen.getByRole('option', { name: /bug report/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /feature request/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /general feedback/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /complaint/i })).toBeInTheDocument();
  });

  it('prevents submission when subject is empty', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    await user.click(submitButton);
    
    // API should not be called when validation fails
    expect(apiHelpers.submitFeedback).not.toHaveBeenCalled();
  });

  it('shows validation error when subject is too short', async () => {
    const user = userEvent.setup();
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    await user.type(subjectInput, 'ab');
    
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText(/subject must be at least 3 characters/i)).toBeInTheDocument();
    });
  });

  it('prevents submission when message is empty', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    await user.click(submitButton);
    
    // API should not be called when validation fails
    expect(apiHelpers.submitFeedback).not.toHaveBeenCalled();
  });

  it('prevents submission when message is too short', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Valid Subject');
    await user.type(messageInput, 'short');
    await user.click(submitButton);
    
    // API should not be called when validation fails
    expect(apiHelpers.submitFeedback).not.toHaveBeenCalled();
  });

  it('displays character count for message', async () => {
    const user = userEvent.setup();
    render(<FeedbackForm />);
    
    const messageInput = screen.getByLabelText(/message/i);
    await user.type(messageInput, 'Test message');
    
    expect(screen.getByText(/12\/2000 characters/i)).toBeInTheDocument();
  });

  it('submits form with valid data', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const typeSelect = screen.getByLabelText(/feedback type/i);
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.selectOptions(typeSelect, 'bug');
    await user.type(subjectInput, 'Test Bug Report');
    await user.type(messageInput, 'This is a detailed bug report message.');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(apiHelpers.submitFeedback).toHaveBeenCalledWith({
        feedback_type: 'bug',
        subject: 'Test Bug Report',
        message: 'This is a detailed bug report message.',
      });
    });
  });

  it('displays success message after successful submission', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Test Subject');
    await user.type(messageInput, 'This is a test message with enough characters.');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText(/feedback submitted successfully/i)).toBeInTheDocument();
    });
  });

  it('clears form after successful submission', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Test Subject');
    await user.type(messageInput, 'This is a test message with enough characters.');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(subjectInput).toHaveValue('');
      expect(messageInput).toHaveValue('');
    });
  });

  it('displays error message on submission failure', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockRejectedValue(new Error('Network error'));
    
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Test Subject');
    await user.type(messageInput, 'This is a test message with enough characters.');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(screen.getByText(/network error/i)).toBeInTheDocument();
    });
  });

  it('disables submit button while submitting', async () => {
    const user = userEvent.setup();
    apiHelpers.submitFeedback.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 100))
    );
    
    render(<FeedbackForm />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Test Subject');
    await user.type(messageInput, 'This is a test message with enough characters.');
    await user.click(submitButton);
    
    expect(submitButton).toBeDisabled();
    expect(screen.getByText(/submitting/i)).toBeInTheDocument();
  });

  it('calls onSubmitSuccess callback after successful submission', async () => {
    const user = userEvent.setup();
    const onSubmitSuccess = vi.fn();
    apiHelpers.submitFeedback.mockResolvedValue({ success: true });
    
    render(<FeedbackForm onSubmitSuccess={onSubmitSuccess} />);
    
    const subjectInput = screen.getByLabelText(/subject/i);
    const messageInput = screen.getByLabelText(/message/i);
    const submitButton = screen.getByRole('button', { name: /submit feedback/i });
    
    await user.type(subjectInput, 'Test Subject');
    await user.type(messageInput, 'This is a test message with enough characters.');
    await user.click(submitButton);
    
    await waitFor(() => {
      expect(onSubmitSuccess).toHaveBeenCalled();
    });
  });
});
