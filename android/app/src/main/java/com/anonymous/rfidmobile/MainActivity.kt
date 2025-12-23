package com.anonymous.rfidmobile
import expo.modules.splashscreen.SplashScreenManager

import android.os.Build
import android.os.Bundle
import android.view.KeyEvent
import android.util.Log

import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

import expo.modules.ReactActivityDelegateWrapper

import com.pda.rfid.uhf.UHFReader
import com.anonymous.rfidmobile.rfid.HopelandRFIDModule

class MainActivity : ReactActivity() {
  private var isKeyDown = false  // Track if trigger button is pressed

  override fun onCreate(savedInstanceState: Bundle?) {
    // Set the theme to AppTheme BEFORE onCreate to support
    // coloring the background, status bar, and navigation bar.
    // This is required for expo-splash-screen.
    // setTheme(R.style.AppTheme);
    // @generated begin expo-splashscreen - expo prebuild (DO NOT MODIFY) sync-f3ff59a738c56c9a6119210cb55f0b613eb8b6af
    SplashScreenManager.registerOnActivity(this)
    // @generated end expo-splashscreen
    super.onCreate(null)
  }

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "main"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate {
    return ReactActivityDelegateWrapper(
          this,
          BuildConfig.IS_NEW_ARCHITECTURE_ENABLED,
          object : DefaultReactActivityDelegate(
              this,
              mainComponentName,
              fabricEnabled
          ){})
  }

  /**
    * Align the back button behavior with Android S
    * where moving root activities to background instead of finishing activities.
    * @see <a href="https://developer.android.com/reference/android/app/Activity#onBackPressed()">onBackPressed</a>
    */
  override fun invokeDefaultOnBackPressed() {
      if (Build.VERSION.SDK_INT <= Build.VERSION_CODES.R) {
          if (!moveTaskToBack(false)) {
              // For non-root activities, use the default implementation to finish them.
              super.invokeDefaultOnBackPressed()
          }
          return
      }

      // Use the default back button implementation on Android S
      // because it's doing more than [Activity.moveTaskToBack] in fact.
      super.invokeDefaultOnBackPressed()
  }

  /**
   * Handle physical trigger button - directly call UHF SDK methods
   * Based on Hopeland SDK demo implementation
   */
  override fun onKeyDown(keyCode: Int, event: KeyEvent?): Boolean {
      // Check for trigger button (keyCode=121 is KEYCODE_BREAK for HY830)
      if (keyCode == 121 || keyCode == KeyEvent.KEYCODE_F9) {
          Log.d("MainActivity", "Trigger button pressed, isKeyDown=$isKeyDown, sessionActive=${HopelandRFIDModule.isSessionActive}")

          // Only allow trigger button if session is active
          if (!HopelandRFIDModule.isSessionActive) {
              Log.d("MainActivity", "Ignoring trigger: No active session")
              return true
          }

          try {
              if (!isKeyDown) {
                  isKeyDown = true
                  Log.d("MainActivity", "*** BUILD 2024-12-23 v2 *** Calling GetEPC_TID to read both EPC and TID")
                  // Start inventory scan with TID enabled
                  val result = UHFReader._Tag6C.GetEPC_TID(1, 1)
                  Log.d("MainActivity", "GetEPC_TID result: $result")
                  if (result >= 0) {
                      Log.d("MainActivity", "✓ Started reading tags successfully with TID enabled")
                  } else {
                      Log.e("MainActivity", "✗ Failed to start reading: error code $result")
                  }
              } else {
                  Log.d("MainActivity", "Ignoring key down, already pressed")
              }
          } catch (e: Exception) {
              Log.e("MainActivity", "Error in trigger button press: ${e.message}", e)
          }

          return true
      }

      return super.onKeyDown(keyCode, event)
  }

  override fun onKeyUp(keyCode: Int, event: KeyEvent?): Boolean {
      // Check for trigger button release
      if (keyCode == 121 || keyCode == KeyEvent.KEYCODE_F9) {
          Log.d("MainActivity", "Trigger button released, sessionActive=${HopelandRFIDModule.isSessionActive}")

          // Only process if session is active
          if (!HopelandRFIDModule.isSessionActive) {
              Log.d("MainActivity", "Ignoring trigger release: No active session")
              isKeyDown = false  // Reset state
              return true
          }

          try {
              // Stop inventory scan directly using UHF SDK
              UHFReader._Config.Stop()
              isKeyDown = false
              Log.d("MainActivity", "Stopped reading tags")
          } catch (e: Exception) {
              Log.e("MainActivity", "Error in trigger button release: ${e.message}")
          }

          return true
      }

      return super.onKeyUp(keyCode, event)
  }
}
