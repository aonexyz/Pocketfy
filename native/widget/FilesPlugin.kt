package xyz.aone.pocketfy

import android.app.Activity
import android.content.Intent
import androidx.activity.result.ActivityResult
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin

@CapacitorPlugin(name = "PocketfyFiles")
class FilesPlugin : Plugin() {

    private var pendingText: String = ""

    @PluginMethod
    fun saveFile(call: PluginCall) {
        pendingText = call.getString("data", "") ?: ""
        val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/json"
            putExtra(Intent.EXTRA_TITLE, call.getString("name", "pocketfy_backup.json"))
        }
        startActivityForResult(call, intent, "saveResult")
    }

    @ActivityCallback
    fun saveResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.reject("cancelled")
            return
        }
        try {
            context.contentResolver.openOutputStream(uri, "wt")?.use {
                it.write(pendingText.toByteArray(Charsets.UTF_8))
            }
            pendingText = ""
            call.resolve()
        } catch (e: Exception) {
            call.reject(e.message ?: "save failed")
        }
    }

    @PluginMethod
    fun pickFile(call: PluginCall) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "*/*"
        }
        startActivityForResult(call, intent, "pickResult")
    }

    @ActivityCallback
    fun pickResult(call: PluginCall?, result: ActivityResult) {
        if (call == null) return
        val uri = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) {
            call.reject("cancelled")
            return
        }
        try {
            val text = context.contentResolver.openInputStream(uri)?.use {
                it.readBytes().toString(Charsets.UTF_8)
            } ?: ""
            val out = JSObject()
            out.put("text", text)
            call.resolve(out)
        } catch (e: Exception) {
            call.reject(e.message ?: "read failed")
        }
    }

    @PluginMethod
    fun openUrl(call: PluginCall) {
        val url = call.getString("url")
        if (url == null) {
            call.reject("no url")
            return
        }
        try {
            val i = Intent(Intent.ACTION_VIEW, android.net.Uri.parse(url))
            i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            context.startActivity(i)
            call.resolve()
        } catch (e: Exception) {
            call.reject(e.message ?: "open failed")
        }
    }
}
