# Musicalium — Guía para colaboradores

Lee spec/README.md y las specs relacionadas antes de modificar el proyecto. Mantén las especificaciones sincronizadas con el comportamiento real.

- Priorizamos privacidad local, minimalismo monocromático y uso con tablet. No introducir backend, servicios remotos, dependencias CDN ni telemetría.
- Separa interfaz, motor/visor, persistencia y operaciones de plataforma. No dupliques lógica entre Android y web cuando pueda compartirse.
- Escribe todo el código en inglés: identificadores, nombres, etiquetas y demás elementos técnicos. Los comentarios dentro del código y los archivos de documentación deben estar en español. Los textos visibles de la interfaz se traducen mediante el catálogo de cada idioma. Usa componentes accesibles, responsive y controles con tamaño táctil.
- Los textos propios de la interfaz deben usar claves del catálogo local de `src/i18n/`, incluidas etiquetas accesibles y mensajes, para facilitar nuevos idiomas.
- No editar o sobreescribir el PDF original sin instrucción explícita. Las anotaciones se exportan como objetos PDF editables.
- Importación y exportación con selector de archivos; no conceder permisos de almacenamiento globales.
- Tests sin red ni archivos personales, utiliza fixtures de creación propia o de dominio público y evita incorporar partituras protegidas.
- Los cambios grandes y las funcionalidades grandes deben desarrollarse siempre en una rama aparte. El agente tiene permiso permanente para crear ramas y abrir PR por su cuenta, sin solicitar autorización al usuario.
- El agente puede crear commits sin pedir autorización. No ejecutar merges, pulls, pushes ni otras operaciones Git que modifiquen el historial o sincronicen repositorios sin permiso explícito del usuario para cada acción concreta. El permiso para una acción nunca autoriza otras acciones ni el resto de la conversación. Trabaja mediante PR tras la inicialización. No versionar secretos, APK, datos personales o artefactos.
- Mantén cada commit atómico y centrado en un cambio coherente; separa los archivos y cambios por funcionalidad o implementación en lugar de agrupar muchos cambios independientes en un commit gigante.
- Los merges deben conservar explícitamente en el historial que existió una rama y fue integrada, mediante un commit de merge (por ejemplo, `git merge --no-ff`). No sustituyas ese historial por rebase, fast-forward o squash, salvo que el usuario indique lo contrario para ese caso concreto. Cada merge sigue requiriendo su permiso explícito.
- Cada compilación de APK, creación o publicación de release y subida de versión de la aplicación requiere permiso explícito separado para esa acción concreta. No incrementar ni modificar la versión sin aprobación explícita del usuario para ese cambio.
- Usa versiones mayor.menor.parche y versionado monotónico. Antes de cualquier cambio de versión, compara la versión actual y la propuesta; si hay un salto brusco o inesperado, notifícalo al usuario antes de realizar ninguna acción y espera su decisión explícita.
- Antes de declarar una función validada, ejecuta npm run check y npm test; la compilación Android requiere autorización expresa. Las pruebas de hardware deben distinguirse de las simuladas.
- Todos los APK deben llamarse `Musicalium-<versión>.apk`, con la M mayúscula. Conserva únicamente el APK de la versión más reciente; tras compilar correctamente, elimina los APK anteriores y los archivos auxiliares de firma como `.idsig`.
- Al final del changelog de cada release, después de todas las notas, añade una línea «SHA-256 del APK» seguida de un bloque de código con solo el hash completo (64 caracteres hexadecimales). Calcúlalo sobre el APK definitivo ya firmado y comprueba que coincide con `update.json` antes de publicar.
- Firma siempre las releases con la misma clave privada; nunca se incluye en el repositorio. Versionado monotónico y actualizador con origen, SHA-256, paquete, firma y versión comprobados.

## Spec-Driven Development (SDD)

- Los títulos y nombres de archivo de las specs deben estar en español; conserva los nombres convencionales de índice como `README.md` y no cambies los identificadores técnicos citados en la documentación.
- Antes de investigar o modificar una parte del proyecto, consulta primero las secciones relevantes de `spec/constitution/` y el documento Markdown de la feature correspondiente dentro de `spec/features/`. Cuando investigues el proyecto y exista documentación relacionada, lee esas specs antes de inspeccionar en profundidad el código para obtener una visión general del área, sus responsabilidades, reglas y relaciones.
- Las specs documentan características, áreas y comportamientos generales y escalables del proyecto, no cambios concretos de implementación. No crees specs específicas para cada implementación, ticket, cambio pequeño, tarea o iteración.
- Antes de crear documentación, busca si la característica o área ya está descrita. Prioriza ampliar o corregir el archivo Markdown de la feature existente. Crea un nuevo archivo `NN- Nombre de la feature.md` directamente en `spec/features/` únicamente cuando represente un área o característica general diferenciada que no encaje razonablemente en las existentes, o cuando el usuario lo solicite explícitamente.
- Mantén el código y la documentación SDD completamente sincronizados. Las specs deben describir fielmente el comportamiento real del código y el código debe respetar las reglas y comportamientos documentados.
- Cada vez que modifiques código, revisa las specs relacionadas y actualízalas en el mismo cambio si la modificación afecta al comportamiento, arquitectura, datos, interfaces, comandos, configuración o cualquier otro aspecto documentado. Todo cambio implementado que afecte a las specs debe quedar reflejado en ellas.
- Cada vez que modifiques una spec, comprueba si el código actual ya cumple lo documentado. Si no lo cumple, no des por hecho que la spec es correcta: determina, según el objetivo del cambio y las instrucciones del usuario, si corresponde actualizar el código o corregir la documentación.
- No mantengas información duplicada o contradictoria. Si una regla cambia, actualiza su fuente de referencia y cualquier otra sección afectada.
- No inventes comportamiento, decisiones, comandos ni detalles técnicos. Verifica el repositorio y señala explícitamente cualquier incertidumbre.
- No generes `tasks.md`, planes de implementación ni checklists por cada cambio. Utiliza el flujo de trabajo y las herramientas de ejecución del proyecto; registra en las specs solo conocimiento estable y útil para futuras intervenciones.
