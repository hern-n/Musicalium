package es.hernn.musicalium

import android.app.Activity
import androidx.activity.result.ActivityResult
import androidx.core.content.FileProvider
import java.io.File
import java.util.UUID
import app.tauri.annotation.ActivityCallback
import android.content.Intent
import android.content.ClipData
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

class SharedPdfProvider : FileProvider()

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
    fun pickFolder(invoke: Invoke) {
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
        }
        startActivityForResult(invoke, intent, "folderPicked")
    }

    @ActivityCallback
    fun folderPicked(invoke: Invoke, result: ActivityResult) = execute(invoke) {
        val intent = result.data
        val uri = intent?.data
        if (result.resultCode != Activity.RESULT_OK || uri == null) return@execute JSObject()
        persist(uri, intent.flags)
        val document = DocumentsContract.buildDocumentUriUsingTree(uri, DocumentsContract.getTreeDocumentId(uri))
        describe(document).apply { put("tree", uri.toString()) }
    }

    @Command
    fun listFolder(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val tree = Uri.parse(requireNotNull(args.uri))
        require(tree.scheme == "content" && DocumentsContract.isTreeUri(tree))
        val parent = args.name ?: DocumentsContract.getTreeDocumentId(tree)
        val children = DocumentsContract.buildChildDocumentsUriUsingTree(tree, parent)
        val entries = org.json.JSONArray()
        val columns = arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID, DocumentsContract.Document.COLUMN_DISPLAY_NAME, DocumentsContract.Document.COLUMN_MIME_TYPE)
        resolver.query(children, columns, null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) {
                val id = cursor.getString(0) ?: continue
                val name = cursor.getString(1) ?: continue
                val mime = cursor.getString(2) ?: continue
                val folder = mime == DocumentsContract.Document.MIME_TYPE_DIR
                val fileType = if (!folder && name.endsWith(".pdf", ignoreCase = true)) "application/pdf" else mime
                entries.put(org.json.JSONObject().apply {
                    put("id", id)
                    put("name", name)
                    put("folder", folder)
                    put("mime", fileType)
                    put("uri", DocumentsContract.buildDocumentUriUsingTree(tree, id).toString())
                })
            }
        } ?: error("No se pudo leer la carpeta")
        JSObject().apply { put("entries", entries) }
    }

    @Command
    fun readDocument(invoke: Invoke) = execute(invoke) {
        read(Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri)))
    }

    @Command
    fun rename(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val uri = Uri.parse(requireNotNull(args.uri))
        require(uri.scheme == "content")
        val renamed = DocumentsContract.renameDocument(resolver, uri, requireNotNull(args.name))
            ?: error("El proveedor no permite renombrar el PDF")
        describe(renamed).apply {
            if (DocumentsContract.isTreeUri(uri)) {
                put("tree", DocumentsContract.buildTreeDocumentUri(requireNotNull(uri.authority), DocumentsContract.getDocumentId(renamed)).toString())
            }
        }
    }

    @Command
    fun overwrite(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val uri = Uri.parse(requireNotNull(args.uri))
        require(uri.scheme == "content")
        val bytes = Base64.decode(requireNotNull(args.data), Base64.DEFAULT)
        val output = resolver.openOutputStream(uri, "wt") ?: error("No se pudo abrir el original para escritura")
        output.use { it.write(bytes) }
        val expected = java.security.MessageDigest.getInstance("SHA-256").digest(bytes)
        val digest = java.security.MessageDigest.getInstance("SHA-256")
        val input = resolver.openInputStream(uri) ?: error("No se pudo verificar el PDF original")
        input.use {
            val buffer = ByteArray(65536)
            while (true) {
                val count = it.read(buffer)
                if (count < 0) break
                digest.update(buffer, 0, count)
            }
        }
        check(java.security.MessageDigest.isEqual(expected, digest.digest())) {
            "El contenido del archivo original no coincide con lo guardado"
        }
        JSObject()
    }

    private fun parentOf(uri: Uri): Uri {
        val path = DocumentsContract.findDocumentPath(resolver, uri)
            ?: error("No se pudo localizar la carpeta del PDF")
        val ids = path.path
        require(ids.size >= 2) { "No se pudo localizar la carpeta del PDF" }
        val parentId = ids[ids.lastIndex - 1]
        return if (DocumentsContract.isTreeUri(uri)) {
            DocumentsContract.buildDocumentUriUsingTree(uri, parentId)
        } else {
            DocumentsContract.buildDocumentUri(requireNotNull(uri.authority), parentId)
        }
    }

    private fun childrenOf(parent: Uri): Uri {
        val id = DocumentsContract.getDocumentId(parent)
        return if (DocumentsContract.isTreeUri(parent)) {
            DocumentsContract.buildChildDocumentsUriUsingTree(parent, id)
        } else {
            DocumentsContract.buildChildDocumentsUri(requireNotNull(parent.authority), id)
        }
    }

    private fun uniqueName(parent: Uri, original: String): String {
        val dot = original.lastIndexOf('.')
        val stem = if (dot > 0) original.substring(0, dot) else original
        val extension = if (dot > 0) original.substring(dot) else ""
        val children = childrenOf(parent)
        val occupied = mutableSetOf<String>()
        resolver.query(children, arrayOf(DocumentsContract.Document.COLUMN_DISPLAY_NAME), null, null, null)?.use { cursor ->
            while (cursor.moveToNext()) cursor.getString(0)?.let { occupied.add(it.lowercase()) }
        } ?: error("No se pudo comprobar el contenido de la carpeta")
        var index = 1
        var candidate: String
        do { candidate = "$stem ($index)$extension"; index++ } while (candidate.lowercase() in occupied)
        return candidate
    }

    private fun copyInto(source: Uri, parent: Uri, name: String? = null): Uri {
        require(source.scheme == "content" && parent.scheme == "content")
        val sourceName = describe(source).optString("name", "documento.pdf")
        val targetName = name ?: uniqueName(parent, sourceName)
        val target = DocumentsContract.createDocument(resolver, parent, resolver.getType(source) ?: "application/octet-stream", targetName)
            ?: error("El proveedor no permite crear una copia en esta carpeta")
        try {
            resolver.openInputStream(source)?.use { input ->
                resolver.openOutputStream(target, "wt")?.use { output -> input.copyTo(output) }
                    ?: error("No se pudo escribir la copia")
            } ?: error("No se pudo leer el PDF original")
            val originalDigest = java.security.MessageDigest.getInstance("SHA-256")
            resolver.openInputStream(source)?.use { input ->
                val buffer = ByteArray(65536)
                while (true) { val count = input.read(buffer); if (count < 0) break; originalDigest.update(buffer, 0, count) }
            } ?: error("No se pudo verificar el PDF original")
            val copiedDigest = java.security.MessageDigest.getInstance("SHA-256")
            resolver.openInputStream(target)?.use { input ->
                val buffer = ByteArray(65536)
                while (true) { val count = input.read(buffer); if (count < 0) break; copiedDigest.update(buffer, 0, count) }
            } ?: error("No se pudo verificar la copia")
            check(java.security.MessageDigest.isEqual(originalDigest.digest(), copiedDigest.digest())) { "La copia no coincide con el original" }
            return target
        } catch (error: Exception) {
            try { DocumentsContract.deleteDocument(resolver, target) } catch (_: Exception) { /* Se conserva el error de copia. */ }
            throw error
        }
    }

    @Command
    fun copyOriginal(invoke: Invoke) = execute(invoke) {
        val source = Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri))
        require(DocumentsContract.isDocumentUri(activity, source)) {
            "Abre el PDF desde el selector de Android para poder duplicarlo"
        }
        if (!DocumentsContract.isTreeUri(source)) {
            return@execute JSObject().apply { put("needsFolder", true) }
        }
        val (parent, name) = try {
            val folder = parentOf(source)
            folder to uniqueName(folder, describe(source).optString("name", "documento.pdf"))
        } catch (_: SecurityException) {
            return@execute JSObject().apply { put("needsFolder", true) }
        } catch (_: java.io.FileNotFoundException) {
            return@execute JSObject().apply { put("needsFolder", true) }
        }
        copyInto(source, parent, name)
        JSObject()
    }

    @Command
    fun copyWithFolderPicker(invoke: Invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE).apply {
            putExtra(Intent.EXTRA_TITLE, args.name)
            putExtra(DocumentsContract.EXTRA_INITIAL_URI, Uri.parse(requireNotNull(args.uri)))
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION)
        }
        startActivityForResult(invoke, intent, "copyFolderPicked")
    }

    @ActivityCallback
    fun copyFolderPicked(invoke: Invoke, result: ActivityResult) = execute(invoke) {
        val tree = result.data?.data
        if (result.resultCode != Activity.RESULT_OK || tree == null) return@execute JSObject()
        val source = Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri))
        val parent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        require(source.authority == tree.authority && DocumentsContract.isDocumentUri(activity, source)) {
            "Selecciona la carpeta que contiene el PDF original"
        }
        val id = DocumentsContract.getDocumentId(source)
        val containsSource = resolver.query(
            childrenOf(parent), arrayOf(DocumentsContract.Document.COLUMN_DOCUMENT_ID), null, null, null
        )?.use { cursor ->
            var found = false
            while (!found && cursor.moveToNext()) found = cursor.getString(0) == id
            found
        } ?: false
        require(containsSource) { "La carpeta seleccionada no contiene el PDF original" }
        copyInto(DocumentsContract.buildDocumentUriUsingTree(tree, id), parent)
        JSObject()
    }

    @Command
    fun openExternalFile(invoke: Invoke) = execute(invoke) {
        val uri = Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri))
        require(uri.scheme == "content")
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, resolver.getType(uri) ?: "application/octet-stream")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
        activity.startActivity(intent)
        JSObject()
    }

    @Command
    fun sharePdf(invoke: Invoke) = execute(invoke) {
        val source = Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri))
        require(source.scheme == "content")
        val cache = File(activity.cacheDir, "shared-pdfs")
        val cutoff = System.currentTimeMillis() - 24 * 60 * 60 * 1000L
        cache.listFiles()?.filter { it.lastModified() < cutoff }?.forEach { it.deleteRecursively() }
        val directory = File(cache, UUID.randomUUID().toString())
        check(directory.mkdirs()) { "No se pudo preparar el PDF para compartir" }
        val displayName = describe(source).optString("name", "").substringAfterLast('/').substringAfterLast('\\')
        val file = File(directory, displayName.takeIf { it.isNotBlank() && it != "." && it != ".." } ?: "documento")
        try {
            val input = resolver.openInputStream(source) ?: error("No se pudo leer el PDF para compartir")
            input.use { stream -> file.outputStream().use { stream.copyTo(it) } }
            val sharedUri = FileProvider.getUriForFile(activity, activity.packageName + ".shared-pdfs", file)
            val intent = Intent(Intent.ACTION_SEND).apply {
                type = resolver.getType(source) ?: "application/octet-stream"
                putExtra(Intent.EXTRA_STREAM, sharedUri)
                clipData = ClipData.newRawUri(file.name, sharedUri)
                addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            }
            activity.startActivity(Intent.createChooser(intent, null))
        } catch (error: Exception) {
            directory.deleteRecursively()
            throw error
        }
        JSObject()
    }

    @Command
    fun moveOriginal(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val source = Uri.parse(requireNotNull(args.uri))
        val tree = Uri.parse(requireNotNull(args.name))
        require(DocumentsContract.isTreeUri(tree))
        val targetParent = DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree))
        val sourceParent = parentOf(source)
        require(sourceParent.authority != targetParent.authority ||
            DocumentsContract.getDocumentId(sourceParent) != DocumentsContract.getDocumentId(targetParent)) {
            "Selecciona una carpeta distinta de la actual"
        }
        val copied = copyInto(source, targetParent)
        if (!DocumentsContract.deleteDocument(resolver, source)) {
            try { DocumentsContract.deleteDocument(resolver, copied) } catch (_: Exception) { /* El original permanece intacto. */ }
            error("Android no permitió eliminar el original; se canceló el traslado")
        }
        describe(copied)
    }

    @Command
    fun deleteOriginal(invoke: Invoke) = execute(invoke) {
        val source = Uri.parse(requireNotNull(invoke.parseArgs(PdfArguments::class.java).uri))
        val deleted = if (DocumentsContract.isDocumentUri(activity, source)) {
            DocumentsContract.deleteDocument(resolver, source)
        } else {
            resolver.delete(source, null, null) > 0
        }
        check(deleted) { "El proveedor no permite eliminar el original" }
        JSObject()
    }

    @Command
    fun openInExplorer(invoke: Invoke) = execute(invoke) {
        val args = invoke.parseArgs(PdfArguments::class.java)
        val source = Uri.parse(requireNotNull(args.uri))
        val target = if (args.name == "true") source else parentOf(source)
        val intent = Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(target, DocumentsContract.Document.MIME_TYPE_DIR)
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
            clipData = ClipData.newUri(resolver, "Carpeta del documento", target)
        }
        try { activity.startActivity(intent) }
        catch (_: android.content.ActivityNotFoundException) {
            error("No hay un explorador de archivos compatible para abrir esta ubicación")
        }
        JSObject()
    }
}
