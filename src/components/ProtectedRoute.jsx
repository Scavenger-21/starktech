import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import AuthModal from './AuthModal';

/**
 * ProtectedRoute
 *
 * Route guard that protects customer-only routes (such as /dashboard/*).
 * If the user is unauthenticated, it redirects them to home ('/'), opens
 * the AuthModal, and upon successful sign-in, returns them to their intended
 * target route.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [targetPath, setTargetPath] = useState(null);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      setTargetPath(location.pathname);
      setIsAuthOpen(true);
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, isLoading, location.pathname, navigate]);

  const handleAuthSuccess = () => {
    setIsAuthOpen(false);
    if (targetPath) {
      navigate(targetPath, { replace: true });
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#F8F7F4] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-[#E6E4DF] border-t-[#5E6F52] rounded-full animate-spin"></div>
          <p className="text-xs text-[#667085] font-medium tracking-wide">Authenticating session...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => {
          setIsAuthOpen(false);
          navigate('/');
        }}
        onSuccess={handleAuthSuccess}
      />
    );
  }

  return children;
}
