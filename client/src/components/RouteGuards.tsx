// client/src/components/RouteGuards.tsx
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { Role } from '../service/types';

// Logged-in users only. A temporary password locks the user to /change-password.
export function ProtectedRoute() {
  const { isAuthenticated, user } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) return <Navigate to="/login" replace state={{ from: location }} />;

  const mustChange = Boolean(user?.mustChangePassword);
  const onChangePage = location.pathname === '/change-password';
  if (mustChange && !onChangePage) return <Navigate to="/change-password" replace />;
  if (!mustChange && onChangePage) return <Navigate to="/" replace />;
  return <Outlet />;
}

// Login: redirect away if already logged in
export function GuestRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Navigate to="/" replace /> : <Outlet />;
}

// Role-limited pages (the backend still enforces this; this only hides the UI)
export function RoleRoute({ roles }: { roles: Role[] }) {
  const { hasRole } = useAuth();
  return hasRole(...roles) ? <Outlet /> : <Navigate to="/" replace />;
}