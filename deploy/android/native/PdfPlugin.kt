package es.hernn.musicalium

import android.app.Activity
import androidx.activity.result.ActivityResult
import app.tauri.annotation.ActivityCallback
import android.content.Intent
import android.net.Uri
import android.provider.DocumentsContract
import android.provider.OpenableColumns
import android.util.Base64
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.JSObject
import app.tauri.plugin.Plugin

@InvokeArg
class PdfArguments {
    var uri: String? = null
    var name: String? = null
    var data: String? = null
}

@TauriPlugin
class PdfPlugin(private val activity: Activity) : Plugin(activity) {
    private val resolver get() = activity.contentResolver

    private fun execute(invoke: Invoke, action: () -> JSObject) {
        try { invoke.resolve(action()) }
        catch (error: Exception) { invoke.reject(error.message ?: "No se pudo acceder al PDF") }
    }

    private fun describe(uri: Uri): JSObject {
        require(uri.scheme == "content")
        val name = resolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)
            ?.use { if (it.moveToFirst()) it.getString(0) else null }
        return JSObject().apply { put("uri", uri.toString()); put("name", name) }
    }

    private fun read(uri: Uri): JSObject {
        val result = describe(uri)
        val bytes = resolver.openInputStream(uri)?.use { it.readBytes() } ?: error("No se pudo leer el PDF")
        return result.apply { put("data", Base64.encodeToString(bytes, Base64.NO_WRAP)) }
    }

    @Command
    fun pick(invoke: Invoke) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
            addCategory(Intent.CATEGORY_OPENABLE)
            type = "application/pdf"
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(invoke, intent, "picked")
    }

    @ActivityCallback
    fun picked(invoke: Invoke, result: ActivityResult) = execute(invoke) {
        val intent = result.data
        val uri = intent?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) return@execute JSObject()
        persist(uri, intent.flags)
        read(uri)
    }

    private fun persist(uri: Uri, flags: Int) {
        val access = flags and (Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        if (access != 0) {
            try { resolver.takePersistableUriPermission(uri, access) }
            catch (_: SecurityException) { /* El proveedor solo concede acceso temporal. */ }
        }
    }

    @Command
    fun incoming(invoke: Invoke) = execute(invoke) {
        val intent = activity.intent
        val uri = intent?.data
        if (intent?.action != Intent.ACTION_VIEW || uri?.scheme != "content") return@execute JSObject()
        persist(uri, intent.flags)
        intent.data = null
        read(uri)
    }

    @Command
    fun rename(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val uri = Uri.parse(requireNotNull(args.uri))
        require(uri.scheme == "content")
        describe(DocumentsContract.renameDocument(resolver, uri, requireNotNull(args.name))
            ?: error("El proveedor no permite renombrar el PDF"))
    }

    @Command
    fun overwrite(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val uri = Uri.parse(requireNotNull(args.uri))
        require(uri.scheme == "content")
        val bytes = Base64.decode(requireNotNull(args.data), Base64.DEFAULT)
        val output = resolver.openOutputStream(uri, "wt") ?: error("No se pudo abrir el original para escritura")
        output.use { it.write(bytes) }
        JSObject()
    }
}
