# Musicalium

<div align="center">
  <img src="public/logo.png" width="100" alt="Musicalium" />
</div>

Lector y editor de anotaciones PDF para músicos y estudiantes. Una interfaz tranquila, monocromática y orientada a la partitura. Software independiente de código abierto; no afiliado a otras empresas o servicios homónimos.

**Estado:** versión inicial 0.1.0 de código fuente, sin APK ni release binaria publicada. Las pruebas en Android y la primera compilación están pendientes.

## Qué incluye

- Biblioteca local, importación de PDF y copia de trabajo que preserva el original.
- Motor PDFium WebAssembly mediante EmbedPDF, empaquetado con la aplicación.
- Lectura por scroll, páginas horizontales, dos páginas, zoom, miniaturas y búsqueda si existe texto seleccionable.
- Anotaciones PDF editables: texto libre, dibujo, resaltado, subrayado, formas, selección/eliminación y deshacer/rehacer. Exportación a un PDF estándar.
- Modo atril de lectura, navegación y petición de mantener pantalla encendida si la plataforma lo permite.
- Guardado periódico de borradores y restauración de la última página.
- Actualizador Android: consulta opcional y no bloqueante una vez al día; SHA-256, paquete, versión y certificado antes de entregar el APK al instalador oficial.
- Receta Docker para compilar y firmar Android en un contenedor desechable.

No hay servidor, cuenta, telemetría ni descarga de fuentes o motor en tiempo de ejecución. El único tráfico previsto en Android es la consulta y descarga de actualizaciones cuando se habilita. No se descargan documentos desde la red. Los PDFs corruptos, ciertos formularios/XFA, protecciones y documentos cifrados se deberán probar; el buscador no incluye OCR de imágenes escaneadas.

## Desarrollo (cuando decidas empezar)

```bash
npm ci
npm run dev           # interfaz web
npm run check         # comprobación de tipos, sin emitir archivos
npm test              # tests de lógica
```

El lector web utiliza almacenamiento local del navegador, sujeto a cuota y borrado de datos del sitio; una PWA instalable y su caché offline son trabajo futuro. Para Android, iOS o escritorio, la interfaz se reutiliza con Tauri 2. Linux/Windows/macOS/iOS no se han empaquetado aún. iOS necesita macOS y un sistema de firma compatible.

## Android

Consulta [deploy/README.md](deploy/README.md). No se proporciona una clave de firma: genérala una vez, mantenla privada y guarda una copia de seguridad. Antes de distribuir, ejecuta las pruebas y verifica físicamente los flujos principales, incluida la actualización sobre una versión anterior firmada con la misma clave.

```bash
bash deploy/android/build.sh
```

Ese comando es manual y generará el APK solo cuando se ejecute. No instala nada en el equipo aparte de usar Docker y sus imágenes. No publica release, no hace push y no genera una clave automáticamente.

## Arquitectura

```text
src/
  features/
    library/    Biblioteca y documentos recientes
    reader/     Adaptador de EmbedPDF y controles del lector
    updates/    Manifest y pantalla de actualizaciones
  platform/     Operaciones de archivos según plataforma
  storage/      Persistencia IndexedDB y modelo de documentos
  styles/       Identidad visual y diseño adaptativo
src-tauri/      Contenedor nativo y permisos de mínimo alcance
deploy/android/ Docker, script de empaquetado y módulo nativo de instalación
spec/           Decisiones y límites del producto
tests/          Lógica comprobable sin compilar la aplicación
```

[Especificaciones](spec/README.md) · [Changelog](CHANGELOG.md) · [Licencia](LICENSE)

Dependencias: [Tauri](https://v2.tauri.app/), [EmbedPDF](https://www.embedpdf.com/docs/viewer/react) y PDFium, React, Vite, Lucide. Conserva los avisos de licencia de terceros al redistribuirlos.
