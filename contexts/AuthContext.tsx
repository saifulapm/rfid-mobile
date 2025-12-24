import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter, useSegments } from 'expo-router';
import { authService, UserProfile } from '@/services/auth.service';
import { storage } from '@/utils/storage';
import { api, apiClient } from '@/services/api';

interface AuthContextType {
  user: UserProfile | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const segments = useSegments();

  const isAuthenticated = !!user;

  useEffect(() => {
    loadUser();

    // Listen for auth state changes from API (e.g., 401 errors)
    const unsubscribe = api.onAuthStateChange(async () => {
      const token = await storage.getToken();
      if (!token && user) {
        // Token was cleared but user state still exists - logout
        setUser(null);
      }
    });

    return unsubscribe;
  }, []);

  useEffect(() => {
    const inAuthGroup = segments[0] === '(tabs)';
    const currentRoute = segments[segments.length - 1];

    // Allow these routes for authenticated users
    const allowedRoutes = [
      'notifications',
      'scan-results',
      'edit-profile',
      'change-password',
      'rfid-settings',
      'theme-settings',
      'help-center',
      'terms-privacy',
      'work-order-details',
      'work-order-complete',
      'work-order-edit',
      'vehicle-details',
      'scan-session-details',
      'scan-sessions',
    ];
    const isAllowedRoute = allowedRoutes.includes(currentRoute || '');

    if (!isLoading) {
      if (!isAuthenticated && inAuthGroup) {
        router.replace('/login');
      } else if (isAuthenticated && !inAuthGroup && !isAllowedRoute) {
        router.replace('/(tabs)');
      }
    }
  }, [isAuthenticated, segments, isLoading]);

  const loadUser = async () => {
    try {
      const token = await storage.getToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      const userData = await authService.getCurrentUser();
      if (userData) {
        setUser(userData);
      } else {
        await storage.clearAll();
      }
    } catch (error) {
      console.error('Error loading user:', error);
      await storage.clearAll();
    } finally {
      setIsLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const response = await authService.login({ email, password });
      setUser(response.user);
    } catch (error: any) {
      throw new Error(error.message || 'Login failed');
    }
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setUser(null);
      router.replace('/login');
    }
  };

  const refreshUser = async () => {
    try {
      // Force fetch from API (bypass cache)
      const response: any = await apiClient.get('/mobile/v1/auth/user');
      if (response.user) {
        await storage.setUserData(response.user);
        setUser(response.user);
      }
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated,
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
