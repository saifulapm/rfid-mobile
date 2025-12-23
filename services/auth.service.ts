import apiClient from './api';
import { storage } from '@/utils/storage';
import * as Device from 'expo-device';

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface LoginResponse {
  token: string;
  user: {
    id: number;
    name: string;
    email: string;
  };
}

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  full_name?: string;
  certification_level?: string;
  depot_id?: string;
  phone?: string;
  is_active?: boolean;
  last_login?: string;
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const deviceName = `${Device.modelName || 'Unknown'} - ${Device.osName || 'Unknown'}`;

    const response: any = await apiClient.post('/mobile/v1/auth/login', {
      email: credentials.email,
      password: credentials.password,
      device_name: deviceName,
    });

    if (response.token) {
      await storage.setToken(response.token);
      await storage.setUserData(response.user);
    }

    return response;
  },

  async logout(): Promise<void> {
    try {
      await apiClient.post('/mobile/v1/auth/logout');
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await storage.clearAll();
    }
  },

  async getCurrentUser(): Promise<UserProfile | null> {
    try {
      const cached = await storage.getUserData();
      if (cached) return cached;

      const response: any = await apiClient.get('/mobile/v1/auth/user');
      if (response.user) {
        await storage.setUserData(response.user);
        return response.user;
      }
      return null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  },

  async refreshToken(): Promise<string | null> {
    try {
      const deviceName = `${Device.modelName || 'Unknown'} - ${Device.osName || 'Unknown'}`;
      const response: any = await apiClient.post('/mobile/v1/auth/refresh', {
        device_name: deviceName,
      });

      if (response.token) {
        await storage.setToken(response.token);
        return response.token;
      }
      return null;
    } catch (error) {
      console.error('Refresh token error:', error);
      await storage.clearAll();
      return null;
    }
  },
};
