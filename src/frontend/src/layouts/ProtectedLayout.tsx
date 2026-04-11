import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.tsx';

export function ProtectedLayout({ allowedRole }: { allowedRole?: 'user' | 'company' }) {
  const { user, role, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <div className="w-10 h-10 border-4 border-slate-700 border-t-indigo-500 rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // If a specific role is required and user does not match, redirect
  if (allowedRole && role !== allowedRole) {
    return <Navigate to={role === 'company' ? '/company/home' : '/user/home'} replace />;
  }

  return <Outlet />;
}
