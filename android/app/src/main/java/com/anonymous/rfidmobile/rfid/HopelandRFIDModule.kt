package com.anonymous.rfidmobile.rfid

import android.media.AudioManager
import android.media.ToneGenerator
import android.os.Handler
import android.os.Looper
import com.facebook.react.bridge.*
import com.facebook.react.modules.core.DeviceEventManagerModule
import com.pda.rfid.EPCModel
import com.pda.rfid.IAsynchronousMessage
import com.pda.rfid.uhf.UHF
import com.pda.rfid.uhf.UHFReader
import java.util.concurrent.ConcurrentHashMap

class HopelandRFIDModule(reactContext: ReactApplicationContext)
    : ReactContextBaseJavaModule(reactContext), IAsynchronousMessage {

    companion object {
        @JvmStatic
        var isSessionActive = false  // Shared state: Session started via touch screen

        // Tag type setting (6C = EPC Gen2, 6B = ISO 18000-6B)
        // This determines which SDK methods to use for reading
        @JvmStatic
        var tagType = "6C"  // Default to 6C (most common)
    }

    private var isConnected = false
    private var isReading = false        // Reading active via trigger button
    private var currentSessionId: String? = null
    private var uhfReader: UHF? = null
    private val tagCache = ConcurrentHashMap<String, EPCModel>()
    private val lastTagReads = ConcurrentHashMap<String, Long>()
    private val debounceMs = 200L
    private val mainHandler = Handler(Looper.getMainLooper())

    // Beep sound generator
    private var toneGenerator: ToneGenerator? = null

    // Maximum RFID power setting
    private val maxPower = 30

    override fun getName(): String {
        return "HopelandRFID"
    }

    /**
     * Connect to the RFID reader and set maximum power
     */
    @ReactMethod
    fun connect(promise: Promise) {
        try {
            // Initialize UHFReader instance
            if (uhfReader == null) {
                uhfReader = UHFReader.getUHFInstance()
            }

            val result = uhfReader?.OpenConnect(this) ?: false
            if (result) {
                isConnected = true

                // Set maximum power for maximum read range
                val powerResult = UHFReader._Config.SetANTPowerParam(1, maxPower)
                if (powerResult != 0) {
                    android.util.Log.w("HopelandRFID", "Warning: Failed to set power to maximum")
                } else {
                    android.util.Log.i("HopelandRFID", "Power set to maximum: $maxPower")
                }

                // Initialize tone generator
                if (toneGenerator == null) {
                    toneGenerator = ToneGenerator(AudioManager.STREAM_MUSIC, 99)
                }

                promise.resolve(true)
            } else {
                promise.reject("CONNECTION_FAILED", "Failed to connect to RFID reader")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Connection error: ${e.message}", e)
            promise.reject("ERROR", "Connection error: ${e.message}", e)
        }
    }

    /**
     * Disconnect from the RFID reader
     */
    @ReactMethod
    fun disconnect(promise: Promise) {
        try {
            isSessionActive = false
            isReading = false
            currentSessionId = null
            tagCache.clear()
            lastTagReads.clear()

            // Release tone generator
            toneGenerator?.release()
            toneGenerator = null

            uhfReader?.CloseConnect()
            isConnected = false
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", "Disconnect error: ${e.message}", e)
        }
    }

    /**
     * Start a new scan session
     */
    @ReactMethod
    fun startScan(sessionId: String, promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            currentSessionId = sessionId
            isSessionActive = true
            tagCache.clear()
            lastTagReads.clear()

            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", "Start scan error: ${e.message}", e)
        }
    }

    /**
     * Stop the current scan session
     */
    @ReactMethod
    fun stopScan(promise: Promise) {
        try {
            UHFReader._Config.Stop()
            isReading = false
            isSessionActive = false

            val tagCount = tagCache.size
            currentSessionId = null
            tagCache.clear()
            lastTagReads.clear()

            promise.resolve(tagCount)
        } catch (e: Exception) {
            promise.reject("ERROR", "Stop scan error: ${e.message}", e)
        }
    }

    /**
     * Get reader status
     */
    @ReactMethod
    fun getStatus(promise: Promise) {
        try {
            val status = Arguments.createMap().apply {
                putBoolean("connected", isConnected)
                putBoolean("scanning", isSessionActive)
                putBoolean("reading", isReading)
                putString("sessionId", currentSessionId)
                putInt("tagCount", tagCache.size)
            }
            promise.resolve(status)
        } catch (e: Exception) {
            promise.reject("ERROR", "Get status error: ${e.message}", e)
        }
    }

    /**
     * Play beep sound when tag is read
     */
    private fun playBeep() {
        try {
            toneGenerator?.startTone(ToneGenerator.TONE_PROP_BEEP, 50) // 50ms beep
        } catch (e: Exception) {
            android.util.Log.w("HopelandRFID", "Failed to play beep: ${e.message}")
        }
    }

    /**
     * Send tag read event to React Native
     */
    private fun sendTagReadEvent(epc: String, tid: String?, rssi: Int) {
        mainHandler.post {
            try {
                val event = Arguments.createMap().apply {
                    putString("epc", epc)
                    putString("tid", tid)
                    putInt("rssi", rssi)
                    putDouble("timestamp", System.currentTimeMillis().toDouble())
                }

                reactApplicationContext
                    .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
                    .emit("onTagRead", event)
            } catch (e: Exception) {
                android.util.Log.e("HopelandRFID", "Error sending tag read event: ${e.message}")
            }
        }
    }

    /**
     * Called by SDK when a tag is read
     */
    override fun OutPutEPC(model: EPCModel?) {
        if (model == null) {
            android.util.Log.w("HopelandRFID", "OutPutEPC: model is null")
            return
        }

        val epc = model._EPC ?: return
        val tid = model._TID
        val rssi = model._RSSI?.toInt() ?: -99

        android.util.Log.d("HopelandRFID", "Tag received - EPC: $epc, TID: '$tid', RSSI: $rssi")

        val now = System.currentTimeMillis()

        // Debounce: Only process if enough time has passed since last read of this tag
        val lastRead = lastTagReads[epc]
        if (lastRead != null && (now - lastRead) < debounceMs) {
            return
        }

        lastTagReads[epc] = now
        tagCache[epc] = model

        // Play beep sound on successful tag read
        playBeep()

        // Send tag read event to React Native
        sendTagReadEvent(
            epc = epc,
            tid = tid,
            rssi = rssi
        )
    }

    @ReactMethod
    fun startReading(promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }
            if (!isSessionActive) {
                promise.reject("NO_SESSION", "No active scan session")
                return
            }

            // Use GetEPC_TID to read both EPC and TID (confirmed from SDK example)
            android.util.Log.i("HopelandRFID", "*** BUILD v2024-12-23 *** Calling GetEPC_TID to read both EPC and TID")
            val result = UHFReader._Tag6C.GetEPC_TID(1, 1)
            if (result >= 0) {
                isReading = true
                android.util.Log.i("HopelandRFID", "✓ Reading started successfully with TID enabled. Result code: $result")
                promise.resolve(true)
            } else {
                android.util.Log.e("HopelandRFID", "✗ Failed to start reading. Error code: $result")
                promise.reject("START_READING_FAILED", "Failed to start reading. Error code: $result")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Exception in startReading: ${e.message}", e)
            promise.reject("ERROR", "Start reading error: ${e.message}", e)
        }
    }

    @ReactMethod
    fun stopReading(promise: Promise) {
        try {
            UHFReader._Config.Stop()
            isReading = false
            promise.resolve(true)
        } catch (e: Exception) {
            promise.reject("ERROR", "Stop reading error: ${e.message}", e)
        }
    }

    /**
     * Set RFID antenna power
     * @param power Power level (0-33 dBm)
     */
    @ReactMethod
    fun setPower(power: Int, promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            // Validate power range (0-33)
            if (power < 0 || power > 33) {
                promise.reject("INVALID_POWER", "Power must be between 0 and 33 dBm")
                return
            }

            // antCount: 1 for single antenna, 2 for dual antenna
            val antCount = 1
            val result = UHFReader._Config.SetANTPowerParam(antCount, power)

            if (result == 0) {
                android.util.Log.i("HopelandRFID", "Power set to $power dBm")
                promise.resolve(true)
            } else {
                android.util.Log.e("HopelandRFID", "Failed to set power. Error code: $result")
                promise.reject("SET_POWER_FAILED", "Failed to set power. Error code: $result")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Error setting power: ${e.message}", e)
            promise.reject("ERROR", "Error setting power: ${e.message}", e)
        }
    }

    /**
     * Get current RFID antenna power
     */
    @ReactMethod
    fun getPower(promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            val power = UHFReader._Config.GetANTPowerParam()
            if (power != -1) {
                android.util.Log.d("HopelandRFID", "Current power: $power dBm")
                promise.resolve(power)
            } else {
                android.util.Log.e("HopelandRFID", "Failed to get power")
                promise.reject("GET_POWER_FAILED", "Failed to get power")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Error getting power: ${e.message}", e)
            promise.reject("ERROR", "Error getting power: ${e.message}", e)
        }
    }

    /**
     * Set RFID frequency band
     * @param frequencyIndex Frequency index (0=US, 1=EU, 2=China, 3=Korea, 4=Japan)
     */
    @ReactMethod
    fun setFrequency(frequencyIndex: Int, promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            // Validate frequency index (0-4)
            if (frequencyIndex < 0 || frequencyIndex > 4) {
                promise.reject("INVALID_FREQUENCY", "Frequency index must be between 0 and 4")
                return
            }

            val result = UHFReader._Config.SetFrequency(frequencyIndex)

            if (result == 0) {
                val freqNames = arrayOf("US (902-928 MHz)", "EU (865-868 MHz)", "China (920-925 MHz)", "Korea (917-923 MHz)", "Japan (916-921 MHz)")
                android.util.Log.i("HopelandRFID", "Frequency set to ${freqNames[frequencyIndex]}")
                promise.resolve(true)
            } else {
                android.util.Log.e("HopelandRFID", "Failed to set frequency. Error code: $result")
                promise.reject("SET_FREQUENCY_FAILED", "Failed to set frequency. Error code: $result")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Error setting frequency: ${e.message}", e)
            promise.reject("ERROR", "Error setting frequency: ${e.message}", e)
        }
    }

    /**
     * Get current RFID frequency band
     */
    @ReactMethod
    fun getFrequency(promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            val frequency = UHFReader._Config.GetFrequency()
            android.util.Log.d("HopelandRFID", "Current frequency index: $frequency")
            promise.resolve(frequency)
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Error getting frequency: ${e.message}", e)
            promise.reject("ERROR", "Error getting frequency: ${e.message}", e)
        }
    }

    /**
     * Apply RFID settings (power, frequency, tag type)
     * Call this after connecting to apply saved settings
     */
    @ReactMethod
    fun applySettings(power: Int, frequencyIndex: Int, tagType: String, promise: Promise) {
        try {
            if (!isConnected) {
                promise.reject("NOT_CONNECTED", "Reader not connected")
                return
            }

            var success = true
            val errors = mutableListOf<String>()

            // Apply frequency setting FIRST (SDK requires frequency before power)
            val freqResult = UHFReader._Config.SetFrequency(frequencyIndex)
            if (freqResult == 0) {
                android.util.Log.i("HopelandRFID", "✓ Frequency set to index $frequencyIndex")
            } else {
                success = false
                errors.add("Failed to set frequency")
                android.util.Log.e("HopelandRFID", "✗ Failed to set frequency. Error: $freqResult")
            }

            // Apply power setting AFTER frequency
            val antCount = 1
            val powerResult = UHFReader._Config.SetANTPowerParam(antCount, power)
            if (powerResult == 0) {
                android.util.Log.i("HopelandRFID", "✓ Power set to $power dBm")
            } else {
                success = false
                errors.add("Failed to set power")
                android.util.Log.e("HopelandRFID", "✗ Failed to set power. Error: $powerResult")
            }

            // Apply tag type setting
            // Note: Tag type determines which SDK methods to call (6C vs 6B)
            // Currently only 6C (EPC Gen2) is fully supported
            try {
                HopelandRFIDModule.tagType = tagType
                android.util.Log.i("HopelandRFID", "✓ Tag type set to $tagType")
            } catch (e: Exception) {
                success = false
                errors.add("Failed to set tag type")
                android.util.Log.e("HopelandRFID", "✗ Failed to set tag type: ${e.message}")
            }

            if (success) {
                promise.resolve(true)
            } else {
                promise.reject("APPLY_SETTINGS_FAILED", "Some settings failed: ${errors.joinToString(", ")}")
            }
        } catch (e: Exception) {
            android.util.Log.e("HopelandRFID", "Error applying settings: ${e.message}", e)
            promise.reject("ERROR", "Error applying settings: ${e.message}", e)
        }
    }
}
