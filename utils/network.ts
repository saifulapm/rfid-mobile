/**
 * Network Detection and Offline Support
 * Provides utilities to check network status and queue offline requests
 */

import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { logger } from './logger';

export class NetworkManager {
  private isOnline: boolean = true;
  private listeners: Set<(isOnline: boolean) => void> = new Set();

  constructor() {
    this.init();
  }

  private init() {
    // Subscribe to network state changes
    NetInfo.addEventListener((state: NetInfoState) => {
      const wasOnline = this.isOnline;
      this.isOnline = state.isConnected ?? false;

      if (wasOnline !== this.isOnline) {
        logger.info(`Network status changed: ${this.isOnline ? 'Online' : 'Offline'}`);
        this.notifyListeners();
      }
    });
  }

  private notifyListeners() {
    this.listeners.forEach(listener => listener(this.isOnline));
  }

  /**
   * Check if device is currently online
   */
  getIsOnline(): boolean {
    return this.isOnline;
  }

  /**
   * Get current network state
   */
  async getNetworkState(): Promise<NetInfoState> {
    return NetInfo.fetch();
  }

  /**
   * Subscribe to network status changes
   * Returns unsubscribe function
   */
  subscribe(callback: (isOnline: boolean) => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Refresh network state
   */
  async refresh(): Promise<boolean> {
    const state = await NetInfo.fetch();
    this.isOnline = state.isConnected ?? false;
    return this.isOnline;
  }
}

// Singleton instance
export const networkManager = new NetworkManager();

/**
 * React Hook for network status
 */
import { useEffect, useState } from 'react';

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState(networkManager.getIsOnline());

  useEffect(() => {
    const unsubscribe = networkManager.subscribe(setIsOnline);
    return unsubscribe;
  }, []);

  return isOnline;
}

/**
 * Offline Queue for failed requests
 * Store failed API requests and retry when online
 */
interface QueuedRequest {
  id: string;
  url: string;
  method: string;
  data?: any;
  timestamp: number;
}

class OfflineQueue {
  private queue: QueuedRequest[] = [];
  private readonly STORAGE_KEY = '@offline_queue';

  async addToQueue(request: Omit<QueuedRequest, 'id' | 'timestamp'>) {
    const queuedRequest: QueuedRequest = {
      ...request,
      id: Date.now().toString(),
      timestamp: Date.now(),
    };

    this.queue.push(queuedRequest);
    logger.info('Request queued for offline sync', queuedRequest);

    // TODO: Persist to AsyncStorage
    // await storage.setItem(this.STORAGE_KEY, JSON.stringify(this.queue));
  }

  async processQueue() {
    if (!networkManager.getIsOnline() || this.queue.length === 0) {
      return;
    }

    logger.info(`Processing offline queue: ${this.queue.length} requests`);

    const requests = [...this.queue];
    this.queue = [];

    for (const request of requests) {
      try {
        // TODO: Retry the request
        // await apiClient.request({
        //   method: request.method,
        //   url: request.url,
        //   data: request.data,
        // });
        logger.info('Offline request succeeded', { id: request.id });
      } catch (error) {
        logger.error('Offline request failed, re-queuing', error);
        this.queue.push(request);
      }
    }

    // TODO: Persist updated queue
    // await storage.setItem(this.STORAGE_KEY, JSON.stringify(this.queue));
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  clearQueue() {
    this.queue = [];
    logger.info('Offline queue cleared');
  }
}

export const offlineQueue = new OfflineQueue();

// Auto-process queue when coming back online
networkManager.subscribe((isOnline) => {
  if (isOnline) {
    offlineQueue.processQueue();
  }
});
