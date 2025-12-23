import apiClient from './api';

export interface WorkOrder {
  wo_id: string;
  work_type: string;
  priority: 'high' | 'medium' | 'low';
  status: 'open' | 'in_progress' | 'completed' | 'cancelled';
  description: string;
  scheduled_date?: string;
  vehicle?: {
    vehicle_id: string;
    license_plate: string;
  } | null;
  depot?: {
    depot_id: string;
    depot_name: string;
  } | null;
}

export interface WorkOrderDetail extends WorkOrder {
  estimated_duration?: number;
  vehicle: {
    vehicle_id: string;
    license_plate: string;
    vehicle_type: string;
  };
  technician?: {
    id: number;
    name: string;
  };
  started_at?: string;
  completed_at?: string;
  labor_hours?: number;
  parts_cost?: number;
  completion_notes?: string;
}

export interface WorkOrderFilters {
  technician_id?: number;
  status?: string;
  priority?: string;
  depot_id?: string;
  per_page?: number;
}

export interface CompleteWorkOrderData {
  labor_hours: number;
  parts_cost?: number;
  completion_notes: string;
}

export const workOrderService = {
  async getWorkOrders(filters?: WorkOrderFilters) {
    const response: any = await apiClient.get('/mobile/v1/work-orders', {
      params: filters,
    });
    return {
      data: response.data || [],
      pagination: response.pagination,
    };
  },

  async getWorkOrder(woId: string): Promise<WorkOrderDetail> {
    const response: any = await apiClient.get(`/mobile/v1/work-orders/${woId}`);
    return response;
  },

  async startWorkOrder(woId: string) {
    const response: any = await apiClient.post(`/mobile/v1/work-orders/${woId}/start`);
    return response;
  },

  async completeWorkOrder(woId: string, data: CompleteWorkOrderData) {
    const response: any = await apiClient.post(`/mobile/v1/work-orders/${woId}/complete`, data);
    return response;
  },

  async cancelWorkOrder(woId: string, reason: string) {
    const response: any = await apiClient.post(`/mobile/v1/work-orders/${woId}/cancel`, {
      cancellation_reason: reason,
    });
    return response;
  },

  async updateWorkOrder(woId: string, data: Partial<WorkOrder>) {
    const response: any = await apiClient.put(`/mobile/v1/work-orders/${woId}`, data);
    return response;
  },
};
