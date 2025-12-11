# Native RFID Implementation Guide

## Overview

This React Native application integrates the Hopeland RFID SDK for direct hardware communication with UHF RFID readers on Android devices. The implementation uses a native Kotlin module that bridges React Native JavaScript with the native Hopeland UHFReader SDK.

## Architecture

```
React Native (JavaScript/TypeScript)
         ↓
native/HopelandRFID.ts (TypeScript Interface)
         ↓
NativeModules Bridge
         ↓
HopelandRFIDModule.kt (Kotlin Native Module)
         ↓
Hopeland UHFReader SDK (Java/Kotlin)
         ↓
UHF RFID Hardware
```

## Key Components

### 1. Native Module (Kotlin)

**Location:** `android/app/src/main/java/com/anonymous/rfidmobile/rfid/HopelandRFIDModule.kt`

**Purpose:** Bridges React Native with Hopeland SDK

**Key Features:**
- Implements `IAsynchronousMessage` interface for SDK callbacks
- Manages reader connection state
- Handles tag scanning with debouncing (200ms)
- Emits events to React Native for real-time tag reads
- Thread-safe tag caching with `ConcurrentHashMap`

**Main Methods:**
```kotlin
@ReactMethod fun connect(promise: Promise)
@ReactMethod fun disconnect(promise: Promise)
@ReactMethod fun startScan(sessionId: String, promise: Promise)
@ReactMethod fun stopScan(promise: Promise)
@ReactMethod fun getReaderStatus(promise: Promise)

// SDK Callback
override fun OutPutEPC(model: EPCModel?)
```

**Event Emitters:**
- `onTagRead` - Emitted when a tag is successfully read
- `onScanComplete` - Emitted when scan session completes
- `onError` - Emitted on reader errors

### 2. Package Registration

**Location:** `android/app/src/main/java/com/anonymous/rfidmobile/rfid/HopelandRFIDPackage.kt`

**Purpose:** Registers the native module with React Native

```kotlin
class HopelandRFIDPackage : ReactPackage {
    override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> {
        return listOf(HopelandRFIDModule(reactContext))
    }
}
```

**Registration in MainApplication.kt:**
```kotlin
import com.anonymous.rfidmobile.rfid.HopelandRFIDPackage

override fun getPackages(): List<ReactPackage> =
    PackageList(this).packages.apply {
        add(HopelandRFIDPackage())
    }
```

### 3. TypeScript Interface

**Location:** `native/HopelandRFID.ts`

**Purpose:** Type-safe JavaScript interface for the native module

**API:**
```typescript
export const hopelandRFID = {
  // Connection
  connect(): Promise<boolean>
  disconnect(): Promise<void>

  // Scanning
  startScan(sessionId: string): Promise<string>
  stopScan(): Promise<number>

  // Status
  getReaderStatus(): Promise<ReaderStatus>

  // Event Listeners
  onTagRead(callback: (event: TagReadEvent) => void): EmitterSubscription | null
  onScanComplete(callback: (event: ScanCompleteEvent) => void): EmitterSubscription | null
  onError(callback: (error: Error) => void): EmitterSubscription | null
}
```

**Type Definitions:**
```typescript
interface TagReadEvent {
  epc: string;           // Tag EPC code
  tid?: string;          // Tag TID (optional)
  rssi: number;          // Signal strength in dBm
  antenna: number;       // Antenna number (1-4)
  timestamp: number;     // Unix timestamp in ms
  sessionId?: string;    // Scan session ID
}

interface ReaderStatus {
  connected: boolean;
  scanning: boolean;
  sessionId?: string;
  tagCount: number;
}
```

### 4. React Component Integration

**Location:** `app/(tabs)/scan.tsx`

**Key Implementation Details:**

