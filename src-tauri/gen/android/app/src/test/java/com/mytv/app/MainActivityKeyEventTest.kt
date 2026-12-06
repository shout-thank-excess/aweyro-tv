package com.mytv.app

import android.view.KeyEvent
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MainActivityKeyEventTest {
  @Test
  fun mapsStandardAndNumpadDigits() {
    for (digit in 0..9) {
      val expected = digit.toString()[0]
      assertEquals(expected, MainActivity.digitForKeyCode(KeyEvent.KEYCODE_0 + digit))
      assertEquals(expected, MainActivity.digitForKeyCode(KeyEvent.KEYCODE_NUMPAD_0 + digit))
    }
    assertNull(MainActivity.digitForKeyCode(KeyEvent.KEYCODE_A))
  }

  @Test
  fun menuOnlyDispatchesOnItsInitialKeyDown() {
    assertTrue(MainActivity.isInitialMenuPress(KeyEvent.ACTION_DOWN, 0))
    assertFalse(MainActivity.isInitialMenuPress(KeyEvent.ACTION_DOWN, 1))
    assertFalse(MainActivity.isInitialMenuPress(KeyEvent.ACTION_UP, 0))
  }

  @Test
  fun identifiesPlaybackTransportKeysWithoutBlockingDpadNavigation() {
    val transportKeys = listOf(
      KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE,
      KeyEvent.KEYCODE_MEDIA_STOP,
      KeyEvent.KEYCODE_MEDIA_NEXT,
      KeyEvent.KEYCODE_MEDIA_PREVIOUS,
      KeyEvent.KEYCODE_MEDIA_REWIND,
      KeyEvent.KEYCODE_MEDIA_FAST_FORWARD,
      KeyEvent.KEYCODE_MEDIA_PLAY,
      KeyEvent.KEYCODE_MEDIA_PAUSE,
      KeyEvent.KEYCODE_MEDIA_SKIP_FORWARD,
      KeyEvent.KEYCODE_MEDIA_SKIP_BACKWARD
    )
    transportKeys.forEach { assertTrue(MainActivity.isPlaybackTransportKey(it)) }
    assertFalse(MainActivity.isPlaybackTransportKey(KeyEvent.KEYCODE_DPAD_UP))
    assertFalse(MainActivity.isPlaybackTransportKey(KeyEvent.KEYCODE_MENU))
    assertFalse(MainActivity.isPlaybackTransportKey(KeyEvent.KEYCODE_DPAD_CENTER))
  }
}
