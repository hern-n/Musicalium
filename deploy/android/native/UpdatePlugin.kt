package es.hernn.musicalium

import android.app.Activity
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.IntentFilter
import android.content.pm.PackageInstaller
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.content.ContextCompat
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest
import java.util.UUID
import java.util.concurrent.atomic.AtomicBoolean

@InvokeArg
class UpdateArguments {
    lateinit var version: String
    var versionCode: Long = 0
    lateinit var apkUrl: String
    lateinit var sha256: String
}

@TauriPlugin
class UpdatePlugin(private val activity: Activity) : Plugin(activity) {
    private val installing = AtomicBoolean(false)
    @Command
    fun check(invoke: Invoke) {
        Thread {
            try {
                val result = fetchManifest()
                invoke.resolve(result)
            } catch (error: Exception) {
                invoke.reject(error.stackTraceToString())
            }
        }.start()
    }

    private fun fetchManifest(): app.tauri.plugin.JSObject {
        var url = URL("https://github.com/hern-n/musicalium/releases/latest/download/update.json")
        repeat(6) { attempt ->
            val allowed = when (url.host) {
                "github.com" -> url.path == "/hern-n/musicalium/releases/latest/download/update.json" ||
                    url.path.matches(Regex("/hern-n/musicalium/releases/download/v[0-9]+\\.[0-9]+\\.[0-9]+/update\\.json", RegexOption.IGNORE_CASE))
                "release-assets.githubusercontent.com", "objects.githubusercontent.com" -> true
                else -> false
            }
            require(url.protocol == "https" && url.port in setOf(-1, 443) && url.userInfo == null && allowed) {
                "Redirección de actualización no autorizada: ${url.host}"
            }
            val connection = url.openConnection() as HttpURLConnection
            try {
                connection.instanceFollowRedirects = false
                connection.connectTimeout = 8000
                connection.readTimeout = 8000
                val status = connection.responseCode
                if (status in setOf(301, 302, 303, 307, 308)) {
                    check(attempt < 5) { "Demasiadas redirecciones al consultar update.json" }
                    url = URL(url, connection.getHeaderField("Location") ?: error("Redirección sin Location"))
                } else {
                    val result = app.tauri.plugin.JSObject()
                    result.put("status", status)
                    if (status == 200) {
                        val bytes = connection.inputStream.use { input ->
                            val output = java.io.ByteArrayOutputStream()
                            val buffer = ByteArray(8192)
                            while (true) {
                                val count = input.read(buffer)
                                if (count < 0) break
                                require(output.size() + count <= 128 * 1024) { "update.json supera 128 KiB" }
                                output.write(buffer, 0, count)
                            }
                            output.toByteArray()
                        }
                        result.put("body", bytes.toString(Charsets.UTF_8))
                    }
                    return result
                }
            } finally { connection.disconnect() }
        }
        error("No se pudo completar la consulta de update.json")
    }