**Connection Management:**
```typescript
useEffect(() => {
  let tagSubscription: any = null;
  let errorSubscription: any = null;

  const connectReader = async () => {
    try {
      const connected = await hopelandRFID.connect();
      setReaderConnected(connected);
    } catch (error) {
      console.error("Failed to connect:", error);
      setReaderConnected(false);
    }
  };

  // Setup event listeners
  tagSubscription = hopelandRFID.onTagRead((event: TagReadEvent) => {
    // Handle tag read
  });

  errorSubscription = hopelandRFID.onError((error: Error) => {
    // Handle errors
  });

  connectReader();

  return () => {
    tagSubscription?.remove();
    errorSubscription?.remove();
    hopelandRFID.disconnect().catch(console.error);
  };
}, []);
```

**Scanning Flow:**
```typescript
const startScan = async () => {
  const sessionId = `SCAN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  await hopelandRFID.startScan(sessionId);
  setScanning(true);
};

const stopScan = async () => {
  const tagCount = await hopelandRFID.stopScan();
  setScanning(false);
};
```

## Hopeland SDK Integration

### SDK Files

**JAR/AAR Libraries:**
- `pdasdk_v3.45_20250317.jar` (511KB)
- `DeviceAPI_ver20240904.aar` (52KB)
- `BarcodeAPI_ver20250208_Mtk.aar` (527KB)

**Native Libraries (.so):**
- ARM v7: `libcepri_dev.so`, `libSDL.so`, `libbarcodereader44.so`, `libpda.so`, `libIAL.so`
- ARM64: Same libraries for 64-bit architecture

**Location:**
- JARs/AARs: `android/app/libs/`
- Native libs: `android/app/src/main/jniLibs/{armeabi-v7a,arm64-v8a}/`

### SDK Configuration

**build.gradle:**
```gradle
dependencies {
    // Hopeland RFID SDK dependencies
    implementation files('libs/pdasdk_v3.45_20250317.jar')
    implementation files('libs/DeviceAPI_ver20240904.aar')
    implementation files('libs/BarcodeAPI_ver20250208_Mtk.aar')
}

android {
    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = '17'
    }
}
```

### UHFReader SDK API Usage

**Connect to Reader:**
```kotlin
val uhfReader = UHFReader.getUHFInstance()
val result = uhfReader.OpenConnect(this) // 'this' implements IAsynchronousMessage
```

**Start Inventory Scan:**
```kotlin
// Stop any previous scan
UHFReader._Config.Stop()

// Configure tag update parameters
UHFReader._Config.SetTagUpdateParam(0, 0) // Report all tags

// Start inventory (antenna 1, 1 read cycle)
val result = UHFReader._Tag6C.GetEPC(1, 1)
```

**Receive Tags (Callback):**
```kotlin
override fun OutPutEPC(model: EPCModel?) {
    if (model == null) return

    val epc = model._EPC        // EPC code
    val tid = model._TID        // TID
    val rssi = model._RSSI      // Signal strength (String)

    // Process tag...
}
```

**Stop Scan:**
```kotlin
UHFReader._Config.Stop()
```

**Disconnect:**
```kotlin
UHFReader.getUHFInstance().CloseConnect()
```

## Tag Debouncing

To prevent duplicate tag reads, the native module implements debouncing:

```kotlin
private val lastTagReads = ConcurrentHashMap<String, Long>()
private val debounceMs = 200L

override fun OutPutEPC(model: EPCModel?) {
    val epc = model._EPC ?: return
    val now = System.currentTimeMillis()

    // Check if tag was read recently
    val lastRead = lastTagReads[epc]
    if (lastRead != null && (now - lastRead) < debounceMs) {
        return // Ignore duplicate
    }

    lastTagReads[epc] = now
    // Emit to React Native...
}
```

## Session Management

Each scan session has a unique ID for tracking:

```typescript
const sessionId = `SCAN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
// Example: "SCAN-1702456789123-a3f9k2x"
```

Tags include the session ID in their event data, allowing correlation of tags to specific scan sessions.

## Tag-to-Tire Position Mapping

