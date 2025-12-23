import AsyncStorage from '@react-native-async-storage/async-storage';
import { NativeModules } from 'react-native';

const { HopelandRFID } = NativeModules;

export interface RFIDSettings {
  power: number;
  frequency: number;
  tagType: '6C' | '6B';
}

const DEFAULT_SETTINGS: RFIDSettings = {
  power: 25,
  frequency: 0,
  tagType: '6C',
};

const SETTINGS_KEY = 'rfid_settings';

/**
 * Get RFID settings from AsyncStorage
 */
export async function getRFIDSettings(): Promise<RFIDSettings> {
  try {
    const saved = await AsyncStorage.getItem(SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      // Filter out legacy fields and return only valid settings
      return {
        power: parsed.power ?? DEFAULT_SETTINGS.power,
        frequency: parsed.frequency ?? DEFAULT_SETTINGS.frequency,
        tagType: parsed.tagType ?? DEFAULT_SETTINGS.tagType,
      };
    }
    return DEFAULT_SETTINGS;
  } catch (error) {
    console.error('Error loading RFID settings:', error);
    return DEFAULT_SETTINGS;
  }
}

/**
 * Save RFID settings to AsyncStorage
 */
export async function saveRFIDSettings(settings: RFIDSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (error) {
    console.error('Error saving RFID settings:', error);
    throw error;
  }
}

/**
 * Apply RFID settings to the scanner hardware
 * Call this after connecting to the RFID reader
 */
export async function applyRFIDSettings(): Promise<boolean> {
  try {
    const settings = await getRFIDSettings();

    console.log('Applying RFID settings:', settings);

    // Apply all settings at once using the native module
    await HopelandRFID.applySettings(
      settings.power,
      settings.frequency,
      settings.tagType
    );

    console.log('✓ RFID settings applied successfully');
    return true;
  } catch (error: any) {
    console.error('✗ Error applying RFID settings:', error.message || error);
    return false;
  }
}

/**
 * Get current settings from the scanner hardware
 */
export async function getCurrentSettings(): Promise<Partial<RFIDSettings>> {
  try {
    const power = await HopelandRFID.getPower();
    const frequency = await HopelandRFID.getFrequency();

    return {
      power: power ?? DEFAULT_SETTINGS.power,
      frequency: frequency ?? DEFAULT_SETTINGS.frequency,
    };
  } catch (error) {
    console.error('Error getting current RFID settings:', error);
    return {};
  }
}
