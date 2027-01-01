package es.hernn.musicalium

import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import androidx.core.content.FileProvider
import app.tauri.annotation.Command
import app.tauri.annotation.InvokeArg
import app.tauri.annotation.TauriPlugin
import app.tauri.plugin.Invoke
import app.tauri.plugin.Plugin
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

@InvokeArg
class UpdateArguments {
    lateinit var version: String
    var versionCode: Long = 0
    lateinit var apkUrl: String
    lateinit var sha256: String
}

@TauriPlugin
class UpdatePlugin(private val activity: Activity) : Plugin(activity) {
    @Command
    fun install(invoke: Invoke) {
        val args = invoke.parseArgs(UpdateArguments::class.java)
        Thread {
            if (!args.version.matches(Regex("[0-9]+\\.[0-9]+\\.[0-9]+"))) {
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
                        activity.startActivity(Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + activity.packageName)))
                        invoke.reject("Autoriza a Musicalium a solicitar instalaciones y vuelve a pulsar Actualizar.")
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
                val uri = FileProvider.getUriForFile(activity, activity.packageName + ".updates", apk)
                activity.runOnUiThread {
                    try {
                        activity.startActivity(Intent(Intent.ACTION_VIEW).setDataAndType(uri, "application/vnd.android.package-archive").addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION))
                        invoke.resolve()
                    } catch (e: Exception) { invoke.reject(e.message ?: "No se pudo abrir el instalador") }
                }
            } catch (e: Exception) { partial.delete(); apk.delete(); invoke.reject(e.message ?: "No se pudo actualizar") }
        }.start()
    }

    private fun flags(): Int = if (Build.VERSION.SDK_INT >= 28) PackageManager.GET_SIGNING_CERTIFICATES else PackageManager.GET_SIGNATURES
    private fun version(info: android.content.pm.PackageInfo): Long = if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()
    private fun signers(info: android.content.pm.PackageInfo): Set<String> {
        val signatures = if (Build.VERSION.SDK_INT >= 28) info.signingInfo?.apkContentsSigners else info.signatures
        return signatures?.map { signature -> MessageDigest.getInstance("SHA-256").digest(signature.toByteArray()).joinToString("") { "%02x".format(it) } }?.toSet() ?: emptySet()
    }
}