**Current Implementation (Placeholder):**
```typescript
const mapEpcToTireId = (epc: string): number | null => {
  // Extract last 2 digits of EPC as tire ID
  const match = epc.match(/(\d{2})$/);
  if (match) {
    const id = parseInt(match[1], 10);
    if (id >= 1 && id <= 22) return id;
  }
  return null;
};
```

**Production Implementation (Recommended):**
```typescript
const mapEpcToTireId = async (epc: string): Promise<number | null> => {
  try {
    const response = await fetch(`${API_URL}/api/tires/lookup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        epc,
        vehicle_id: currentVehicleId
      }),
    });
    const data = await response.json();
    return data.tire_position; // 1-22
  } catch (error) {
    console.error('Failed to map EPC:', error);
    return null;
  }
};
```

## Building the Application

### Development Build (Debug APK)

```bash
cd android
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
export PATH="$JAVA_HOME/bin:$PATH"
./gradlew assembleDebug
```

Output: `android/app/build/outputs/apk/debug/app-debug.apk`

### Production Build (Release APK)

```bash
cd android
export JAVA_HOME=/opt/homebrew/opt/openjdk@17
export PATH="$JAVA_HOME/bin:$PATH"
./gradlew assembleRelease
```

Output: `android/app/build/outputs/apk/release/app-release.apk`

**Note:** Release builds require proper signing configuration for production deployment.

### JavaScript Bundle Export

```bash
npx expo export --platform android --output-dir dist
```

This creates a standalone JavaScript bundle that's included in release APKs.

## Configuration

### Minimum SDK Version

**Requirement:** Android API Level 26 (Android 8.0)

**Configuration:**
1. `app.json`:
```json
{
  "expo": {
    "plugins": [
      ["expo-build-properties", {
        "android": {
          "minSdkVersion": 26
        }
      }]
    ]
  }
}
```

2. `android/gradle.properties`:
```properties
android.minSdkVersion=26
```

### Java/Kotlin Version

- Java: 17
- Kotlin: 2.1.20
- Kotlin JVM Target: 17

## Troubleshooting

### Native Module Not Available

**Symptoms:** `HopelandRFID native module is not available`

**Solutions:**
1. Ensure APK was built after adding native module
2. Check module is registered in `MainApplication.kt`
3. Verify package name in `HopelandRFIDPackage.kt`
4. Rebuild APK: `cd android && ./gradlew clean assembleRelease`

### Reader Not Connecting

**Symptoms:** Shows "Reader Disconnected" (red dot)

**Solutions:**
1. Check USB connection to handheld device
2. Verify Hopeland RFID service is running on device
3. Restart the application
4. Check device permissions for USB access
5. Review logcat: `adb logcat | grep -i "rfid\|uhf"`

### App Stuck on Launcher Icon

**Symptoms:** App doesn't open, stays on splash screen

**Solutions:**
1. Build release APK (not debug) for standalone installation
2. Check logcat for crash logs: `adb logcat | grep -E "AndroidRuntime|FATAL"`
3. Verify all native libraries are included in APK
4. Ensure JavaScript bundle is properly embedded

### Build Errors

**minSdkVersion Error:**
```
uses-sdk:minSdkVersion 24 cannot be smaller than version 26
```
Solution: Update minSdkVersion to 26 in app.json and gradle.properties

**Java Version Error:**
```
Unsupported class file major version
```
Solution: Set JAVA_HOME to JDK 17

## Performance Considerations

### Tag Read Performance

- **Debounce Interval:** 200ms (prevents duplicate reads)
- **Read Cycle:** 1 cycle per scan (adjustable via `GetEPC(antenna, cycles)`)
- **Tag Cache:** Thread-safe `ConcurrentHashMap` for deduplication

### Memory Management

- Tags are cached during active scan session
- Cache is cleared when starting new scan
- Subscriptions are properly cleaned up in component unmount

### Threading

- SDK callbacks run on background threads
- UI updates are posted to main thread via `Handler(Looper.getMainLooper())`
- React Native events are emitted on main thread

## Testing

### Testing on Physical Device

1. **Build release APK:**
   ```bash
   cd android && ./gradlew assembleRelease
   ```

2. **Install on handheld device:**
   - Transfer APK to device via USB/cloud/email
   - Install from file manager
   - Allow installation from unknown sources if prompted

3. **Test Connection:**
   - Open app
   - Verify green "Reader Connected" indicator
   - If red, check USB and restart app

4. **Test Scanning:**
   - Tap "Start Scan"
   - Hold RFID tags near reader antenna
   - Verify tags appear in real-time
   - Check EPC codes and RSSI values are correct
   - Stop scan and verify tag count

### Debugging

**View Logs on Device:**
```bash
adb logcat | grep -i "HopelandRFID\|UHFReader"
```

**Check Tag Read Events:**
```bash
adb logcat | grep "Tag read:"
```

**Monitor Errors:**
```bash
adb logcat | grep -E "ERROR|FATAL"
```

## API Reference

### HopelandRFIDModule.kt Methods

| Method | Parameters | Returns | Description |
|--------|-----------|---------|-------------|
| `connect()` | - | `Promise<Boolean>` | Connect to UHF reader |
| `disconnect()` | - | `Promise<Void>` | Disconnect from reader |
| `startScan()` | `sessionId: String` | `Promise<String>` | Start inventory scan |
| `stopScan()` | - | `Promise<Number>` | Stop scan, returns tag count |
| `getReaderStatus()` | - | `Promise<ReaderStatus>` | Get current reader state |

### Events

| Event | Payload | Description |
|-------|---------|-------------|
| `onTagRead` | `TagReadEvent` | Tag was successfully read |
| `onScanComplete` | `ScanCompleteEvent` | Scan session completed |
| `onError` | `Error` | Reader error occurred |

### EPCModel Fields

| Field | Type | Description |
|-------|------|-------------|
| `_EPC` | String | Electronic Product Code |
| `_TID` | String | Tag Identifier |
| `_RSSI` | String | Signal strength (dBm) |
| `_TotalCount` | Int | Read count |

## Security Considerations

### Permissions

The app requires no special Android permissions as it uses direct SDK access.

### USB Access

USB connection to RFID reader is managed by the device's system services.

### Data Privacy

- Tag data is processed in-memory
- No data is persisted to device storage by default
- Implement encryption if storing tag data locally
- Use HTTPS for API communication with backend

## Future Enhancements

### Potential Improvements

1. **Advanced Tag Filtering:**
   - Filter by EPC pattern
   - Filter by RSSI threshold
   - Filter by antenna

2. **Multi-Antenna Support:**
   - Scan from multiple antennas simultaneously
   - Antenna-specific configuration

3. **Batch Upload:**
   - Queue tags for batch upload to backend
   - Offline support with local storage
   - Retry logic for failed uploads

4. **Advanced Settings:**
   - Adjustable read power
   - Custom debounce intervals
   - Tag protocol selection (EPC Gen2, ISO 18000-6C, etc.)

5. **Analytics:**
   - Scan session history
   - Tag read statistics
   - Performance metrics

## Support & Documentation

### Hopeland SDK Documentation

- Location: `/Users/clickodigital/Downloads/Android_sdk/Doc/`
- PDA Development Guide (Android)
- APPCenter User Manual

### Example Code

- Location: `/Users/clickodigital/Downloads/Android_sdk/Example/PDAExample/`
- Contains complete sample implementation

### Version Information

- SDK Version: 3.45 (20250317)
- DeviceAPI Version: 20240904
- BarcodeAPI Version: 20250208

## Changelog

### v1.0.0 (2024-12-11)

- Initial native RFID implementation
- Kotlin native module with UHFReader SDK integration
- TypeScript interface for React Native
- Real-time tag scanning with event emitters
- Tag debouncing (200ms)
- Session-based scanning
- Connection status indicator
- Release APK build configuration

---

**Last Updated:** December 11, 2024
**Maintained By:** Development Team
**SDK Provider:** Hopeland
**React Native Version:** 0.81.5
**Expo SDK Version:** 55
