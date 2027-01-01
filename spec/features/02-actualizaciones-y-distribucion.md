# Actualizaciones y distribución Android

Los APK se denominan `Musicalium-<versión>.apk`, con la M mayúscula. La compilación conserva en `dist-apk` solo el APK más reciente y elimina los archivos `.idsig`; el actualizador limpia los APK anteriores de su caché tras validar el nuevo. La distribución prevista usa GitHub Releases y una clave de firma de producción conservada fuera del repositorio. La aplicación puede leer documentos sin red; el actualizador es opcional y sus fallos no bloquean la lectura. No hay instalador silencioso: Android controla los permisos y la confirmación de instalación.

## Consulta de versiones

La sección Actualizaciones de Ajustes muestra la versión instalada y sus notas. Si hay una actualización disponible, muestra también sus notas. Además, en Android bajo Tauri, permite consultar actualizaciones o activar la consulta automática. La preferencia y la fecha del último intento se guardan en `localStorage`; la comprobación automática está activada por defecto, se programa al mostrar la biblioteca y al recuperar la conexión, aunque Ajustes esté cerrado, y se limita a una vez cada 24 horas cuando hay conexión. La comprobación manual puede repetirse. En web y escritorio se muestra información, sin instalador integrado.

El módulo nativo de Android descarga `update.json` de la última release estable del repositorio configurado. El manifiesto contiene `version`, `versionCode`, `apkUrl`, `sha256` y `notes`. La interfaz valida sus tipos, el formato mayor.menor.parche, la relación `versionCode = major * 1000000 + minor * 1000 + patch`, los límites de versión, el hash y la URL exacta del APK de esa versión. Solo ofrece versiones con código superior al configurado en la aplicación. La consulta limita las redirecciones HTTPS a GitHub y sus servidores de archivos. Si falla, la página muestra el diagnóstico técnico debajo del aviso.

## Descarga e instalación

Al solicitar la actualización, el módulo Android comprueba la URL y el hash, exige permiso para solicitar instalaciones y compara el código propuesto con el instalado. Descarga por HTTPS con redirecciones limitadas a los hosts de GitHub permitidos y tamaño máximo de 256 MiB. Después verifica SHA-256, paquete, código de versión y certificados frente a la instalación actual, y escribe el APK en una sesión de `PackageInstaller`. Android presenta la confirmación y devuelve el resultado; si la sesión falla, Ajustes muestra su código y mensaje.

## Publicación y validación

Las versiones y el `versionCode` deben mantenerse coherentes en los archivos de configuración; la receta de firma, compilación y publicación está en [deploy/README.md](../../deploy/README.md). Debe utilizarse siempre la misma clave privada. Las autorizaciones para compilación, cambios de versión y publicación se rigen por `AGENTS.md`.

La versión 0.1.0 se ha compilado y firmado localmente; `apksigner` ha verificado su firma. No se ha probado en un dispositivo Android. Las pruebas existentes cubren la validación del manifiesto en TypeScript, no la descarga, instalación ni actualización en un dispositivo real.
