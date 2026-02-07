import { renderHook, act, waitFor } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import useOnboardingState from '../useOnboardingState';

describe('useOnboardingState', () => {
  // Clear localStorage before and after each test
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    localStorage.clear();
  });

  it('should initialize with default values', () => {
    const { result } = renderHook(() => useOnboardingState());

    expect(result.current.currentStep).toBe(0);
    expect(result.current.totalSteps).toBe(7);
    expect(result.current.formData).toEqual({
      username: '',
      profilePicture: null,
      firstName: '',
      lastName: '',
      favoriteLeagues: [],
      favoriteTeams: [],
    });
  });

  it('should move to next step', () => {
    const { result } = renderHook(() => useOnboardingState());

    act(() => {
      result.current.nextStep();
    });

    expect(result.current.currentStep).toBe(1);

    act(() => {
      result.current.nextStep();
    });

    expect(result.current.currentStep).toBe(2);
  });

  it('should not go beyond last step', () => {
    const { result } = renderHook(() => useOnboardingState());

    // Move to last step
    act(() => {
      result.current.goToStep(6);
    });

    expect(result.current.currentStep).toBe(6);

    // Try to go beyond
    act(() => {
      result.current.nextStep();
    });

    expect(result.current.currentStep).toBe(6);
  });

  it('should move to previous step', () => {
    const { result } = renderHook(() => useOnboardingState());

    // Move to step 3
    act(() => {
      result.current.goToStep(3);
    });

    expect(result.current.currentStep).toBe(3);

    act(() => {
      result.current.prevStep();
    });

    expect(result.current.currentStep).toBe(2);
  });

  it('should not go below step 0', () => {
    const { result } = renderHook(() => useOnboardingState());

    expect(result.current.currentStep).toBe(0);

    act(() => {
      result.current.prevStep();
    });

    expect(result.current.currentStep).toBe(0);
  });

  it('should jump to specific step', () => {
    const { result } = renderHook(() => useOnboardingState());

    act(() => {
      result.current.goToStep(4);
    });

    expect(result.current.currentStep).toBe(4);

    act(() => {
      result.current.goToStep(1);
    });

    expect(result.current.currentStep).toBe(1);
  });

  it('should update form data fields', () => {
    const { result } = renderHook(() => useOnboardingState());

    act(() => {
      result.current.updateFormData('username', 'testuser');
    });

    expect(result.current.formData.username).toBe('testuser');

    act(() => {
      result.current.updateFormData('firstName', 'John');
    });

    expect(result.current.formData.firstName).toBe('John');
    expect(result.current.formData.username).toBe('testuser'); // Previous value preserved
  });

  it('should update array fields', () => {
    const { result } = renderHook(() => useOnboardingState());

    const leagues = [1, 2, 3];
    act(() => {
      result.current.updateFormData('favoriteLeagues', leagues);
    });

    expect(result.current.formData.favoriteLeagues).toEqual(leagues);

    const teams = ['Team A', 'Team B'];
    act(() => {
      result.current.updateFormData('favoriteTeams', teams);
    });

    expect(result.current.formData.favoriteTeams).toEqual(teams);
  });

  it('should update profile picture field', () => {
    const { result } = renderHook(() => useOnboardingState());

    const mockFile = new File(['image'], 'profile.jpg', { type: 'image/jpeg' });

    act(() => {
      result.current.updateFormData('profilePicture', mockFile);
    });

    expect(result.current.formData.profilePicture).toBe(mockFile);
  });

  it('should preserve form data when navigating steps', () => {
    const { result } = renderHook(() => useOnboardingState());

    // Add some form data
    act(() => {
      result.current.updateFormData('username', 'testuser');
      result.current.updateFormData('firstName', 'John');
      result.current.updateFormData('lastName', 'Doe');
    });

    // Navigate forward
    act(() => {
      result.current.nextStep();
      result.current.nextStep();
    });

    expect(result.current.currentStep).toBe(2);
    expect(result.current.formData.username).toBe('testuser');
    expect(result.current.formData.firstName).toBe('John');
    expect(result.current.formData.lastName).toBe('Doe');

    // Navigate backward
    act(() => {
      result.current.prevStep();
    });

    expect(result.current.currentStep).toBe(1);
    expect(result.current.formData.username).toBe('testuser');
    expect(result.current.formData.firstName).toBe('John');
    expect(result.current.formData.lastName).toBe('Doe');
  });

  // Task 21: Local storage persistence tests
  describe('localStorage persistence', () => {
    it('should save form data to localStorage when updated', async () => {
      const { result } = renderHook(() => useOnboardingState());

      act(() => {
        result.current.updateFormData('username', 'testuser');
        result.current.updateFormData('firstName', 'John');
      });

      // Wait for useEffect to run
      await waitFor(() => {
        const savedData = localStorage.getItem('onboarding_form_data');
        expect(savedData).toBeTruthy();
        
        const parsed = JSON.parse(savedData);
        expect(parsed.username).toBe('testuser');
        expect(parsed.firstName).toBe('John');
      });
    });

    it('should save current step to localStorage when changed', async () => {
      const { result } = renderHook(() => useOnboardingState());

      act(() => {
        result.current.goToStep(3);
      });

      // Wait for useEffect to run
      await waitFor(() => {
        const savedStep = localStorage.getItem('onboarding_current_step');
        expect(savedStep).toBe('3');
      });
    });

    it('should restore form data from localStorage on mount', () => {
      // Pre-populate localStorage
      const testData = {
        username: 'restoreduser',
        profilePicture: null,
        firstName: 'Jane',
        lastName: 'Smith',
        favoriteLeagues: [1, 2],
        favoriteTeams: ['Team A'],
      };
      localStorage.setItem('onboarding_form_data', JSON.stringify(testData));

      const { result } = renderHook(() => useOnboardingState());

      expect(result.current.formData.username).toBe('restoreduser');
      expect(result.current.formData.firstName).toBe('Jane');
      expect(result.current.formData.lastName).toBe('Smith');
      expect(result.current.formData.favoriteLeagues).toEqual([1, 2]);
      expect(result.current.formData.favoriteTeams).toEqual(['Team A']);
    });

    it('should restore current step from localStorage on mount', () => {
      // Pre-populate localStorage
      localStorage.setItem('onboarding_current_step', '4');

      const { result } = renderHook(() => useOnboardingState());

      expect(result.current.currentStep).toBe(4);
    });

    it('should not restore profilePicture from localStorage', () => {
      // Pre-populate localStorage with profilePicture (which shouldn't be restored)
      const testData = {
        username: 'testuser',
        profilePicture: 'some-file-data',
        firstName: 'John',
        lastName: 'Doe',
        favoriteLeagues: [],
        favoriteTeams: [],
      };
      localStorage.setItem('onboarding_form_data', JSON.stringify(testData));

      const { result } = renderHook(() => useOnboardingState());

      expect(result.current.formData.profilePicture).toBeNull();
      expect(result.current.formData.username).toBe('testuser');
    });

    it('should clear localStorage when clearStorage is called', async () => {
      const { result } = renderHook(() => useOnboardingState());

      // Add some data
      act(() => {
        result.current.updateFormData('username', 'testuser');
        result.current.goToStep(2);
      });

      // Wait for data to be saved
      await waitFor(() => {
        expect(localStorage.getItem('onboarding_form_data')).toBeTruthy();
        expect(localStorage.getItem('onboarding_current_step')).toBeTruthy();
      });

      // Clear storage
      act(() => {
        result.current.clearStorage();
      });

      expect(localStorage.getItem('onboarding_form_data')).toBeNull();
      expect(localStorage.getItem('onboarding_current_step')).toBeNull();
    });

    it('should handle localStorage errors gracefully', () => {
      // Mock localStorage to throw an error
      const originalSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new Error('Storage quota exceeded');
      };

      const { result } = renderHook(() => useOnboardingState());

      // Should not throw error
      expect(() => {
        act(() => {
          result.current.updateFormData('username', 'testuser');
        });
      }).not.toThrow();

      // Restore original method
      Storage.prototype.setItem = originalSetItem;
    });

    it('should persist data across page refreshes', async () => {
      // First render - add data
      const { result: result1, unmount } = renderHook(() => useOnboardingState());

      act(() => {
        result1.current.updateFormData('username', 'persistentuser');
        result1.current.updateFormData('favoriteLeagues', [1, 2, 3]);
        result1.current.goToStep(5);
      });

      // Wait for data to be saved
      await waitFor(() => {
        expect(localStorage.getItem('onboarding_form_data')).toBeTruthy();
      });

      // Unmount (simulate page refresh)
      unmount();

      // Second render - data should be restored
      const { result: result2 } = renderHook(() => useOnboardingState());

      expect(result2.current.formData.username).toBe('persistentuser');
      expect(result2.current.formData.favoriteLeagues).toEqual([1, 2, 3]);
      expect(result2.current.currentStep).toBe(5);
    });
  });
});
