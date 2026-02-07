import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import Loader from '../shared/Loader';

/**
 * RoleProtectedRoute component for role-based access control
 * Requires user to be authenticated and have the specified role
 *
 * @param {string} requiredRole - The role required ('staff' or
 * 'community_manager')
 * @param {ReactNode} children - Child components to render if authorized
 */
const RoleProtectedRoute = ({ requiredRole, children }) => {
  const { user, loading, isAuthenticated, isCommunityManager, isStaff } =
    useAuth();

  if (loading) {
    return <Loader />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Check role permissions
  if (requiredRole === 'staff' && !isStaff()) {
    return <Navigate to="/dashboard" replace />;
  }

  if (requiredRole === 'community_manager' && !isCommunityManager()) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default RoleProtectedRoute;

