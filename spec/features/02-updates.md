# Actualizaciones Android

Distribución fuera de tiendas mediante GitHub Releases. El repositorio es público; no hay credenciales en el binario. El manifiesto de la última release estable contiene version, versionCode, apkUrl, sha256 y notes. La consulta opcional es no bloqueante, como máximo diaria automática; puede reintentarse manualmente.

El instalador solo acepta HTTPS desde GitHub y sus hosts de releases, no ejecuta archivos que no sean APK válidos del paquete es.hernn.musicalium, exige código superior al instalado y certificado idéntico. Android puede solicitar permiso para instalar apps procedentes de esta fuente y la confirmación del usuario. No se promete ausencia de avisos de seguridad. No se usa un instalador silencioso.

Se utiliza la clave de firma de producción conservada fuera de Git. No publicar archivos hasta validar firma y actualización real sobre una versión anterior. Los recursos y el APK no dependen de Internet para leer. Una descarga fallida no bloquea la lectura.

Ver deploy/README.md. En esta versión inicial no se ha compilado ni publicado APK; las pruebas nativas quedan pendientes.
