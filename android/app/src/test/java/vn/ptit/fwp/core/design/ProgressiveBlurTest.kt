package vn.ptit.fwp.core.design

import org.junit.Assert.*
import org.junit.Test

class ProgressiveBlurTest {
    @Test fun uniformPixelsAndSmallImagesKeepTheirColor() {
        val solid = 0xff482a13.toInt()
        assertArrayEquals(intArrayOf(solid), boxBlurPixels(intArrayOf(solid), 1, 1, 16))
        assertArrayEquals(IntArray(12) { solid }, boxBlurPixels(IntArray(12) { solid }, 4, 3, 3))
    }
    @Test fun blurReducesContrastWithoutChangingImageDimensions() {
        val input = IntArray(25) { if (it % 2 == 0) -1 else 0xff000000.toInt() }
        val result = boxBlurPixels(input, 5, 5, 2)
        assertEquals(input.size, result.size)
        assertTrue(result.all { (it and 255) in 1..254 })
        assertTrue(result.all { it ushr 24 == 255 })
        assertArrayEquals(input, boxBlurPixels(input, 5, 5, 0))
    }
}
