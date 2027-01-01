# Arquitectura

- React, TypeScript y Vite para interfaz; EmbedPDF/PDFium WebAssembly para motor y anotaciones; Tauri 2 como contenedor. Importación y exportación nativas aisladas en platform.
- Biblioteca IndexedDB, registro por UUID con copia del original, copia de trabajo, última página y fechas. Al pulsar Guardar se sobrescribe el original externo sin una confirmación adicional; las operaciones de borrar y mover desde la biblioteca sí confirman. No se guarda nada en la red. El almacenamiento del navegador puede estar sujeto a cuotas.
- El lector monta un documento local por sesión. El motor gestiona los objetos de anotación y genera el PDF con anotaciones estándar. No se rasterizan deliberadamente las anotaciones ni se aplanan al exportar.
- Red solamente para el actualizador Android, con lista de destinos permitidos. Los PDF no pueden abrir enlaces externos desde el visor y se deshabilitan sus scripts de apertura.
- El módulo de actualización nativo valida integridad, versión, identificador y firma; la UI es compartida y la instalación depende de Android.
- Primera versión: APK Android compilado y firmado en Docker; sin validación en dispositivo físico ni build de escritorio o iOS.
