package xyz.aone.pocketfy

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.Paint
import android.graphics.RectF
import android.graphics.Typeface
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.min

/** App er card er moto widget, app er selected font e. */
object WidgetCard {
    private const val W = 340f
    private val WHITE = Color.WHITE
    private val GREY = Color.parseColor("#8E8E93")
    private val GREEN = Color.parseColor("#10B981")
    private val RED = Color.parseColor("#F53E5F")

    private fun designHeight(style: String) = when (style) {
        "mini" -> 64f
        "balance" -> 136f
        else -> 140f
    }

    private fun background(@Suppress("UNUSED_PARAMETER") style: String) = Color.parseColor("#171717")

    fun draw(context: Context, style: String, widthDp: Int, heightDp: Int): Bitmap {
        val density = min(context.resources.displayMetrics.density, 2.5f)
        val bitmap = Bitmap.createBitmap(
            (widthDp * density).toInt(), (heightDp * density).toInt(), Bitmap.Config.ARGB_8888
        )
        val canvas = Canvas(bitmap)
        canvas.scale(density, density)

        val paint = Paint(Paint.ANTI_ALIAS_FLAG)
        paint.color = background(style)
        canvas.drawRoundRect(RectF(0f, 0f, widthDp.toFloat(), heightDp.toFloat()), 28f, 28f, paint)

        val designH = designHeight(style)
        val scale = min(widthDp / W, heightDp / designH)
        canvas.translate(0f, (heightDp - designH * scale) / 2f)
        canvas.scale(scale, scale)
        val right = widthDp / scale - 20f
        val middle = widthDp / scale / 2f + 4f

        val data = context.getSharedPreferences(PocketfyWidget.PREFS, Context.MODE_PRIVATE)
        fun value(key: String) = data.getString(key, "—") ?: "—"
        val today = SimpleDateFormat("yyyy-MM-dd", Locale.US).format(Date())
        val saved = data.getString("date", "") ?: ""
        // Din ba mash bodle gele purono hisab dekhabe na
        val sameDay = saved == today
        val sameMonth = saved.take(7) == today.take(7)
        fun todayValue(key: String) = if (sameDay) value(key) else value("zero")
        fun monthValue(key: String) = if (sameMonth) value(key) else value("zero")

        val font = data.getString("font", "Default")
        fun face(bold: Boolean): Typeface {
            val file = when (font) {
                "Comic Sans" -> "comic"
                "Monospace" -> if (bold) "mono_800" else "mono_500"
                else -> if (bold) "sans_800" else "sans_500"
            }
            return Typeface.createFromAsset(context.assets, "widgetfonts/$file.ttf")
        }
        val regular = face(false)
        val bold = face(true)

        fun text(
            value: String, x: Float, y: Float, size: Float, color: Int,
            type: Typeface, max: Float = right - x, end: Boolean = false
        ) {
            paint.typeface = type
            paint.textSize = size
            paint.color = color
            val measured = paint.measureText(value)
            if (measured > max) paint.textSize = size * max / measured
            paint.textAlign = if (end) Paint.Align.RIGHT else Paint.Align.LEFT
            canvas.drawText(value, x, y, paint)
        }
        fun line(y: Float) {
            paint.color = Color.parseColor("#2A2A2E")
            canvas.drawRect(20f, y, right, y + 1f, paint)
        }

        when (style) {
            "mini" -> {
                val limit = right - 52f
                text("Pocketfy", 20f, 24f, 11.5f, GREY, regular, limit - 20f)
                text(value("balance"), 20f, 50f, 24f, WHITE, bold, limit * 0.6f)
                text("Today", limit, 24f, 10.5f, GREY, regular, 70f, true)
                text("- " + todayValue("todayExpense"), limit, 48f, 14f, RED, bold, limit * 0.36f, true)
            }
            else -> {
                text("Current Balance", 20f, 26f, 12f, GREY, regular, right - 80f)
                text(value("balance"), 20f, 62f, 30f, WHITE, bold)
                line(78f)
                text("Today Income", 20f, 99f, 11f, GREY, regular, middle - 28f)
                text("Today Expense", middle, 99f, 11f, GREY, regular)
                text("+" + todayValue("todayIncome"), 20f, 123f, 17f, GREEN, bold, middle - 28f)
                text("- " + todayValue("todayExpense"), middle, 123f, 17f, RED, bold)
            }
        }
        return bitmap
    }
}
