import { useState, useEffect } from 'react';

/**
 * Custom hook for managing onboarding flow state
 * Handles step progression and form data management
 * 
 * Steps:
 * 0 - Welcome
 * 1 - Username
 * 2 - Profile Picture
 * 3 - Full Name
 * 4 - League Selection
 * 5 - Completion
 * 
 * Task 21: Implements local storage for form data persistence
 */

// Local storage key for onboarding data
const STORAGE_KEY = 'onboarding_form_data';
const STORAGE_STEP_KEY = 'onboarding_current_step';

/**
 * Load form data from localStorage
 * @returns {Object} Saved form data or default values
 */
const loadFormDataFromStorage = () => {
  try {
    const savedData = localStorage.getItem(STORAGE_KEY);
    if (savedData) {
      const parsed = JSON.parse(savedData);
      // Don't restore profilePicture from localStorage (File objects can't be serialized)
      return {
        ...parsed,
        profilePicture: null,
      };
    }
  } catch (error) {
    console.error('Error loading onboarding data from localStorage:', error);
  }
  
  return {
    username: '',
    profilePicture: null,
    firstName: '',
    lastName: '',
    favoriteLeagues: [],
    favoriteTeams: [],
  };
};

/**
 * Load current step from localStorage
 * @returns {number} Saved step or 0
 */
const loadStepFromStorage = () => {
  try {
    const savedStep = localStorage.getItem(STORAGE_STEP_KEY);
    if (savedStep !== null) {
      return parseInt(savedStep, 10);
    }
  } catch (error) {
    console.error('Error loading onboarding step from localStorage:', error);
  }
  return 0;
};

/**
 * Save form data to localStorage
 * @param {Object} data - Form data to save
 */
const saveFormDataToStorage = (data) => {
  try {
    // Don't save profilePicture (File objects can't be serialized)
    const dataToSave = {
      ...data,
      profilePicture: null,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(dataToSave));
  } catch (error) {
    console.error('Error saving onboarding data to localStorage:', error);
  }
};

/**
 * Save current step to localStorage
 * @param {number} step - Current step number
 */
const saveStepToStorage = (step) => {
  try {
    localStorage.setItem(STORAGE_STEP_KEY, step.toString());
  } catch (error) {
    console.error('Error saving onboarding step to localStorage:', error);
  }
};

/**
 * Clear onboarding data from localStorage
 */
const clearOnboardingStorage = () => {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(STORAGE_STEP_KEY);
  } catch (error) {
    console.error('Error clearing onboarding data from localStorage:', error);
  }
};

const useOnboardingState = () => {
  // State for current step - restore from localStorage on mount
  const [currentStep, setCurrentStep] = useState(() => loadStepFromStorage());

  // State for all form fields - restore from localStorage on mount
  const [formData, setFormData] = useState(() => loadFormDataFromStorage());

  // Total number of steps in the onboarding flow
  const totalSteps = 6; // Welcome, Username, Picture, Name, Leagues, Complete

  /**
   * Save form data to localStorage whenever it changes
   */
  useEffect(() => {
    saveFormDataToStorage(formData);
  }, [formData]);

  /**
   * Save current step to localStorage whenever it changes
   */
  useEffect(() => {
    saveStepToStorage(currentStep);
  }, [currentStep]);

  /**
   * Move to the next step
   * Prevents going beyond the last step
   */
  const nextStep = () => {
    setCurrentStep((prev) => Math.min(prev + 1, totalSteps - 1));
  };

  /**
   * Move to the previous step
   * Prevents going below step 0
   */
  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 0));
  };

  /**
   * Jump to a specific step
   * @param {number} step - The step number to navigate to
   */
  const goToStep = (step) => {
    setCurrentStep(step);
  };

  /**
   * Update a specific field in the form data
   * @param {string} field - The field name to update
   * @param {any} value - The new value for the field
   */
  const updateFormData = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  /**
   * Clear all onboarding data from localStorage
   * Should be called after onboarding completion
   */
  const clearStorage = () => {
    clearOnboardingStorage();
  };

  return {
    currentStep,
    totalSteps,
    formData,
    nextStep,
    prevStep,
    goToStep,
    updateFormData,
    clearStorage,
  };
};

export default useOnboardingState;
