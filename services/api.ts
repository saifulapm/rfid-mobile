import axios, { AxiosInstance, AxiosError } from 'axios';
import { storage } from '@/utils/storage';

const API_URL = process.env.EXPO_PUBLIC_API_URL || 'https://rfid-new.clickoapps.com';

// Global auth state listeners
let authStateListeners: Array<() => void> = [];

class ApiClient {
  private client: AxiosInstance;

  constructor() {
    this.client = axios.create({
      baseURL: `${API_URL}/api`,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
    });

    this.setupInterceptors();
  }

  // Add listener for auth state changes
  onAuthStateChange(listener: () => void) {
    authStateListeners.push(listener);
    return () => {
      authStateListeners = authStateListeners.filter(l => l !== listener);
    };
  }

  private notifyAuthStateChange() {
    authStateListeners.forEach(listener => listener());
  }

  private setupInterceptors() {
    this.client.interceptors.request.use(
      async (config) => {
        const token = await storage.getToken();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    this.client.interceptors.response.use(
      (response) => {
        return response.data;
      },
      async (error: AxiosError) => {
        if (error.response?.status === 401) {
          await storage.clearAll();
          // Notify listeners that auth state changed (user logged out)
          this.notifyAuthStateChange();
        }

        const errorMessage = this.getErrorMessage(error);
        return Promise.reject(new Error(errorMessage));
      }
    );
  }

  private getErrorMessage(error: AxiosError): string {
    if (error.response) {
      const data: any = error.response.data;
      return data?.message || data?.error || 'An error occurred';
    } else if (error.request) {
      return 'Network error. Please check your connection.';
    }
    return error.message || 'An unexpected error occurred';
  }

  public getClient(): AxiosInstance {
    return this.client;
  }
}

// Export both the ApiClient instance and the axios client
export const api = new ApiClient();
export const apiClient = api.getClient();
export default apiClient;
