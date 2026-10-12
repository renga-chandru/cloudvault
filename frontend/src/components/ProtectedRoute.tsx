import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';
import CloudVaultLoader from './CloudVaultLoader';

export default function ProtectedRoute() {
  const { isAuthenticated, isLoading, checkAuth } = useAuthStore();

  useEffect(() => {
    checkAuth();
  }, [checkAuth]);

  if (isLoading) {
    return (
      <CloudVaultLoader 
        variant="fullscreen" 
        size={80} 
        label="Verifying CloudVault session..." 
      />
    );
  }

  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
