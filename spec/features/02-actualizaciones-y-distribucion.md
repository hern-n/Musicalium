# Actualizaciones y distribución Android

Musicalium puede leer documentos sin conexión. El actualizador integrado es opcional, se ejecuta en Android bajo Tauri y consulta GitHub solo a petición del usuario. Un fallo de consulta o instalación no impide seguir leyendo. En web y escritorio Ajustes muestra la versión y sus notas, pero no ofrece el instalador Android integrado.

La distribución prevista utiliza GitHub Releases y APK firmados con una clave de producción conservada fuera del repositorio. La aplicación no instala de forma silenciosa: Android controla el permiso para solicitar instalaciones y la confirmación. Los permisos y autorizaciones de compilación, versión y publicación se rigen por `AGENTS.md`.

## Pantalla de actualizaciones

En Ajustes, el panel muestra la versión instalada y, en Android, el botón «Buscar actualizaciones». Debajo aparecen las notas de versión. Las notas instaladas proceden de `CHANGELOG.md`, incorporado a la aplicación al compilar: se selecciona la sección cuyo encabezado comienza por la versión de `package.json`. El texto se muestra literalmente, conserva los saltos de línea y parte palabras largas para ajustarse al ancho; no se interpreta como Markdown. El contenido histórico puede incluir hashes.

La consulta se inicia al pulsar el botón, no automáticamente. Si no existe una release accesible mediante el manifiesto o la versión consultada no es superior a la instalada, el panel indica que no hay actualizaciones disponibles. Si existe una versión superior, muestra su número, ofrece «Actualizar» y sustituye temporalmente las notas instaladas por las notas recibidas. Una consulta posterior sin actualización o fallida vuelve a mostrar las notas instaladas. Durante la consulta o instalación se desactivan los botones para evitar operaciones simultáneas.

Los avisos de estado y los diagnósticos de error aparecen dentro del panel, antes de las notas. Si falla la instalación se mantiene la actualización consultada y se muestra el diagnóstico. Los mensajes externos o técnicos pueden estar en otro idioma. La pantalla no constituye una comprobación de integridad del archivo instalado.

## Consulta y manifiesto

El módulo Android solicita `https://github.com/hern-n/musicalium/releases/latest/download/update.json`. Gestiona hasta cinco redirecciones y exige HTTPS, puerto predeterminado o 443, ausencia de credenciales en la URL y destinos permitidos: rutas de release del repositorio en `github.com` o los hosts `release-assets.githubusercontent.com` y `objects.githubusercontent.com`. El tiempo máximo de conexión y lectura es de ocho segundos para cada solicitud; el cuerpo del manifiesto se limita a 128 KiB. Un HTTP 404 se presenta como ausencia de actualizaciones; otras respuestas distintas de 200 y los errores de red o validación producen diagnóstico.

La interfaz analiza JSON con estos campos obligatorios:

| Campo | Validación y significado |
| --- | --- |
| `version` | Cadena numérica `mayor.menor.parche`. |
| `versionCode` | Entero positivo seguro, como máximo 2100000000, igual a `mayor * 1000000 + menor * 1000 + parche`; menor y parche no superan 999. |
| `apkUrl` | URL exacta `https://github.com/hern-n/musicalium/releases/download/v<versión>/Musicalium-<versión>.apk`. |
| `sha256` | Cadena de 64 dígitos hexadecimales; se normaliza a minúsculas. |
| `notes` | Cadena de hasta 20000 caracteres, mostrada como texto plano. |

Solo se ofrece una versión cuyo `versionCode` sea superior al configurado en la aplicación. La validación no interpreta ni limpia el contenido de `notes`: puede contener texto histórico o un hash. La aplicación compara el código, no la fecha de publicación ni la versión textual por orden alfabético.

## Descarga y comprobaciones del APK

Al pulsar «Actualizar», el módulo nativo impide instalaciones simultáneas, valida nuevamente el formato de versión, la URL exacta y el hash, y compara el código propuesto con el realmente instalado. Si Android no permite solicitar instalaciones, abre la pantalla de autorización e indica que se vuelva a pulsar Actualizar tras concederla.

La descarga se realiza por HTTPS y sigue como máximo cinco redirecciones hacia `github.com`, `release-assets.githubusercontent.com` u `objects.githubusercontent.com`; exige respuesta HTTP 200 y limita el archivo a 256 MiB. Se escribe primero un archivo parcial en la caché y se calcula SHA-256 durante la descarga. Si el hash no coincide se rechaza; tras coincidir se renombra a `Musicalium-<versión>.apk`.

Antes de entregar el archivo al instalador, Android debe poder analizar el APK y el módulo comprueba que el identificador de paquete coincide con el instalado, que el código de versión del APK coincide con el manifiesto y es superior al instalado, y que el conjunto de certificados firmantes no está vacío y coincide con el de la aplicación instalada. Después elimina de la caché otros APK y prepara una sesión de `PackageInstaller`. Ante un error se eliminan el parcial y el APK descargado de esa operación y se comunica el diagnóstico. Estas comprobaciones no sustituyen las verificaciones y decisiones del sistema Android.

## Instalación y resultado

El módulo escribe el APK en una sesión de instalación completa, sincroniza la escritura y entrega la sesión a `PackageInstaller`. Android puede solicitar una acción de confirmación; en Android 12 o superior se solicita explícitamente la intervención del usuario. El resultado de la sesión se recibe mediante un receptor interno: el éxito resuelve la operación y el fallo incluye el código y mensaje devueltos por Android. Si no se puede abrir la confirmación o preparar la sesión, se informa del error y se intenta abandonar la sesión. La instalación y la conservación de datos están sujetas al sistema y no se consideran validadas solo por estas comprobaciones.

## Preparación y publicación

Las versiones siguen `mayor.menor.parche` y deben coincidir entre `package.json`, su lockfile, la configuración Tauri y el paquete Rust; el `versionCode` sigue la fórmula anterior. Cada subida de versión, compilación de APK y creación o publicación de release necesita su autorización explícita separada, según `AGENTS.md`.

El flujo documentado en [deploy/README.md](../../deploy/README.md) compila Android en Docker, firma con la clave de producción y verifica la firma. Los APK se llaman `Musicalium-<versión>.apk`. Tras una compilación correcta se conserva en `dist-apk` solo el APK más reciente y se eliminan los `.idsig`. La clave privada y sus credenciales permanecen fuera del repositorio; cambiar o perder la clave puede impedir actualizar instalaciones existentes.

`deploy/android/write-manifest.mjs` toma el APK firmado, comprueba la coherencia de versión entre `package.json` y Tauri, calcula su SHA-256 y genera `update.json`. Para `notes` toma la primera sección de `CHANGELOG.md`; por ello la sección más reciente debe estar primero. El changelog incluido al compilar no debe contener un marcador de hash pendiente. El hash del propio APK solo se conoce después de compilar y firmar; se añade en una línea nueva y separada, en texto plano como `SHA256 del APK: <hash>`, al final de las notas de GitHub y se comprueba que coincida con `update.json`, sin modificar el APK. El manifiesto y el APK se adjuntan a la release estable correspondiente. No se versionan APK ni secretos.

## Validación y límites

La versión 0.1.0 se compiló y firmó localmente y `apksigner` verificó su firma. El repositorio no acredita con ello una prueba de instalación o actualización en hardware Android. Las pruebas de lógica existentes cubren la validación del manifiesto en TypeScript; no prueban la descarga, los certificados, el instalador ni la conservación de datos en un dispositivo real. Deben probarse por separado instalación y actualización en hardware, permisos, firma incorrecta, URL inesperada, versión no superior y errores de red.
