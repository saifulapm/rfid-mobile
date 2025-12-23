# RFID Settings SDK Integration Guide

## Current Status

✅ **UI Complete** - RFID Settings screen is fully functional
✅ **Storage Working** - Settings are saved to AsyncStorage
❌ **SDK Integration** - Not yet connected to native RFID module

## What's Implemented

The RFID Settings screen allows users to configure:
1. **Power** (0-33 dBm) - Default: 25
2. **Frequency** (US/EU/China/Korea/Japan) - Default: US
3. **Tag Type** (6C/6B) - Default: 6C (EPC Gen2)
4. **Auto-save** (Toggle) - Default: On

These settings are saved to AsyncStorage but **not yet applied to the scanner**.

## How to Integrate with SDK

### Step 1: Add Native Module Methods

Add these methods to `HopelandRFIDModule.kt`:

```kotlin
@ReactMethod
fun setPower(power: Int, promise: Promise) {
    try {
        val antCount = 1 // or 2 for dual antenna
        val result = UHFReader._Config.SetANTPowerParam(antCount, power)
        if (result == 0) {
            promise.resolve(true)
        } else {
            promise.reject("SET_POWER_FAILED", "Failed to set power: $result")
        }
    } catch (e: Exception) {
        promise.reject("SET_POWER_ERROR", e.message)
    }
}

@ReactMethod
fun getPower(promise: Promise) {
    try {
        val power = UHFReader._Config.GetANTPowerParam()
        if (power != -1) {
            promise.resolve(power)
        } else {
            promise.reject("GET_POWER_FAILED", "Failed to get power")
        }
    } catch (e: Exception) {
        promise.reject("GET_POWER_ERROR", e.message)
    }
}

@ReactMethod
fun setFrequency(frequencyIndex: Int, promise: Promise) {
    try {
        val result = UHFReader._Config.SetFrequency(frequencyIndex)
        if (result == 0) {
            promise.resolve(true)
        } else {
            promise.reject("SET_FREQ_FAILED", "Failed to set frequency: $result")
        }
    } catch (e: Exception) {
        promise.reject("SET_FREQ_ERROR", e.message)
    }
}

@ReactMethod
fun getFrequency(promise: Promise) {
    try {
        val frequency = UHFReader._Config.GetFrequency()
        promise.resolve(frequency)
    } catch (e: Exception) {
        promise.reject("GET_FREQ_ERROR", e.message)
    }
}

@ReactMethod
fun setTagType(tagType: String, promise: Promise) {
    try {
        PublicData._IsCommand6Cor6B = tagType
        promise.resolve(true)
    } catch (e: Exception) {
        promise.reject("SET_TAG_TYPE_ERROR", e.message)
    }
}
```

### Step 2: Update Scan Screen

In `app/(tabs)/scan.tsx`, apply settings when connecting to reader:

```typescript
import { applyRFIDSettings } from '@/utils/rfid-settings';

const connectReader = async () => {
  setConnectingReader(true);
  try {
    const connected = await hopelandRFID.connect();
    setReaderConnected(connected);

    if (connected) {
      // Apply saved settings after connection
      const applied = await applyRFIDSettings();
      if (!applied) {
        console.warn("Failed to apply RFID settings, using defaults");
      }
    }
  } catch (error) {
    console.error("Failed to connect to RFID reader:", error);
    setReaderConnected(false);
  } finally {
    setConnectingReader(false);
  }
};
```

### Step 3: Update Settings Screen

In `app/rfid-settings.tsx`, verify settings after saving:

```typescript
import { applyRFIDSettings, getCurrentSettings } from '@/utils/rfid-settings';

const saveSettings = async () => {
  setIsSaving(true);
  try {
    await AsyncStorage.setItem('rfid_settings', JSON.stringify(settings));

    // Apply to hardware if connected
    try {
      await applyRFIDSettings();
      Alert.alert('Success', 'RFID settings saved and applied', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    } catch (error) {
      Alert.alert('Partial Success',
        'Settings saved but could not apply to scanner. Connect to scanner and try again.', [
        { text: 'OK', onPress: () => router.back() }
      ]);
    }
  } catch (error) {
    console.error('Error saving RFID settings:', error);
    Alert.alert('Error', 'Failed to save settings. Please try again.');
  } finally {
    setIsSaving(false);
  }
};
```

## SDK Methods Reference

Based on `ConfigActivity.java` analysis:

### Power Control
```java
// Get current power
int power = UHFReader._Config.GetANTPowerParam();

// Set power (0-33 dBm)
int result = UHFReader._Config.SetANTPowerParam(antCount, power);
// antCount: 1 = single antenna, 2 = dual antenna
// Returns: 0 = success, other = error
```

### Frequency Control
```java
// Get current frequency
int freqIndex = UHFReader._Config.GetFrequency();

// Set frequency
int result = UHFReader._Config.SetFrequency(frequencyIndex);
// frequencyIndex: 0=US, 1=EU, 2=China, 3=Korea, 4=Japan
// Returns: 0 = success, other = error
```

### Tag Type
```java
// Set tag type
PublicData._IsCommand6Cor6B = "6C"; // or "6B"
```

### Restore Factory Defaults
```java
int result = UHFReader._Config.SetReaderRestoreFactory();
```

## Testing Checklist

After implementing SDK integration:

- [ ] Test power setting (0-33 range)
- [ ] Verify power persists after app restart
- [ ] Test frequency switching (all 5 regions)
- [ ] Verify tag type changes (6C vs 6B)
- [ ] Test settings applied on scanner connect
- [ ] Test settings work after disconnect/reconnect
- [ ] Verify restore defaults functionality
- [ ] Test error handling (invalid values)
- [ ] Check settings persist across app restarts
- [ ] Verify concurrent setting changes

## Error Handling

The SDK may return errors for:
- Invalid power values (outside 0-33 range)
- Invalid frequency index (outside 0-4 range)
- Scanner not connected
- Scanner hardware errors

Always handle these gracefully and show user-friendly messages.

## Auto-save Feature

The auto-save toggle is for automatically saving scan results locally. This is separate from the SDK settings and would be used in the scan logic:

```typescript
const settings = await getRFIDSettings();

if (settings.autoSave) {
  // Save scan results to local storage
  await AsyncStorage.setItem(`scan_${sessionId}`, JSON.stringify(results));
}
```

## Summary

**Current State:**
- ✅ UI fully functional
- ✅ Settings saved to AsyncStorage
- ❌ Not connected to RFID SDK

**To Complete Integration:**
1. Add 5 methods to `HopelandRFIDModule.kt`
2. Update scan screen to call `applyRFIDSettings()` on connect
3. Update settings screen to apply settings after save
4. Test thoroughly with actual RFID hardware

**Estimated Time:** 1-2 hours to implement and test
