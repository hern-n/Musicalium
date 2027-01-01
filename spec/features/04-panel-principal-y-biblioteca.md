# Panel principal y biblioteca

El panel principal organiza el acceso local a documentos recientes y carpetas. El diseño prioriza la lectura en tablet y comparte interfaz entre Android, escritorio y web. Los archivos originales permanecen en sus proveedores; la biblioteca guarda registros y copias locales para el [visor y editor PDF](01-visor-y-editor-pdf.md). No se requiere cuenta ni se envían documentos a un servidor.

## Cabecera y estados

La cabecera muestra la marca, el botón de añadir y Ajustes. Añadir despliega la selección de documento y, en Android, también la de carpeta. Ajustes abre una pantalla con preferencias y actualizaciones; al cerrarla se vuelve al panel. Las preferencias incluyen tema, idioma y presentación de la biblioteca. Los errores generales aparecen en una franja con control para cerrarlos.

Cuando no hay documentos recientes ni carpetas guardadas se muestra la bienvenida con el logo y un botón para abrir un PDF. Si existen elementos, aparecen las secciones Recientes y Carpetas según corresponda. Al entrar en una carpeta se ocultan la bienvenida y los recientes y se presenta su explorador. La ubicación de la carpeta se mantiene al abrir y cerrar el lector durante la sesión.

## Selección, importación y persistencia

Android utiliza el selector de documentos y admite recibir PDF desde otras aplicaciones. En escritorio Tauri se utiliza el diálogo nativo y en web un selector HTML. El selector Android emplea el nombre proporcionado por el proveedor y conserva permisos cuando este lo permite. El selector web solo entrega una copia, sin una ruta externa escribible. Cancelar un selector no crea un registro.

Antes de importar se comprueba que los primeros 1024 bytes contengan `%PDF-`; esto identifica una cabecera posible, pero no valida el PDF completo. Cada importación crea un UUID nuevo, incluso si se vuelve a importar el mismo archivo. El registro de IndexedDB contiene nombre, copia original, origen opcional, copia de trabajo opcional, fecha de creación, última apertura y última página. Se ordenan los recientes por última apertura descendente. Abrir un registro actualiza esa fecha y entra en el lector. Los datos locales están sujetos a la cuota y políticas de almacenamiento del entorno.

Android consulta los documentos recibidos mientras la aplicación está visible y no hay un lector abierto. Un documento recibido se importa como registro nuevo y abre el lector; si Ajustes estaba abierto, se cierra. La compatibilidad con aplicaciones y proveedores externos depende de Android y de los permisos concedidos.

## Recientes y presentación

Cada reciente muestra su nombre, el tamaño de la copia original en MB y la fecha de última apertura según el idioma activo. Abrirlo carga su borrador si existe. El botón de papelera junto al registro lo quita de la biblioteca sin confirmación: elimina su registro y copias locales, incluido el borrador, pero no borra el original externo.

En Preferencias, Vista de biblioteca permite elegir lista o cuadrícula; se guarda localmente y la lista es la opción inicial. La elección se aplica a recientes, carpetas guardadas y contenido de carpetas. En cuadrícula los PDF muestran una miniatura local de la primera página y las carpetas un icono. Las miniaturas se solicitan para elementos visibles o próximos, se procesan en una cola y se utiliza un icono si todavía no están disponibles o falla su generación. Para recientes se prefiere la copia de trabajo. Las vistas previas dependen de los recursos y permisos disponibles.

## Carpetas Android

Añadir carpeta abre el selector de Android. Se recuerda la referencia y el permiso disponible; una misma referencia de árbol no se añade dos veces. Una carpeta guardada se puede abrir, renombrar, mostrar en un explorador compatible o quitar de la lista. Quitarla solo elimina la referencia local: no borra la carpeta ni su contenido.

Al entrar aparece una pantalla con Atrás, nombre de la carpeta actual, búsqueda y recarga. Las subcarpetas se pueden navegar sucesivamente; Atrás sube un nivel o vuelve al panel desde la raíz. La búsqueda filtra por nombre, sin distinguir mayúsculas y minúsculas, los elementos del nivel mostrado; no busca de manera recursiva. Se ordenan primero las carpetas y después los archivos por nombre. Se informa de una carpeta vacía o de un error de lectura. El contenido se vuelve a consultar al recuperar el foco o la visibilidad y mediante Recargar.

Al abrir un PDF de carpeta se lee del proveedor. Si ya hay un reciente con la misma URI, se actualizan su nombre y copia original conservando su posible borrador; si no, se importa un registro nuevo. Otros archivos solicitan su apertura a una aplicación Android compatible. La visualización y las operaciones dependen del proveedor y del permiso retenido.

## Menús y operaciones sobre archivos

Una pulsación larga de 600 ms, el menú contextual del dispositivo o el botón de tres puntos abre las acciones del elemento. El menú flotante se posiciona dentro de la pantalla. Las acciones disponibles dependen del tipo de elemento y de la plataforma; el resultado depende también de las capacidades del proveedor.

Los recientes ofrecen renombrar, copiar o mover el original, quitar el registro y eliminar el original; en Android también se puede solicitar la ubicación y compartir. Renombrar conserva o añade la extensión `.pdf` y actualiza el registro si el proveedor realiza la operación. La eliminación del original requiere confirmación y, tras su éxito, elimina el registro correspondiente. Mover solicita una carpeta de destino y confirmación; tras el éxito actualiza la referencia local. Copiar crea un nombre libre junto al original con sufijos numéricos cuando hace falta. Para un documento seleccionado individualmente, Android puede solicitar la carpeta de origen y comprobar que contiene el archivo antes de copiar.

En el explorador, las carpetas ofrecen abrir su ubicación y renombrar; las raíces guardadas también ofrecen quitarse de la lista. Los archivos ofrecen además copiar, mover, compartir y eliminar. Al renombrar, mover o eliminar un archivo de carpeta se actualizan o eliminan los registros locales que referencian su URI cuando corresponde. El traslado crea y verifica una copia de destino antes de eliminar el origen. Fallos de acceso, escritura o eliminación se notifican y dependen del proveedor.

Compartir en Android utiliza el selector del sistema y una copia temporal del archivo original con permiso de lectura para el destinatario. Al compartir de nuevo se eliminan las copias temporales de más de un día. Esta operación comparte el original externo, no afirma incluir un borrador local aún no guardado.

## Límites de validación

El comportamiento de selectores, proveedores, permisos persistentes, apertura externa y operaciones sobre archivos requiere validación en dispositivos y proveedores Android reales. La comprobación de cabecera no garantiza que el motor pueda abrir un documento. La pérdida del almacenamiento local puede eliminar recientes y borradores; quitar un reciente también elimina su copia local.
