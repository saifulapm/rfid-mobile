import { NativeModules, NativeEventEmitter, EmitterSubscription, Platform } from 'react-native';

const { HopelandRFID } = NativeModules;

// Only check for module availability on Android
if (Platform.OS === 'android' && !HopelandRFID) {
  console.warn(
    'HopelandRFID native module is not available. This is expected in development mode. The module will be available after a fresh build.'
  );
}

const eventEmitter = HopelandRFID ? new NativeEventEmitter(HopelandRFID) : null;

// ===============================================
// Type Definitions
// ===============================================

export interface TagReadEvent {
  epc: string;
  tid?: string;
  rssi: number;
  antenna: number;
  timestamp: number;
  sessionId?: string;
}

export interface ScanCompleteEvent {
  totalTags: number;
}

export interface ReaderStatus {
  connected: boolean;
  scanning: boolean;
  reading: boolean;
  sessionId?: string;
  tagCount: number;
  version?: string;
}

// ===============================================
// Hopeland RFID Module Interface
// ===============================================

export const hopelandRFID = {
  /**
   * Connect to the UHF RFID Reader
   * @returns Promise<boolean> - true if connected successfully
   */
  connect: (): Promise<boolean> => {
    if (!HopelandRFID) {
      return Promise.reject(new Error('Native module not available'));
    }
    return HopelandRFID.connect();
  },

  /**
   * Disconnect from the UHF RFID Reader
   */
  disconnect: (): Promise<void> => {
    if (!HopelandRFID) {
      return Promise.resolve();
    }
    return HopelandRFID.disconnect();
  },

  /**
   * Start RFID scan session (via touch screen button)
   * @param sessionId - Unique session identifier (e.g., "SCAN-20251211-123456-ABCD")
   * @returns Promise<string> - Returns the session ID
   */
  startScan: (sessionId: string): Promise<string> => {
    if (!HopelandRFID) {
      return Promise.reject(new Error('Native module not available'));
    }
    return HopelandRFID.startScan(sessionId);
  },

  /**
   * Stop RFID scan session (via touch screen button)
   * @returns Promise<number> - Number of unique tags scanned
   */
  stopScan: (): Promise<number> => {
    if (!HopelandRFID) {
      return Promise.resolve(0);
    }
    return HopelandRFID.stopScan();
  },

  /**
   * Start reading tags (triggered automatically by hardware trigger button)
   * Note: This is called automatically by the trigger button hardware
   * @returns Promise<boolean>
   */
  startReading: (): Promise<boolean> => {
    if (!HopelandRFID) {
      return Promise.resolve(false);
    }
    return HopelandRFID.startReading();
  },

  /**
   * Stop reading tags (triggered automatically by hardware trigger button)
   * Note: This is called automatically by the trigger button hardware
   * @returns Promise<boolean>
   */
  stopReading: (): Promise<boolean> => {
    if (!HopelandRFID) {
      return Promise.resolve(false);
    }
    return HopelandRFID.stopReading();
  },

  /**
   * Get current reader status
   * @returns Promise<ReaderStatus> - Current reader state
   */
  getReaderStatus: (): Promise<ReaderStatus> => {
    if (!HopelandRFID) {
      return Promise.resolve({
        connected: false,
        scanning: false,
        reading: false,
        tagCount: 0,
      });
    }
    return HopelandRFID.getReaderStatus();
  },

  // ===============================================
  // Event Listeners
  // ===============================================

  /**
   * Listen for tag read events
   * @param callback - Function to call when a tag is read
   * @returns EmitterSubscription - Subscription object (call .remove() to unsubscribe)
   */
  onTagRead: (callback: (event: TagReadEvent) => void): EmitterSubscription | null => {
    if (!eventEmitter) {
      console.warn('Event emitter not available');
      return null;
    }
    return eventEmitter.addListener('onTagRead', callback);
  },

  /**
   * Listen for scan complete events
   * @param callback - Function to call when scan completes
   * @returns EmitterSubscription - Subscription object (call .remove() to unsubscribe)
   */
  onScanComplete: (callback: (event: ScanCompleteEvent) => void): EmitterSubscription | null => {
    if (!eventEmitter) {
      console.warn('Event emitter not available');
      return null;
    }
    return eventEmitter.addListener('onScanComplete', callback);
  },

  /**
   * Listen for error events
   * @param callback - Function to call on error
   * @returns EmitterSubscription - Subscription object (call .remove() to unsubscribe)
   */
  onError: (callback: (error: Error) => void): EmitterSubscription | null => {
    if (!eventEmitter) {
      console.warn('Event emitter not available');
      return null;
    }
    return eventEmitter.addListener('onError', callback);
  },
};

export default hopelandRFID;
