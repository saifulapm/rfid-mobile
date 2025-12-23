import apiClient from './api';

export interface Vehicle {
  vehicle_id: string;
  license_plate: string;
  vehicle_type: string;
  make?: string;
  model?: string;
  year?: number;
  expected_tire_count: number;
  status: string;
  depot?: {
    depot_id: string;
    depot_name: string;
  };
  template?: {
    template_id: number;
    template_name: string;
    total_tire_count: number;
  };
}

export interface VehicleDetail extends Vehicle {
  positions?: {
    position_code: string;
    axle_type: string;
    axle_number: number;
    side: string;
    dual_position?: string;
    is_dual: boolean;
    display_order: number;
  }[];
  current_tires?: {
    position_code: string;
    tire_id: string;
    epc: string;
    sku: string;
    installed_at: string;
  }[];
}

export interface ScanHistory {
  session_id: string;
  scan_type: string;
  start_time: string;
  end_time: string | null;
  expected_tire_count: number;
  actual_read_count: number;
  read_success_rate: number;
  depot?: {
    depot_id: string;
    depot_name: string;
  };
}

export interface VehicleWorkOrder {
  wo_id: string;
  work_type: string;
  priority: string;
  status: string;
  description: string;
  scheduled_date?: string;
  technician_id?: number;
}

export interface VehicleFilters {
  depot_id?: string;
  status?: string;
  search?: string;
  per_page?: number;
}

export const vehicleService = {
  async getVehicles(filters?: VehicleFilters) {
    const response: any = await apiClient.get('/mobile/v1/vehicles', {
      params: filters,
    });
    return {
      data: response.data || [],
      pagination: response.pagination,
    };
  },

  async getVehicle(vehicleId: string): Promise<VehicleDetail> {
    const response: any = await apiClient.get(`/mobile/v1/vehicles/${vehicleId}`);
    return response;
  },

  async getScanHistory(vehicleId: string, perPage: number = 20) {
    const response: any = await apiClient.get(`/mobile/v1/vehicles/${vehicleId}/scan-history`, {
      params: { per_page: perPage },
    });
    return {
      vehicle_id: response.vehicle_id,
      license_plate: response.license_plate,
      sessions: response.sessions || [],
      pagination: response.pagination,
    };
  },

  async getWorkOrders(vehicleId: string): Promise<VehicleWorkOrder[]> {
    const response: any = await apiClient.get(`/mobile/v1/vehicles/${vehicleId}/work-orders`);
    return response.work_orders || [];
  },

  async getLockStatus(vehicleId: string) {
    const response: any = await apiClient.get(`/mobile/v1/vehicles/${vehicleId}/lock-status`);
    return response;
  },
};
