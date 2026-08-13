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
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [targetPath, setTargetPath] = useState(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setTargetPath(location.pathname);
      setIsAuthOpen(true);
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, location.pathname, navigate]);

  const handleAuthSuccess = () => {
    setIsAuthOpen(false);
    if (targetPath) {
      navigate(targetPath, { replace: true });
    }
  };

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
