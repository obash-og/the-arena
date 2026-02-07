import { createContext, useContext, useState, useEffect } from "react";
import api from "../services/api";
import AnalyticsService from "../services/analytics";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isEmailVerified, setIsEmailVerified] = useState(null);

  // Initialize auth state from localStorage
  useEffect(() => {
    const storedToken = localStorage.getItem("authToken");
    const storedUser = localStorage.getItem("user");

    if (storedToken && storedUser) {
      setToken(storedToken);
      const parsedUser = JSON.parse(storedUser);
      setUser(parsedUser);
      // Set email verification status from stored user data
      setIsEmailVerified(parsedUser.is_email_verified ?? null);
    }
    setLoading(false);
  }, []);

  // Proactive token refresh - check token expiration periodically
  useEffect(() => {
    if (!token) return;

    // Helper function to decode JWT and check expiration
    const isTokenExpiringSoon = (token) => {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        const expirationTime = payload.exp * 1000; // Convert to milliseconds
        const currentTime = Date.now();
        const timeUntilExpiry = expirationTime - currentTime;

        // Refresh if token expires in less than 5 minutes
        return timeUntilExpiry < 5 * 60 * 1000;
      } catch (error) {
        console.error("Error decoding token:", error);
        return false;
      }
    };

    // Check token expiration every minute
    const intervalId = setInterval(async () => {
      if (isTokenExpiringSoon(token)) {
        const result = await refreshTokenFunc();
        if (!result.success) {
          console.error("Failed to refresh token, user will be logged out");
        }
      }
    }, 60 * 1000); // Check every minute

    // Initial check
    if (isTokenExpiringSoon(token)) {
      refreshTokenFunc();
    }

    return () => clearInterval(intervalId);
  }, [token]);

  // Check verification status on app load for authenticated users
  useEffect(() => {
    const checkVerificationStatus = async () => {
      if (!token || !user) return;

      try {
        const response = await api.get("/auth/verification-status/");
        const verified = response.data.is_email_verified;
        setIsEmailVerified(verified);
        
        // Update user object with verification status
        if (user.is_email_verified !== verified) {
          const updatedUser = { ...user, is_email_verified: verified };
          setUser(updatedUser);
          localStorage.setItem("user", JSON.stringify(updatedUser));
        }
      } catch (err) {
        console.error("Error checking verification status:", err);
        // If the check fails, use the stored value
        setIsEmailVerified(user.is_email_verified ?? null);
      }
    };

    checkVerificationStatus();
  }, [token, user?.id]); // Only re-run when token or user ID changes

  // Register function
  const register = async ({ email, password, password_confirm }) => {
    try {
      setError(null);

      // Send only email and password fields
      const response = await api.post("/auth/register/", {
        email,
        password,
        password_confirm,
      });

      // Check if email verification is required (new flow)
      if (response.data.email_verification_required) {
        return { 
          success: true, 
          email: response.data.email,
          emailVerificationRequired: true,
          message: response.data.message
        };
      }

      // Legacy flow: if tokens are returned, store them
      const { tokens, user: userInfo } = response.data;

      // Store access token and user data
      localStorage.setItem("authToken", tokens.access);
      localStorage.setItem("refreshToken", tokens.refresh);
      localStorage.setItem("user", JSON.stringify(userInfo));

      setToken(tokens.access);
      setUser(userInfo);

      // Track user registration in analytics
      AnalyticsService.identify(userInfo.id, {
        email: userInfo.email,
        username: userInfo.username,
        is_email_verified: userInfo.is_email_verified,
      });
      AnalyticsService.capture('user_registered', {
        email: userInfo.email,
      });

      return { success: true };
    } catch (err) {
      // Handle email-specific validation errors
      let errorMessage = err.message || "Registration failed";

      // Check for email-specific errors
      if (err.data?.email) {
        errorMessage = Array.isArray(err.data.email)
          ? err.data.email[0]
          : err.data.email;
      } else if (err.data?.password) {
        errorMessage = Array.isArray(err.data.password)
          ? err.data.password[0]
          : err.data.password;
      }

      setError(errorMessage);
      return { success: false, error: errorMessage, details: err.details };
    }
  };

  // Login function
  const login = async ({ email, password }) => {
    try {
      setError(null);

      // Send email instead of username
      const response = await api.post("/auth/login/", {
        email,
        password,
      });

      const { tokens, user: userInfo } = response.data;

      // Store access token and user data
      localStorage.setItem("authToken", tokens.access);
      localStorage.setItem("refreshToken", tokens.refresh);
      localStorage.setItem("user", JSON.stringify(userInfo));

      setToken(tokens.access);
      setUser(userInfo);
      setIsEmailVerified(userInfo.is_email_verified ?? true);

      // Track user login in analytics
      AnalyticsService.identify(userInfo.id, {
        email: userInfo.email,
        username: userInfo.username,
        is_email_verified: userInfo.is_email_verified,
      });
      AnalyticsService.capture('user_logged_in', {
        email: userInfo.email,
      });

      return { success: true };
    } catch (err) {
      // Handle email-specific validation errors
      let errorMessage = err.message || "Login failed";

      // Check for email-specific errors
      if (err.data?.email) {
        errorMessage = Array.isArray(err.data.email)
          ? err.data.email[0]
          : err.data.email;
      } else if (err.data?.error) {
        errorMessage = err.data.error;
      }

      setError(errorMessage);
      
      // Return both the error message and the full error data
      // This allows components to handle structured errors (like email verification)
      return { 
        success: false, 
        error: errorMessage,
        errorData: err.data // Include full error response for structured error handling
      };
    }
  };

  // Logout function
  const logout = async () => {
    try {
      // Call logout endpoint with refresh token if it exists
      const refreshToken = localStorage.getItem("refreshToken");
      if (token && refreshToken) {
        await api.post("/auth/logout/", { refresh_token: refreshToken });
      }
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      // Track logout in analytics before resetting
      if (user) {
        AnalyticsService.capture('user_logged_out', {
          user_id: user.id,
        });
      }
      
      // Reset analytics
      AnalyticsService.reset();
      
      // Clear local state and storage regardless of API call result
      localStorage.removeItem("authToken");
      localStorage.removeItem("refreshToken");
      localStorage.removeItem("user");
      setToken(null);
      setUser(null);
      setError(null);
      setIsEmailVerified(null);
    }
  };

  // Refresh token function
  const refreshTokenFunc = async () => {
    try {
      const storedRefreshToken = localStorage.getItem("refreshToken");

      if (!storedRefreshToken) {
        throw new Error("No refresh token available");
      }

      const response = await api.post("/auth/token/refresh/", {
        refresh: storedRefreshToken,
      });

      const { access } = response.data;

      // Update stored access token
      localStorage.setItem("authToken", access);
      setToken(access);

      return { success: true };
    } catch (err) {
      console.error("Token refresh error:", err);
      // If refresh fails, logout the user
      await logout();
      return { success: false, error: "Session expired. Please login again." };
    }
  };

  // Update user data
  const updateUser = (userData) => {
    setUser(userData);
    localStorage.setItem("user", JSON.stringify(userData));
    // Update email verification status if present in userData
    if (userData.is_email_verified !== undefined) {
      setIsEmailVerified(userData.is_email_verified);
    }
  };

  // Check if user is a community manager
  const isCommunityManager = () => {
    return user && user.is_community_manager === true;
  };

  // Check if user is staff
  const isStaff = () => {
    return user && user.is_staff === true;
  };

  const value = {
    user,
    token,
    loading,
    error,
    isAuthenticated: !!token,
    isEmailVerified,
    isCommunityManager,
    isStaff,
    register,
    login,
    logout,
    refreshToken: refreshTokenFunc,
    updateUser,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// Custom hook to use auth context
export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
};

export default AuthContext;
