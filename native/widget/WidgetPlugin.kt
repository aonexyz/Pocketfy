package xyz.aone.pocketfy

import android.content.Context
import android.content.Intent
import android.graphics.Color
import androidx.core.view.WindowCompat
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "PocketfyWidget")
class WidgetPlugin : Plugin() {

    override fun load() {
        handle(activity.intent)
    }

    override fun handleOnNewIntent(intent: Intent) {
        super.handleOnNewIntent(intent)
        handle(intent)
    }

    private fun handle(intent: Intent?) {
        if (intent?.action != PocketfyWidget.ACTION_ADD_EXPENSE) return
        intent.action = Intent.ACTION_MAIN
        notifyListeners("addExpense", JSObject(), true)
    }

    @PluginMethod
    fun update(call: PluginCall) {
        val editor = context.getSharedPreferences(PocketfyWidget.PREFS, Context.MODE_PRIVATE).edit()
        listOf(
            "balance", "monthIncome", "monthExpense", "todayIncome", "todayExpense",
            "zero", "range", "ratio", "font", "date"
        ).forEach {
            editor.putString(it, call.getString(it, ""))
        }
        editor.apply()
        PocketfyWidget.refresh(context)
        call.resolve()
    }

    @PluginMethod
    fun getInsets(call: PluginCall) {
        val out = JSObject()
        out.put("top", MainActivity.insetTop.toDouble())
        out.put("bottom", MainActivity.insetBottom.toDouble())
        out.put("left", MainActivity.insetLeft.toDouble())
        out.put("right", MainActivity.insetRight.toDouble())
        call.resolve(out)
    }

    @PluginMethod
    fun setTheme(call: PluginCall) {
        val bg = call.getString("bg", "#090909") ?: "#090909"
        val light = call.getBoolean("light", false) ?: false
        activity.runOnUiThread {
            try {
                val color = Color.parseColor(bg)
                activity.findViewById<android.view.View>(android.R.id.content).setBackgroundColor(color)
                activity.window.decorView.setBackgroundColor(color)
                val c = WindowCompat.getInsetsController(activity.window, activity.window.decorView)
                c.isAppearanceLightStatusBars = light
                c.isAppearanceLightNavigationBars = light
            } catch (e: Exception) {
            }
        }
        call.resolve()
    }
}
