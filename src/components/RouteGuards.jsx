import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { ROUTES } from '../lib/routes.js';

export function RouteLoadingScreen({ message = 'Initializing LIFEOS...' }) {
  return (
    <div className="min-h-screen bg-[#F4F7FC] dark:bg-[#0B1020] flex items-center justify-center">
      <div className="text-center space-y-3">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 mx-auto animate-spin" />
        <p className="text-sm text-slate-600 dark:text-slate-400">{message}</p>
      </div>
    </div>
  );
}

export function ProtectedRoute({ authReady, user, isVerified, children }) {
  const location = useLocation();

  if (!authReady) {
    return <RouteLoadingScreen />;
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace state={{ from: location }} />;
  }

  if (!isVerified) {
    return <Navigate to={ROUTES.VERIFY_EMAIL} replace state={{ from: location }} />;
  }

  return children || <Outlet />;
}

export function PublicOnlyRoute({ authReady, user, isVerified, children }) {
  const location = useLocation();

  if (!authReady) {
    return <RouteLoadingScreen />;
  }

  if (user && !isVerified) {
    return (
      <Navigate
        to={ROUTES.VERIFY_EMAIL}
        replace
        state={{ from: location.state?.from }}
      />
    );
  }

  if (user && isVerified) {
    const from = location.state?.from;
    const targetPath =
      from &&
      typeof from.pathname === 'string' &&
      from.pathname !== ROUTES.LOGIN &&
      from.pathname !== ROUTES.VERIFY_EMAIL
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : ROUTES.DASHBOARD;
    return <Navigate to={targetPath} replace />;
  }

  return children || <Outlet />;
}

export function VerificationRoute({ authReady, user, isVerified, children }) {
  const location = useLocation();

  if (!authReady) {
    return <RouteLoadingScreen />;
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  if (isVerified) {
    const from = location.state?.from;
    const targetPath =
      from &&
      typeof from.pathname === 'string' &&
      from.pathname !== ROUTES.LOGIN &&
      from.pathname !== ROUTES.VERIFY_EMAIL
        ? `${from.pathname}${from.search || ''}${from.hash || ''}`
        : ROUTES.DASHBOARD;
    return <Navigate to={targetPath} replace />;
  }

  return children || <Outlet />;
}