    @Command
    fun install(invoke: Invoke) {
        val args = invoke.parseArgs(UpdateArguments::class.java)
        if (!installing.compareAndSet(false, true)) {
            invoke.reject("Ya hay una actualización en curso")
            return
        }
        Thread {
            if (!args.version.matches(Regex("[0-9]+\\.[0-9]+\\.[0-9]+"))) {
                installing.set(false)
                invoke.reject("Versión inválida")
                return@Thread
            }
            val directory = File(activity.cacheDir, "updates").apply { mkdirs() }
            val partial = File(directory, "update.part")
            val apk = File(directory, "Musicalium-${args.version}.apk")
            try {
                require(args.apkUrl == "https://github.com/hern-n/musicalium/releases/download/v${args.version}/Musicalium-${args.version}.apk") { "Origen no autorizado" }
                require(args.sha256.matches(Regex("[a-fA-F0-9]{64}"))) { "Hash inválido" }
                val pm = activity.packageManager
                if (!pm.canRequestPackageInstalls()) {
                    activity.runOnUiThread {
                        installing.set(false)
                        try {
                            activity.startActivity(Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.packageName)))
                            invoke.reject("Autoriza a Musicalium a solicitar instalaciones y vuelve a pulsar Actualizar.")
                        } catch (error: Exception) { invoke.reject(error.stackTraceToString()) }
                    }
                    return@Thread
                }
                val installed = pm.getPackageInfo(activity.packageName, flags())
                require(args.versionCode > version(installed)) { "La versión no es más reciente" }
                val digest = MessageDigest.getInstance("SHA-256")
                var current = URL(args.apkUrl)
                var connection: HttpURLConnection? = null
                for (i in 0..5) {
                    require(current.protocol == "https" && current.host in setOf("github.com", "release-assets.githubusercontent.com", "objects.githubusercontent.com")) { "Redirección no autorizada" }
                    val conn = current.openConnection() as HttpURLConnection
                    conn.instanceFollowRedirects = false
                    conn.connectTimeout = 15000; conn.readTimeout = 30000
                    val status = conn.responseCode
                    if (status in 300..399) {
                        val destination = conn.getHeaderField("Location") ?: error("Redirección inválida")
                        conn.disconnect()
                        current = URL(current, destination)
                    } else {
                        require(status == 200) { "Descarga no disponible" }
                        connection = conn
                        break
                    }
                }
                val conn = connection ?: error("Demasiadas redirecciones")
                try {
                    conn.inputStream.use { input -> partial.outputStream().use { output ->
                        val buffer = ByteArray(65536)
                        var total = 0L
                        while (true) {
                            val count = input.read(buffer)
                            if (count < 0) break
                            total += count
                            require(total <= 256L * 1024 * 1024) { "APK demasiado grande" }
                            digest.update(buffer, 0, count)
                            output.write(buffer, 0, count)
                        }
                    } }
                } finally { conn.disconnect() }
                val hash = digest.digest().joinToString("") { "%02x".format(it) }
                require(hash.equals(args.sha256, ignoreCase = true)) { "La descarga no coincide con su SHA-256" }
                if (apk.exists()) apk.delete()
                require(partial.renameTo(apk)) { "No se pudo guardar el APK" }
                val incoming = pm.getPackageArchiveInfo(apk.absolutePath, flags()) ?: error("APK inválido")
                require(incoming.packageName == installed.packageName) { "Identificador diferente" }
                require(version(incoming) == args.versionCode && version(incoming) > version(installed)) { "Código de versión inválido" }
                require(signers(incoming).isNotEmpty() && signers(incoming) == signers(installed)) { "Firma no reconocida" }
                directory.listFiles()?.filter { it.isFile && it.extension.equals("apk", ignoreCase = true) && it != apk }?.forEach { it.delete() }
                stageInstall(apk, invoke)
            } catch (error: Exception) {
                partial.delete()
                apk.delete()
                installing.set(false)
                invoke.reject(error.stackTraceToString())
            }
        }.start()
    }

    private fun stageInstall(apk: File, invoke: Invoke) {
        val context = activity.applicationContext
        val installer = context.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        params.setAppPackageName(context.packageName)
        params.setSize(apk.length())
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED)
        val sessionId = installer.createSession(params)
        val action = "${context.packageName}.UPDATE_RESULT.${UUID.randomUUID()}"
        val intent = Intent(action).setPackage(context.packageName)
        var callback: PendingIntent? = null
        var registered = false
        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context, result: Intent) {
                if (result.action != action) return
                val status = result.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE)
                if (status == PackageInstaller.STATUS_PENDING_USER_ACTION) {
                    try {
                        @Suppress("DEPRECATION")
                        val confirmation = result.getParcelableExtra<Intent>(Intent.EXTRA_INTENT)
                            ?: error("Android no devolvió la pantalla de confirmación")
                        activity.startActivity(confirmation)
                    } catch (error: Exception) {
                        finish()
                        runCatching { installer.abandonSession(sessionId) }
                        invoke.reject(error.stackTraceToString())
                    }
                    return
                }
                finish()
                if (status == PackageInstaller.STATUS_SUCCESS) invoke.resolve()
                else invoke.reject("PackageInstaller ($status): ${result.getStringExtra(PackageInstaller.EXTRA_STATUS_MESSAGE).orEmpty()}")
            }

            private fun finish() {
                context.unregisterReceiver(this)
                callback?.cancel()
                installing.set(false)
            }
        }
        try {
            installer.openSession(sessionId).use { session ->
                apk.inputStream().use { input ->
                    session.openWrite("base.apk", 0, apk.length()).use { output ->
                        input.copyTo(output)
                        session.fsync(output)
                    }
                }
                ContextCompat.registerReceiver(context, receiver, IntentFilter(action), ContextCompat.RECEIVER_NOT_EXPORTED)
                registered = true
                val flags = PendingIntent.FLAG_UPDATE_CURRENT or
                    (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
                val result = PendingIntent.getBroadcast(context, sessionId, intent, flags)
                callback = result
                session.commit(result.intentSender)
            }
        } catch (error: Exception) {
            if (registered) context.unregisterReceiver(receiver)
            callback?.cancel()
            runCatching { installer.abandonSession(sessionId) }
            throw error
        }
    }

    private fun flags(): Int = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
    private fun version(info: android.content.pm.PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
    private fun signers(info: android.content.pm.PackageInfo): Set<String> {
        val signatures = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures
        return signatures?.map { signature -> MessageDigest.getInstance("SHA-256").digest(signature.toByteArray()).joinToString("") { "%02x".format(it) } }?.toSet() ?: emptySet()
    }
}
