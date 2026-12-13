package vn.ptit.fwp.core.design

import android.graphics.Bitmap
import coil3.size.Size
import coil3.transform.Transformation
import kotlin.math.max
import kotlin.math.roundToInt

/** Software fallback for Android 8–11, where Compose's RenderEffect blur is unavailable. */
internal class ProgressiveBlurTransformation(level: Float) : Transformation() {
    private val radius = (level.coerceIn(0f, 1f) * 16f).roundToInt().coerceAtLeast(1)
    override val cacheKey = "fwp-progressive-blur-v1:$radius"
    override suspend fun transform(input: Bitmap, size: Size): Bitmap {
        val scale = minOf(1f, 160f / max(input.width, input.height))
        val width = (input.width * scale).roundToInt().coerceAtLeast(1)
        val height = (input.height * scale).roundToInt().coerceAtLeast(1)
        val small = Bitmap.createScaledBitmap(input, width, height, true)
        var pixels = IntArray(width * height)
        small.getPixels(pixels, 0, width, 0, 0, width, height)
        repeat(3) { pixels = boxBlurPixels(pixels, width, height, radius) }
        return Bitmap.createBitmap(pixels, width, height, Bitmap.Config.ARGB_8888)
    }
}

/** Separable moving-window box blur, bounded work per pixel regardless of radius. */
internal fun boxBlurPixels(input: IntArray, width: Int, height: Int, radius: Int): IntArray {
    require(width > 0 && height > 0 && input.size == width * height && radius >= 0)
    if (radius == 0) return input.copyOf()
    fun pass(source: IntArray, horizontal: Boolean): IntArray {
        val result = IntArray(source.size)
        val length = if (horizontal) width else height
        val lines = if (horizontal) height else width
        val window = radius * 2 + 1
        for (line in 0 until lines) {
            var a = 0; var r = 0; var g = 0; var b = 0
            fun pixel(position: Int): Int {
                val p = position.coerceIn(0, length - 1)
                return source[if (horizontal) line * width + p else p * width + line]
            }
            fun accumulate(color: Int, sign: Int) {
                a += (color ushr 24) * sign; r += ((color ushr 16) and 255) * sign
                g += ((color ushr 8) and 255) * sign; b += (color and 255) * sign
            }
            for (p in -radius..radius) accumulate(pixel(p), 1)
            for (p in 0 until length) {
                result[if (horizontal) line * width + p else p * width + line] =
                    ((a / window) shl 24) or ((r / window) shl 16) or ((g / window) shl 8) or (b / window)
                accumulate(pixel(p - radius), -1); accumulate(pixel(p + radius + 1), 1)
            }
        }
        return result
    }
    return pass(pass(input, true), false)
}
