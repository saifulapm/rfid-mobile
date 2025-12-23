import apiClient from './api';

export interface Notification {
  notification_id: number;
  severity: 'critical' | 'high' | 'medium' | 'low';
  title: string;
  message: string;
  status: 'new' | 'acknowledged' | 'resolved';
  alert_type?: string;
  vehicle?: {
    vehicle_id: string;
    license_plate: string;
  };
  depot?: {
    depot_id: string;
    depot_name: string;
  };
  created_at: string;
  acknowledged_at?: string;
}

export interface NotificationDetail extends Notification {
  vehicle?: {
    vehicle_id: string;
    license_plate: string;
    vehicle_type: string;
  };
  acknowledged_by?: number;
  resolved_at?: string;
  resolved_by?: number;
  resolution_notes?: string;
}

export interface NotificationFilters {
  status?: string;
  severity?: string;
  depot_id?: string;
  vehicle_id?: string;
  per_page?: number;
}

export interface NotificationStats {
  total: number;
  new: number;
  acknowledged: number;
  resolved: number;
  by_severity: {
    critical: number;
    high: number;
    medium: number;
    low: number;
  };
}

export const notificationService = {
  async getNotifications(filters?: NotificationFilters) {
    const response: any = await apiClient.get('/mobile/v1/notifications', {
      params: filters,
    });
    return {
      unread_count: response.unread_count || 0,
      data: response.data || [],
      pagination: response.pagination,
    };
  },

  async getNotification(notificationId: number): Promise<NotificationDetail> {
    const response: any = await apiClient.get(`/mobile/v1/notifications/${notificationId}`);
    return response;
  },

  async getStats(depotId?: string): Promise<NotificationStats> {
    const response: any = await apiClient.get('/mobile/v1/notifications/stats', {
      params: depotId ? { depot_id: depotId } : undefined,
    });
    return response;
  },

  async acknowledge(notificationId: number) {
    const response: any = await apiClient.post(`/mobile/v1/notifications/${notificationId}/acknowledge`);
    return response;
  },

  async resolve(notificationId: number, resolutionNotes: string) {
    const response: any = await apiClient.post(`/mobile/v1/notifications/${notificationId}/resolve`, {
      resolution_notes: resolutionNotes,
    });
    return response;
  },
};
