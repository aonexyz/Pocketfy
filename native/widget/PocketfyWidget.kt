package xyz.aone.pocketfy

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Bundle
import android.widget.RemoteViews

open class PocketfyWidget : AppWidgetProvider() {

    open val style: String = "balance"

    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) {
        ids.forEach { render(context, manager, it, style) }
    }

    override fun onAppWidgetOptionsChanged(
        context: Context, manager: AppWidgetManager, id: Int, newOptions: Bundle
    ) {
        render(context, manager, id, style)
    }

    companion object {
        const val PREFS = "pocketfy_widget"
        const val ACTION_ADD_EXPENSE = "xyz.aone.pocketfy.ADD_EXPENSE"

        fun refresh(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            listOf(
                PocketfyWidget::class.java to "balance",
                PocketfyMiniWidget::class.java to "mini"
            ).forEach { (cls, style) ->
                manager.getAppWidgetIds(ComponentName(context, cls))
                    .forEach { render(context, manager, it, style) }
            }
        }

        private fun render(context: Context, manager: AppWidgetManager, id: Int, style: String) {
            val options = manager.getAppWidgetOptions(id)
            val width = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 0)
            val height = options.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 0)

            val layout = if (style == "mini") R.layout.pocketfy_widget_mini else R.layout.pocketfy_widget
            val views = RemoteViews(context.packageName, layout)
            views.setImageViewBitmap(
                R.id.widget_image,
                WidgetCard.draw(
                    context, style,
                    if (width > 0) width else 340,
                    if (height > 0) height else 140
                )
            )
            views.setOnClickPendingIntent(R.id.widget_root, open(context, Intent.ACTION_MAIN, 1))
            views.setOnClickPendingIntent(R.id.widget_add, open(context, ACTION_ADD_EXPENSE, 2))
            manager.updateAppWidget(id, views)
        }

        private fun open(context: Context, action: String, code: Int): PendingIntent {
            val intent = Intent(context, MainActivity::class.java)
                .setAction(action)
                .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
            return PendingIntent.getActivity(
                context, code, intent,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
        }
    }
}

class PocketfyMiniWidget : PocketfyWidget() {
    override val style: String = "mini"
}
