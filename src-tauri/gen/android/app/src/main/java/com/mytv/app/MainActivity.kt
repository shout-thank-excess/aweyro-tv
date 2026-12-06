package com.mytv.app

import android.os.Bundle
import android.view.KeyEvent
import android.view.View
import android.webkit.WebView
import androidx.activity.enableEdgeToEdge

class MainActivity : TauriActivity() {
  private var appWebView: WebView? = null

  override fun onCreate(savedInstanceState: Bundle?) {
    enableEdgeToEdge()
    super.onCreate(savedInstanceState)
    enterImmersiveMode()
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    appWebView = webView
  }

  override fun dispatchKeyEvent(event: KeyEvent): Boolean {
    if (isPlaybackTransportKey(event.keyCode)) {
      return true
    }
    if (event.keyCode == KeyEvent.KEYCODE_MENU) {
      if (isInitialMenuPress(event.action, event.repeatCount)) {
        appWebView?.evaluateJavascript("window.dispatchEvent(new Event('tv-menu'))", null)
      }
      return true
    }
    if (event.action == KeyEvent.ACTION_DOWN) {
      val digit = digitForKeyCode(event.keyCode)
      if (digit != null) {
        if (event.repeatCount == 0) {
          appWebView?.evaluateJavascript(
            "window.dispatchEvent(new CustomEvent('tv-digit',{detail:{digit:'$digit'}}))",
            null
          )
        }
        return true
      }
    }
    if (event.action == KeyEvent.ACTION_DOWN
      && (event.keyCode == KeyEvent.KEYCODE_DPAD_UP || event.keyCode == KeyEvent.KEYCODE_DPAD_DOWN)) {
      val direction = if (event.keyCode == KeyEvent.KEYCODE_DPAD_UP) "up" else "down"
      appWebView?.evaluateJavascript(
        "window.dispatchEvent(new CustomEvent('tv-dpad',{detail:{direction:'$direction'}}))",
        null
      )
      return true
    }
    return super.dispatchKeyEvent(event)
  }

  companion object {
    internal fun digitForKeyCode(keyCode: Int): Char? = when {
      keyCode in KeyEvent.KEYCODE_0..KeyEvent.KEYCODE_9 ->
        ('0'.code + keyCode - KeyEvent.KEYCODE_0).toChar()
      keyCode in KeyEvent.KEYCODE_NUMPAD_0..KeyEvent.KEYCODE_NUMPAD_9 ->
        ('0'.code + keyCode - KeyEvent.KEYCODE_NUMPAD_0).toChar()
      else -> null
    }

    internal fun isInitialMenuPress(action: Int, repeatCount: Int): Boolean =
      action == KeyEvent.ACTION_DOWN && repeatCount == 0

    internal fun isPlaybackTransportKey(keyCode: Int): Boolean = when (keyCode) {
      KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
      KeyEvent.KEYCODE_MEDIA_STOP,
      KeyEvent.KEYCODE_MEDIA_NEXT,
      KeyEvent.KEYCODE_MEDIA_PREVIOUS,
      KeyEvent.KEYCODE_MEDIA_REWIND,
      KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
      KeyEvent.KEYCODE_MEDIA_PLAY,
      KeyEvent.KEYCODE_MEDIA_PAUSE,
      KeyEvent.KEYCODE_MEDIA_SKIP_FORWARD,
      KeyEvent.KEYCODE_MEDIA_SKIP_BACKWARD -> true
      else -> false
    }
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) enterImmersiveMode()
  }

  @Suppress("DEPRECATION")
  private fun enterImmersiveMode() {
    window.decorView.systemUiVisibility = (
      View.SYSTEM_UI_FLAG_FULLSCREEN
        or View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
        or View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
        or View.SYSTEM_UI_FLAG_LAYOUT_STABLE
        or View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
        or View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
      )
  }
}
