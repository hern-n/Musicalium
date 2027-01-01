# Lectura y biblioteca

La biblioteca reúne copias locales de documentos PDF para leerlos y anotarlos con borradores separados del archivo seleccionado. La interfaz permite importar, abrir documentos recientes y quitar sus copias locales previa confirmación. Los documentos se ordenan por fecha de última apertura; eliminarlos de la biblioteca no elimina el archivo externo.

## Importación y datos

Android utiliza el selector de documentos y admite abrir PDF desde otras aplicaciones. Usa el nombre que informa el proveedor y conserva el permiso cuando este lo permite. Escritorio usa el diálogo nativo y web un selector HTML. Se comprueba que los primeros 1024 bytes contengan `%PDF-`; esta comprobación no valida todo el documento. Cada importación crea un registro IndexedDB independiente con UUID, nombre, PDF original, fechas y última página, además de una copia de trabajo opcional. Importar de nuevo el mismo archivo crea otro registro. El almacenamiento del navegador está sujeto a sus cuotas y políticas de borrado.

## Lector y anotaciones

El lector abre la copia de trabajo si existe y, en caso contrario, el original, y restaura la última página. EmbedPDF ofrece navegación, zoom, miniaturas y búsqueda en texto disponible, además de anotaciones y formas editables reunidas en Edición. La barra prioriza las formas de rectángulo y línea, nota, enlace, resaltado de texto, tachado, lápiz, resaltador de lápiz, paleta, texto libre y deshacer y rehacer. Las demás herramientas de Edición están en el menú de tres puntos. La paleta global comienza en negro y aplica el color elegido a los valores predeterminados de las herramientas con color configurable. La configuración desactiva formularios, adjuntos, firmas, sellos, comentarios, edición de páginas y apertura de enlaces externos; también deshabilita las acciones JavaScript del PDF. No hay OCR ni edición del contenido original.

El menú de vista permite elegir desplazamiento vertical, horizontal continuo o página a página horizontal, además de la disposición de páginas. En modo página a página se precargan imágenes base de la página anterior y la siguiente en la caché del visor; el renderizado detallado y los recursos disponibles siguen dependiendo del dispositivo. La barra del lector incluye guardar, imprimir y modo atril. En modo atril, con página a página horizontal, un toque cerca del borde izquierdo o derecho vuelve o avanza una página aunque esté ampliada. El toque y los botones de avance y retroceso mantienen el nivel de zoom y el encuadre relativo al papel hasta donde permiten los límites de la página de destino. Un arrastre o un gesto con varios dedos no activa el paso de página. El modo atril presenta controles de navegación, pone el visor en lectura y solicita mantener la pantalla encendida cuando existe la API compatible; su concesión depende de la plataforma.

## Guardado y exportación

Cada cinco segundos y al salir del lector se intentan guardar las anotaciones y la posición como borrador local. Guardar pide confirmación antes de sobrescribir el PDF original. Pulsar el título permite renombrar el original y actualiza el nombre de la biblioteca cuando la operación externa tiene éxito. Las dos operaciones necesitan acceso al archivo y dependen de los permisos del proveedor. Los PDF importados antes de registrar el origen deben volver a importarse para editar su archivo externo. El selector HTML solo proporciona una copia local.

## Límites de validación

Quedan pendientes las pruebas de PDFs protegidos o corruptos, formularios/XFA, anotaciones reabiertas, memoria con archivos grandes, lápiz y rechazo de palma, intents Android, pedales Bluetooth y segundo plano. La funcionalidad y el comportamiento en hardware Android no se consideran validados por las pruebas de lógica existentes.

La bienvenida y su acción de apertura se muestran cuando la biblioteca no contiene documentos. Cuando hay documentos, se presenta la lista «Recientes».

## Carpetas Android

El botón de añadir permite seleccionar un documento o una carpeta mediante los selectores de Android. Las carpetas seleccionadas se recuerdan localmente con el permiso concedido por el proveedor. El explorador consulta su contenido, permite navegar por subcarpetas, buscar por nombre en la carpeta visible y actualizar la lista. Reconsulta al volver a la aplicación. Abrir un PDF de una carpeta actualiza la copia del original en la biblioteca, conservando el borrador local si existe. Las pulsaciones prolongadas y el botón de edición permiten cambiar el nombre externo de documentos y carpetas cuando el proveedor lo permite.

Después de escribir un PDF externo en Android, la aplicación lo vuelve a leer y compara su SHA-256 con los bytes escritos antes de informar de éxito. Si el proveedor no concede acceso o la comprobación falla, se conserva el borrador local y se muestra el error. El comportamiento de escritura y renombrado depende del proveedor.

El botón de descarga genera una copia con el sufijo `-editado.pdf` mediante el selector de guardado. En Android se solicita al selector que abra la ubicación del documento original cuando está disponible; el proveedor y la persona eligen el destino final.
