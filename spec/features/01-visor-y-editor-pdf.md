# Visor y editor PDF

El lector presenta un PDF local por sesión y permite navegar y crear anotaciones PDF editables. La interfaz React utiliza EmbedPDF y PDFium; las operaciones sobre archivos externos se delegan a la plataforma y el borrador se guarda en IndexedDB. El contenido original de las páginas no se edita y no hay OCR. La [biblioteca](04-panel-principal-y-biblioteca.md) gestiona la selección, importación y reapertura de documentos.

## Apertura y estado

Al abrir un registro se carga su copia de trabajo si existe; en caso contrario se carga la copia local del original. Se restaura la última página guardada. El visor recibe un único documento identificado por el UUID del registro, el idioma activo y la preferencia de tema. Su disposición inicial es vertical y el zoom inicial se ajusta al ancho. La apertura se considera preparada cuando el visor dispone de páginas; hasta entonces se desactivan imprimir, guardar y atril.

El encabezado contiene volver, nombre del documento, imprimir, guardar y atril. El título también permite renombrar el archivo externo. En móvil el título se desplaza horizontalmente para permitir leer el nombre completo sin desplazar los botones. Los avisos de guardado y error aparecen bajo el visor salvo en modo atril.

## Navegación y visualización

El visor ofrece navegación por páginas, zoom, miniaturas y búsqueda en el texto disponible. El menú de vista reúne disposición de página individual, doble página o portada, desplazamiento vertical u horizontal continuo, paso horizontal página a página y rotación en ambos sentidos. La opción de paso página a página configura flujo paginado horizontal sin doble página. No se presupone que los PDF escaneados tengan texto buscable.

En flujo paginado se solicitan imágenes base de la página anterior y la siguiente, cuando existen, con anchos de 320, 480 y 640 píxeles y sin anotaciones. La solicitud se retrasa 200 ms y se cancela al cambiar de página o configuración; es una precarga de caché, no una garantía de renderizado completo ni de rendimiento en todos los dispositivos.

## Modos y herramientas de edición

El visor distingue Ver y Edición. En tamaño compacto se proporciona un selector propio de modo y se oculta la pestaña integrada; la barra de herramientas de edición se desplaza horizontalmente y termina en un único menú de opciones adicionales. En tamaños mayores se usa la barra de modos del visor y las herramientas adicionales se agrupan en un menú.

La barra de acceso rápido contiene rectángulo, línea, nota, enlace, resaltado y tachado de texto, lápiz, resaltador de lápiz, selector de color, texto libre y deshacer y rehacer. El menú adicional ofrece círculo, flecha, polígono, polilínea, subrayado, subrayado ondulado, marcas de inserción y reemplazo de texto y llamada. Las anotaciones se gestionan mediante el motor del visor; las operaciones de historial y las opciones concretas de cada herramienta dependen de EmbedPDF.

El color inicial es negro. El control global solicita un valor hexadecimal de seis dígitos con `#`; un valor incorrecto produce un aviso. El color elegido se aplica a los valores predeterminados configurables de las herramientas, incluidos el color de texto y el de las formas cuando corresponda. Si se cambia el color predeterminado desde una herramienta, se sincroniza también con las demás. La configuración no afirma recolorear las anotaciones existentes.

Están desactivados formularios, adjuntos, firmas, sellos, comentarios, edición de páginas, redacción y medición. La apertura de documentos desde el visor está desactivada. No se abren enlaces externos desde los PDF y están desactivadas las acciones JavaScript y la secuencia de apertura del documento. Crear una anotación de enlace no implica habilitar la apertura de enlaces externos.

## Modo atril

El modo atril oculta el encabezado del lector y las barras principales, de anotación, formas, inserción y paginación del visor. Activa la lectura sin edición y muestra controles flotantes para página anterior, salir de atril y página siguiente. Solicita mantener la pantalla encendida mediante Wake Lock cuando el navegador ofrece la API; el rechazo no impide leer y, al recuperar visibilidad, se vuelve a solicitar si es necesario. Al salir se libera el bloqueo concedido.

Con flujo paginado, disposición horizontal y página individual, un toque breve en el 30 % izquierdo o derecho del área del visor cambia de página. Se descartan toques sobre controles, gestos que superan 250 ms, movimientos superiores a 12 píxeles y punteros que no sean primarios. En esa disposición, los botones y los toques conservan el nivel de zoom y el encuadre relativo en la medida permitida por la página de destino. En otras disposiciones los botones ejecutan los comandos normales de página del visor; los toques laterales no cambian de página.

## Borrador, guardado y renombrado

Mientras el documento está visible, cada cinco segundos se intenta persistir el borrador si hay cambios o ha cambiado la página. Los cambios se serializan como PDF mediante reescritura completa y se guardan como `working`; si solo cambia la página, se actualiza el registro sin regenerar el PDF. Al salir se intenta terminar el guardado pendiente y guardar de nuevo; si falla, el lector permanece abierto. El borrador y la posición se almacenan localmente, sujetos a la disponibilidad y cuota de IndexedDB. No se garantiza el guardado ante cierre abrupto o suspensión antes del siguiente intento.

Guardar fuerza la generación y persistencia de un borrador y después escribe el PDF de trabajo sobre el archivo externo original, sin confirmación adicional. Las anotaciones se conservan como objetos PDF editables; no se aplanan deliberadamente. Tras una escritura satisfactoria se actualiza la copia local del original y se elimina el borrador. En Android se vuelve a leer el archivo escrito y se compara su SHA-256 con los bytes enviados antes de informar de éxito. Si falla la escritura o verificación, se informa del error y se conserva el borrador.

Si Android deniega el permiso de escritura, se ofrece seleccionar de nuevo el documento. Se compara el SHA-256 de su contenido con la copia local original antes de aceptar la nueva URI y escribir. Un documento importado sin origen registrado no puede sobrescribirse mediante este flujo; en web el selector HTML proporciona una copia sin origen escribible. El acceso depende de los permisos y capacidades del proveedor.

Al tocar el título se solicita un nombre; se rechazan nombres vacíos o con separadores de ruta o caracteres de control y se añade `.pdf` si falta. Si el nombre cambia, se renombra el archivo externo y se actualizan nombre y URI locales tras el éxito. Un fallo deja constancia en el aviso y no actualiza el registro.

## Impresión

El botón de imprimir invoca el diálogo del visor, que permite imprimir todas las páginas, la página actual o un rango y elegir si incluir anotaciones. El cuadro se adapta al espacio disponible. La selección final de impresora, orientación y tamaño del papel corresponde al diálogo del sistema Android.

## Límites de validación

Las pruebas de lógica existentes no validan por sí solas el lector en hardware Android. Quedan pendientes pruebas de PDF protegidos o corruptos, formularios/XFA, anotaciones reabiertas, memoria con archivos grandes, lápiz y rechazo de palma, intents Android, pedales Bluetooth y segundo plano. La respuesta del visor, los permisos, Wake Lock y el resultado de impresión dependen de la plataforma y del dispositivo.
