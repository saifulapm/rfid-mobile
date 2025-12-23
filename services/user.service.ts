import apiClient from './api';

export interface UserProfile {
  id: number;
  name: string;
  email: string;
  role: string;
  depot: string;
  avatar?: string;
  phone?: string;
}

export interface UserStats {
  scansCompleted: number;
  successRate: string;
  workOrdersCompleted: number;
  exceptionsFound: number;
}

export const userService = {
  async getProfile(): Promise<UserProfile> {
    const response: any = await apiClient.get('/user/profile');
    return response.data;
  },

  async getStats(): Promise<UserStats> {
    const response: any = await apiClient.get('/user/stats');
    return response.data;
  },

  async updateProfile(data: Partial<UserProfile>): Promise<UserProfile> {
    const response: any = await apiClient.patch('/user/profile', data);
    return response.data;
  },
};
