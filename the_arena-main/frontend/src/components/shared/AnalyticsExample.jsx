/**
 * Example component demonstrating PostHog analytics integration.
 * 
 * This file shows best practices for tracking events in React components.
 * You can use this as a reference when adding analytics to your components.
 */

import { useEffect } from 'react';
import useAnalytics from '../../hooks/useAnalytics';
import { useAuth } from '../../contexts/AuthContext';

/**
 * Example component with analytics tracking.
 */
function AnalyticsExample() {
  const { trackEvent, identifyUser, trackGroup } = useAnalytics();
  const { user } = useAuth();

  // Track component mount
  useEffect(() => {
    trackEvent('example_component_viewed');
  }, [trackEvent]);

  // Track user identification when user logs in
  useEffect(() => {
    if (user) {
      identifyUser(user.id, {
        email: user.email,
        username: user.username,
        is_staff: user.is_staff,
      });
    }
  }, [user, identifyUser]);

  // Example: Track button click
  const handleButtonClick = () => {
    trackEvent('example_button_clicked', {
      button_name: 'submit',
      page: 'example',
      timestamp: new Date().toISOString(),
    });
  };

  // Example: Track form submission
  const handleFormSubmit = (formData) => {
    trackEvent('example_form_submitted', {
      form_type: 'example',
      fields_filled: Object.keys(formData).length,
    });
  };

  // Example: Track community join
  const handleJoinCommunity = (communityId, communityName) => {
    // Track the event
    trackEvent('community_joined', {
      community_id: communityId,
      community_name: communityName,
    });

    // Track the group
    trackGroup('community', communityId, {
      name: communityName,
      action: 'joined',
    });
  };

  // Example: Track prediction submission
  const handlePredictionSubmit = (gameId, prediction) => {
    trackEvent('prediction_submitted', {
      game_id: gameId,
      prediction_type: prediction.type,
      confidence: prediction.confidence,
    });
  };

  return (
    <div>
      <h2>Analytics Example Component</h2>
      <p>This component demonstrates analytics tracking patterns.</p>
      
      <button onClick={handleButtonClick}>
        Track Button Click
      </button>

      {/* More examples... */}
    </div>
  );
}

export default AnalyticsExample;
