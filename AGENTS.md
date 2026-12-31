# Musicalium — Guía para colaboradores

Lee spec/README.md y las specs relacionadas antes de modificar el proyecto. Mantén las especificaciones sincronizadas con el comportamiento real.

- Priorizamos privacidad local, minimalismo monocromático y uso con tablet. No introducir backend, servicios remotos, dependencias CDN ni telemetría.
- Separa interfaz, motor/visor, persistencia y operaciones de plataforma. No dupliques lógica entre Android y web cuando pueda compartirse.
- Código e identificadores en inglés; interfaz y documentación en español. Usa componentes accesibles, responsive y controles con tamaño táctil.
- No editar o sobreescribir el PDF original sin instrucción explícita. Las anotaciones se exportan como objetos PDF editables.
- Importación y exportación con selector de archivos; no conceder permisos de almacenamiento globales.
- Tests sin red ni archivos personales, utiliza fixtures de creación propia o de dominio público y evita incorporar partituras protegidas.
- No compilar APK, crear release, hacer push a main o merge por iniciativa propia. Solicita permiso explícito para esos pasos. Trabaja mediante PR tras la inicialización. No versionar secretos, APK, datos personales o artefactos.
- Antes de declarar una función validada, ejecuta npm run check y npm test; la compilación Android requiere autorización expresa. Las pruebas de hardware deben distinguirse de las simuladas.
- Firma siempre las releases con la misma clave privada; nunca se incluye en el repositorio. Versionado monotónico y actualizador con origen, SHA-256, paquete, firma y versión comprobados.
