/**
 * PostHog Analytics Service
 * 
 * Centralized service for analytics tracking using PostHog.
 * Follows Single Responsibility Principle - handles only analytics operations.
 */

import posthog from 'posthog-js';

class AnalyticsService {
  static initialized = false;

  /**
   * Initialize PostHog with configuration from environment variables.
   * Should be called once during application startup.
   */
  static initialize() {
    if (this.initialized) {
      return;
    }

    const apiKey = import.meta.env.VITE_POSTHOG_API_KEY;
    const host = import.meta.env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com';

    if (apiKey) {
      posthog.init(apiKey, {
        api_host: host,
        person_profiles: 'identified_only',
        capture_pageview: false, // We'll manually capture page views
        capture_pageleave: true,
        autocapture: false, // Disable automatic event capture for better control
      });

      this.initialized = true;
      console.log('PostHog analytics initialized');
    } else {
      console.warn('PostHog API key not configured - analytics disabled');
    }
  }

  /**
   * Check if PostHog analytics is enabled.
   * @returns {boolean}
   */
  static isEnabled() {
    return this.initialized && posthog.__loaded;
  }

  /**
   * Identify a user with PostHog.
   * @param {string|number} userId - Unique identifier for the user
   * @param {Object} properties - Optional user properties
   */
  static identify(userId, properties = {}) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.identify(String(userId), properties);
      console.debug(`User identified: ${userId}`);
    } catch (error) {
      console.error('Failed to identify user:', error);
    }
  }

  /**
   * Capture an analytics event.
   * @param {string} event - Name of the event to track
   * @param {Object} properties - Optional event properties
   */
  static capture(event, properties = {}) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.capture(event, properties);
      console.debug(`Event captured: ${event}`, properties);
    } catch (error) {
      console.error(`Failed to capture event ${event}:`, error);
    }
  }

  /**
   * Capture a page view event.
   * @param {string} path - Current page path
   * @param {Object} properties - Optional page properties
   */
  static capturePageView(path, properties = {}) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.capture('$pageview', {
        $current_url: window.location.href,
        path,
        ...properties,
      });
      console.debug(`Page view captured: ${path}`);
    } catch (error) {
      console.error('Failed to capture page view:', error);
    }
  }

  /**
   * Create an alias between two user identifiers.
   * @param {string} alias - New user identifier
   */
  static alias(alias) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.alias(String(alias));
      console.debug(`Alias created: ${alias}`);
    } catch (error) {
      console.error('Failed to create alias:', error);
    }
  }

  /**
   * Set properties for the current user.
   * @param {Object} properties - Properties to set
   */
  static setPersonProperties(properties) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.people.set(properties);
      console.debug('Person properties set:', properties);
    } catch (error) {
      console.error('Failed to set person properties:', error);
    }
  }

  /**
   * Reset the current user (on logout).
   */
  static reset() {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.reset();
      console.debug('Analytics reset');
    } catch (error) {
      console.error('Failed to reset analytics:', error);
    }
  }

  /**
   * Identify a group (e.g., community, mini-league).
   * @param {string} groupType - Type of group
   * @param {string} groupKey - Unique identifier for the group
   * @param {Object} properties - Optional group properties
   */
  static group(groupType, groupKey, properties = {}) {
    if (!this.isEnabled()) {
      return;
    }

    try {
      posthog.group(groupType, String(groupKey), properties);
      console.debug(`Group identified: ${groupType}:${groupKey}`);
    } catch (error) {
      console.error('Failed to identify group:', error);
    }
  }

  /**
   * Start a feature flag evaluation.
   * @param {string} flagKey - Feature flag key
   * @param {*} defaultValue - Default value if flag is not found
   * @returns {*} Feature flag value
   */
  static getFeatureFlag(flagKey, defaultValue = false) {
    if (!this.isEnabled()) {
      return defaultValue;
    }

    try {
      return posthog.getFeatureFlag(flagKey) ?? defaultValue;
    } catch (error) {
      console.error('Failed to get feature flag:', error);
      return defaultValue;
    }
  }

  /**
   * Check if a feature flag is enabled.
   * @param {string} flagKey - Feature flag key
   * @returns {boolean}
   */
  static isFeatureEnabled(flagKey) {
    if (!this.isEnabled()) {
      return false;
    }

    try {
      return posthog.isFeatureEnabled(flagKey) ?? false;
    } catch (error) {
      console.error('Failed to check feature flag:', error);
      return false;
    }
  }
}

export default AnalyticsService;
