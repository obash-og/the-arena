import { useState } from 'react';
import Input from '../shared/Input';
import Button from '../shared/Button';
import { submitFeedback } from '../../services/apiHelpers';
import { useAuth } from '../../contexts/AuthContext';

const FeedbackForm = ({ onSubmitSuccess }) => {
  const { isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    feedback_type: 'general',
    subject: '',
    message: '',
    email: '',
    phone_number: '',
  });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const feedbackTypes = [
    { value: 'contact', label: 'Contact Us' },
    { value: 'bug', label: 'Bug Report' },
    { value: 'feature', label: 'Feature Request' },
    { value: 'general', label: 'General Feedback' },
    { value: 'complaint', label: 'Complaint' },
  ];

  const validateForm = () => {
    const newErrors = {};

    if (!formData.feedback_type) {
      newErrors.feedback_type = 'Please select a feedback type';
    }

    if (!formData.subject.trim()) {
      newErrors.subject = 'Subject is required';
    } else if (formData.subject.length < 3) {
      newErrors.subject = 'Subject must be at least 3 characters';
    } else if (formData.subject.length > 200) {
      newErrors.subject = 'Subject must not exceed 200 characters';
    }

    if (!formData.message.trim()) {
      newErrors.message = 'Message is required';
    } else if (formData.message.length < 10) {
      newErrors.message = 'Message must be at least 10 characters';
    } else if (formData.message.length > 2000) {
      newErrors.message = 'Message must not exceed 2000 characters';
    }

    if (formData.email && formData.email.trim()) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(formData.email)) {
        newErrors.email = 'Please enter a valid email address';
      }
    }

    if (formData.phone_number && formData.phone_number.trim()) {
      const phoneRegex = /^[\d\s\-\+\(\)]+$/;
      if (!phoneRegex.test(formData.phone_number)) {
        newErrors.phone_number = 'Please enter a valid phone number';
      }
    }

    // For unauthenticated users, require either email or phone
    if (!isAuthenticated) {
      const hasEmail = formData.email && formData.email.trim();
      const hasPhone = formData.phone_number && formData.phone_number.trim();
      
      if (!hasEmail && !hasPhone) {
        newErrors.contact = 'Please provide either an email address or phone number so we can contact you';
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({
        ...prev,
        [name]: '',
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);

    try {
      await submitFeedback(formData);

      setShowSuccess(true);
      setFormData({
        feedback_type: 'general',
        subject: '',
        message: '',
        email: '',
        phone_number: '',
      });
      setErrors({});

      // Hide success message after 5 seconds
      setTimeout(() => {
        setShowSuccess(false);
      }, 5000);

      if (onSubmitSuccess) {
        onSubmitSuccess();
      }
    } catch (error) {
      setErrors({
        submit: error.message || 'Failed to submit feedback. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto">
      {showSuccess && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-green-600 dark:text-green-400 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <h3 className="font-semibold text-green-800 dark:text-green-200">
                Feedback Submitted Successfully
              </h3>
              <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                Thank you for your feedback! We'll review it and get back to you if needed.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Feedback Type */}
        <div>
          <label
            htmlFor="feedback_type"
            className="block text-sm font-medium mb-1 text-text-light dark:text-text-dark"
          >
            Feedback Type <span className="text-error-light dark:text-error-dark">*</span>
          </label>
          <select
            id="feedback_type"
            name="feedback_type"
            value={formData.feedback_type}
            onChange={handleChange}
            className="w-full px-4 py-2 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark-secondary text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400"
          >
            {feedbackTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.feedback_type && (
            <p className="mt-1 text-sm text-error-light dark:text-error-dark">
              {errors.feedback_type}
            </p>
          )}
        </div>

        {/* Subject */}
        <Input
          label="Subject"
          type="text"
          name="subject"
          value={formData.subject}
          onChange={handleChange}
          placeholder="Brief description of your feedback"
          error={errors.subject}
          required
          maxLength={200}
        />

        {/* Message */}
        <div>
          <label
            htmlFor="message"
            className="block text-sm font-medium mb-1 text-text-light dark:text-text-dark"
          >
            Message <span className="text-error-light dark:text-error-dark">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            value={formData.message}
            onChange={handleChange}
            placeholder="Please provide detailed information about your feedback..."
            rows={6}
            maxLength={2000}
            className="w-full px-4 py-2 rounded-lg border border-border-light dark:border-border-dark bg-white dark:bg-background-dark-secondary text-text-light dark:text-text-dark focus:outline-none focus:ring-2 focus:ring-primary-500 dark:focus:ring-primary-400 resize-none"
          />
          <div className="flex justify-between items-center mt-1">
            {errors.message ? (
              <p className="text-sm text-error-light dark:text-error-dark">{errors.message}</p>
            ) : (
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {formData.message.length}/2000 characters
              </p>
            )}
          </div>
        </div>

        {/* Email */}
        <Input
          label={isAuthenticated ? "Email (Optional)" : "Email"}
          type="email"
          name="email"
          value={formData.email}
          onChange={handleChange}
          placeholder="your.email@example.com"
          error={errors.email}
        />

        {/* Phone Number */}
        <Input
          label={isAuthenticated ? "Phone Number (Optional)" : "Phone Number"}
          type="tel"
          name="phone_number"
          value={formData.phone_number}
          onChange={handleChange}
          placeholder="+1 (555) 123-4567"
          error={errors.phone_number}
        />

        {/* Contact requirement message for unauthenticated users */}
        {!isAuthenticated && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              Please provide either an email address or phone number so we can respond to your feedback.
            </p>
          </div>
        )}

        {/* Contact validation error */}
        {errors.contact && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-700 dark:text-red-300">{errors.contact}</p>
          </div>
        )}

        {/* Submit Error */}
        {errors.submit && (
          <div className="p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-700 dark:text-red-300">{errors.submit}</p>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex justify-end">
          <Button type="submit" disabled={isSubmitting} className="min-w-[120px]">
            {isSubmitting ? 'Submitting...' : 'Submit Feedback'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default FeedbackForm;
