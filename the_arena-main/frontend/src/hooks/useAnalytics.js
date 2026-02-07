/**
 * Custom hook for PostHog Analytics integration.
 * 
 * Provides a clean interface for tracking events and page views.
 * Follows React hooks best practices and DRY principle.
 */

import { useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import AnalyticsService from '../services/analytics';

/**
 * Hook for analytics tracking with automatic page view tracking.
 * @param {boolean} trackPageViews - Whether to automatically track page views (default: true)
 * @returns {Object} Analytics methods
 */
const useAnalytics = (trackPageViews = true) => {
  const location = useLocation();

  // Automatically track page views on route changes
  useEffect(() => {
    if (trackPageViews) {
      AnalyticsService.capturePageView(location.pathname, {
        search: location.search,
        hash: location.hash,
      });
    }
  }, [location, trackPageViews]);

  /**
   * Track a custom event.
   * @param {string} eventName - Name of the event
   * @param {Object} properties - Optional event properties
   */
  const trackEvent = useCallback((eventName, properties = {}) => {
    AnalyticsService.capture(eventName, properties);
  }, []);

  /**
   * Identify the current user.
   * @param {string|number} userId - User ID
   * @param {Object} properties - User properties
   */
  const identifyUser = useCallback((userId, properties = {}) => {
    AnalyticsService.identify(userId, properties);
  }, []);

  /**
   * Set properties for the current user.
   * @param {Object} properties - Properties to set
   */
  const setUserProperties = useCallback((properties) => {
    AnalyticsService.setPersonProperties(properties);
  }, []);

  /**
   * Reset analytics (on logout).
   */
  const resetAnalytics = useCallback(() => {
    AnalyticsService.reset();
  }, []);

  /**
   * Track a group (community, mini-league, etc.).
   * @param {string} groupType - Type of group
   * @param {string} groupKey - Group identifier
   * @param {Object} properties - Group properties
   */
  const trackGroup = useCallback((groupType, groupKey, properties = {}) => {
    AnalyticsService.group(groupType, groupKey, properties);
  }, []);

  /**
   * Get a feature flag value.
   * @param {string} flagKey - Feature flag key
   * @param {*} defaultValue - Default value
   * @returns {*} Feature flag value
   */
  const getFeatureFlag = useCallback((flagKey, defaultValue = false) => {
    return AnalyticsService.getFeatureFlag(flagKey, defaultValue);
  }, []);

  /**
   * Check if a feature is enabled.
   * @param {string} flagKey - Feature flag key
   * @returns {boolean}
   */
  const isFeatureEnabled = useCallback((flagKey) => {
    return AnalyticsService.isFeatureEnabled(flagKey);
  }, []);

  return {
    trackEvent,
    identifyUser,
    setUserProperties,
    resetAnalytics,
    trackGroup,
    getFeatureFlag,
    isFeatureEnabled,
  };
};

export default useAnalytics;
