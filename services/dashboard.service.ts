import apiClient from './api';

export interface DashboardStats {
  active_vehicles: number;
  scan_success_rate: string;
  exceptions_today: number;
  work_orders_pending: number;
  work_orders_total: number;
}

export interface RecentActivity {
  id: string;
  type: string;
  icon: string;
  color: string;
  title: string;
  description: string;
  time: string;
  created_at: string;
}

export interface DashboardAlert {
  notification_id: number;
  severity: string;
  title: string;
  description: string;
  created_at: string;
}

export interface UserStats {
  scans_completed: number;
  success_rate: string;
  work_orders_completed: number;
  exceptions_found: number;
  total_vehicles_scanned: number;
}

export const dashboardService = {
  async getStats(): Promise<DashboardStats> {
    const response: any = await apiClient.get('/mobile/v1/dashboard/stats');
    return response;
  },

  async getRecentActivity(limit: number = 4): Promise<RecentActivity[]> {
    const response: any = await apiClient.get('/mobile/v1/dashboard/recent-activity', {
      params: { limit },
    });
    return response.data || [];
  },

  async getAlerts(): Promise<DashboardAlert[]> {
    const response: any = await apiClient.get('/mobile/v1/dashboard/alerts');
    return response.data || [];
  },

  async getUserStats(): Promise<UserStats> {
    const response: any = await apiClient.get('/mobile/v1/auth/user/stats');
    return response;
  },
};
