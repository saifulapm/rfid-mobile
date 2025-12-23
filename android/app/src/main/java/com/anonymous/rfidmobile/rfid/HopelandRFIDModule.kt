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
        if (model == null) return

        val epc = model._EPC ?: return
        android.util.Log.d("HopelandRFID", "Tag received: $epc")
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
            tid = model._TID,
            rssi = model._RSSI?.toInt() ?: -99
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
            val result = UHFReader._Tag6C.GetEPC_TID(1, 1)
            if (result >= 0) {
                isReading = true
                android.util.Log.i("HopelandRFID", "Started reading with TID enabled")
                promise.resolve(true)
            } else {
                promise.reject("START_READING_FAILED", "Failed to start reading. Error code: $result")
            }
        } catch (e: Exception) {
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
}
