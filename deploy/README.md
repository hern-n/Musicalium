# Compilación Android aislada con Docker

La imagen y el primer APK de la versión 0.1.0 se han construido y firmado localmente. Todavía no se han probado en un dispositivo Android ni publicado.

Requisitos del anfitrión: Docker Engine, Bash, un equipo x86-64 y espacio para la imagen de herramientas. El Dockerfile fija Node 24, Rust 1.94, Android command-line tools, NDK 28, SDK y Build Tools 36. La imagen se construye solo bajo solicitud expresa. El script configura la plantilla Android generada para compilar con el SDK 36 instalado. No se compila para iOS dentro de Docker Linux.

## Clave de producción (una sola vez)

Crea el directorio `secrets/android` (ignorado por Git). Puedes usar un JDK local o un contenedor JDK efímero:

```bash
mkdir -p secrets/android
docker run --rm -it --user "$(id -u):$(id -g)" -v "$PWD/secrets/android:/signing" eclipse-temurin:17-jdk \
  keytool -genkeypair -v -keystore /signing/release.jks -alias musicalium -keyalg RSA -keysize 3072 -validity 10000
```

Crea `secrets/android/signing.env` con permisos 600. Usa valores privados, sin incluir ejemplos como contraseñas reales:

```dotenv
ANDROID_KEY_ALIAS=musicalium
ANDROID_KEYSTORE_PASSWORD=
ANDROID_KEY_PASSWORD=
```

No compartas ni subas el JKS o sus contraseñas. Mantén copia segura; perder la clave puede impedir actualizaciones sobre instalaciones existentes.

## Compilación

```bash
bash deploy/android/build.sh
```

El checkout se monta en solo lectura. El script copia únicamente el proyecto a un directorio temporal del contenedor, ejecuta la inicialización de Android, incorpora el módulo nativo y los recursos de icono, compila, alinea y firma el APK. El contenedor se elimina (`--rm`). Salidas: `dist-apk/Musicalium-<versión>.apk`, `update.json` y `Cargo.lock`. Tras generar y verificar el APK, se eliminan de `dist-apk` los APK anteriores y los archivos `.idsig`. El lockfile de Rust se conserva en `src-tauri/Cargo.lock`; npm también tiene lockfile. La imagen local puede conservarse para acelerar futuras compilaciones, o borrarse con `docker image rm musicalium-android:local`. No genera artefactos en `src-tauri/gen` ni instala SDK/NDK/Rust en tu sistema.

## Publicación y actualizador

1. Subir versiones en package.json, package-lock.json, Cargo.toml y tauri.conf.json; `versionCode = major*1000000+minor*1000+patch`. Minor y patch menores de 1000. No decrecer.
2. Actualizar CHANGELOG.md, revisar y ejecutar pruebas. Compilar y firmar con la misma clave.
3. Revisar la salida de apksigner y probar el APK en la tablet, tanto instalación como actualización de la versión precedente.
4. Crear **manualmente** la release estable `v<version>` en GitHub con los dos archivos `Musicalium-<versión>.apk` y `update.json` (publicar después de adjuntar ambos). No incorporar el APK al árbol Git.
5. La app consulta únicamente el manifiesto de esa release, compara el código de versión y permite actualizar. El instalador comprueba SHA-256, identificador y certificados de firma. La instalación queda sujeta al instalador y autorizaciones de Android; no intenta evadir Play Protect. No abrir otros enlaces automáticamente.
6. Si una descarga u origin no coincide, se rechaza; la versión instalada y los archivos siguen intactos.

Prueba especialmente la compatibilidad de WebView, persistencia al reiniciar, permisos SAF de importación/exportación, actualización con datos existentes, firma incorrecta, URL inesperada, actualización de igual versión y fallo de red.
