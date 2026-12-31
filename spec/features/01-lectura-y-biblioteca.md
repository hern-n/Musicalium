# Lectura y biblioteca

La biblioteca reúne copias locales de documentos PDF para leerlos y anotarlos sin modificar el archivo seleccionado. La interfaz permite importar, abrir documentos recientes y quitar sus copias locales previa confirmación. Los documentos se ordenan por fecha de última apertura; eliminarlos de la biblioteca no elimina el archivo externo.

## Importación y datos

La selección usa el diálogo nativo y el plugin de archivos en Tauri, y un selector HTML en web. Se comprueba que los primeros 1024 bytes contengan `%PDF-`; esta comprobación no valida todo el documento. Cada importación crea un registro IndexedDB independiente con UUID, nombre, PDF original, fechas y última página, además de una copia de trabajo opcional. Importar de nuevo el mismo archivo crea otro registro. El almacenamiento del navegador está sujeto a sus cuotas y políticas de borrado.

## Lector y anotaciones

El lector abre la copia de trabajo si existe y, en caso contrario, el original, y restaura la última página. EmbedPDF ofrece navegación, zoom, miniaturas y búsqueda en texto disponible, además de anotaciones y formas editables. La configuración desactiva formularios, adjuntos, firmas, sellos, comentarios, edición de páginas y apertura de enlaces externos; también deshabilita las acciones JavaScript del PDF. No hay OCR ni edición del contenido original.

La barra permite cambiar entre desplazamiento vertical, horizontal y doble página. El modo atril presenta controles de navegación, pone el visor en lectura y solicita mantener la pantalla encendida cuando existe la API compatible; su concesión depende de la plataforma.

## Guardado y exportación

Cada cinco segundos, mientras el lector está visible, se guarda el borrador si hay cambios o ha cambiado la página. También se puede guardar manualmente y se intenta guardar al volver a la biblioteca; ante un error de guardado la vista permanece abierta. El guardado almacena el PDF generado por el visor como copia de trabajo sin sustituir el original importado.

Exportar genera una copia con sufijo `-anotado.pdf`: Tauri usa un diálogo de guardado y web inicia una descarga del navegador. Se pretende conservar anotaciones como objetos PDF editables, sin aplanarlas deliberadamente; su compatibilidad debe comprobarse en documentos y visores reales.

## Límites de validación

Quedan pendientes las pruebas de PDFs protegidos o corruptos, formularios/XFA, anotaciones reabiertas, memoria con archivos grandes, lápiz y rechazo de palma, intents Android, pedales Bluetooth y segundo plano. La funcionalidad y el comportamiento en hardware Android no se consideran validados por las pruebas de lógica existentes.
