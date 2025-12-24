import apiClient from './api';

export interface StartScanSessionData {
  vehicle_id: string;
  depot_id: string;
  reader_id?: string;
  scan_type?: 'entry' | 'exit' | 'inspection' | 'maintenance' | 'routine';
  weather_conditions?: string;
  ambient_temperature?: number;
}

export interface ScanSession {
  session_id: string;
  vehicle: {
    vehicle_id: string;
    license_plate: string;
    expected_tire_count: number;
  };
  expected_positions?: {
    position_code: string;
    axle_type: string;
    axle_number: number;
    side: string;
    dual_position?: string;
    is_dual: boolean;
    display_order: number;
  }[];
  start_time: string;
  sync_status: string;
}

export interface TagRead {
  epc: string;
  tid?: string;
  rssi?: number;
  antenna?: number;
  timestamp?: number;
  position_code?: string;
  temperature_celsius?: number;
  pressure_kpa?: number;
}

export interface ScanSessionDetail {
  session_id: string;
  vehicle: {
    vehicle_id: string;
    license_plate: string;
  };
  depot: {
    depot_id: string;
    depot_name: string;
  };
  scan_type: string;
  start_time: string;
  end_time?: string;
  expected_tire_count: number;
  actual_read_count: number;
  read_success_rate: number;
  scan_duration_seconds?: number;
  sync_status: string;
  sync_time?: string;
  tag_reads_count: number;
  exceptions_count: number;
  alerts_count?: number;
}

export interface CompleteScanResponse {
  session_id: string;
  status: string;
  sync_status: string;
  sync_time?: string;
  metrics: {
    expected_tire_count: number;
    actual_read_count: number;
    read_success_rate: number;
    scan_duration_seconds: number;
    confidence_level: string;
  };
  exceptions?: {
    exception_id: number;
    exception_type: string;
    position_code: string;
    expected_epc?: string;
    actual_epc?: string;
    confidence_level: string;
    confidence_score: number;
    alert_status: string;
  }[];
  alerts?: {
    notification_id: number;
    severity: string;
    title: string;
    message: string;
    status: string;
  }[];
  work_orders?: {
    wo_id: string;
    work_type: string;
    priority: string;
    status: string;
    description: string;
  }[];
}

export interface ScanSessionFilters {
  vehicle_id?: string;
  depot_id?: string;
  scan_type?: string;
  start_date?: string;
  end_date?: string;
  success_rate_min?: number;
  completed?: boolean;
  per_page?: number;
}

export const scanService = {
  async getScanSessions(filters?: ScanSessionFilters) {
    const response: any = await apiClient.get('/mobile/v1/scan-sessions', {
      params: filters,
    });
    return {
      data: response.data || [],
      pagination: response.pagination,
    };
  },

  async startScanSession(data: StartScanSessionData): Promise<ScanSession> {
    const response: any = await apiClient.post('/mobile/v1/scan-sessions', data);
    return response;
  },

  async submitTagReads(sessionId: string, tags: TagRead[]) {
    const response: any = await apiClient.post(`/mobile/v1/scan-sessions/${sessionId}/tag-reads`, {
      tags,
    });
    return response;
  },

  async getScanSession(sessionId: string): Promise<ScanSessionDetail> {
    const response: any = await apiClient.get(`/mobile/v1/scan-sessions/${sessionId}`);
    return response;
  },

  async completeScanSession(sessionId: string): Promise<CompleteScanResponse> {
    const response: any = await apiClient.post(`/mobile/v1/scan-sessions/${sessionId}/complete`);
    return response;
  },

  async getExceptions(sessionId: string) {
    const response: any = await apiClient.get(`/mobile/v1/scan-sessions/${sessionId}/exceptions`);
    return response;
  },

  async getAlerts(sessionId: string) {
    const response: any = await apiClient.get(`/mobile/v1/scan-sessions/${sessionId}/alerts`);
    return response;
  },
};
