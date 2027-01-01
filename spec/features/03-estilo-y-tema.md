# Estilo y tema

La identidad visual es sobria y monocromática: marfil, grises y grafito para que el documento destaque. La interfaz utiliza estilos locales en `src/styles/app.css`, iconos Lucide y fuentes del sistema (`system-ui`, `-apple-system`, `sans-serif`), sin fuentes remotas. El logo local aparece en la cabecera y la bienvenida. Los colores de anotación se pueden cambiar en la paleta de Edición y su valor inicial es negro.

## Paleta de la aplicación

Las variables CSS siguen la preferencia de tema de Ajustes y se seleccionan según `prefers-color-scheme` en modo del sistema; `color-scheme: light dark` permite adaptar también los controles del sistema.

| Variable | Uso | Claro | Oscuro |
| --- | --- | --- | --- |
| `--paper` | Fondo principal | `#f7f6f2` | `#1b1c1b` |
| `--surface` | Superficies y estados | `#edece8` | `#30312f` |
| `--line` | Bordes y separadores | `#d5d4d0` | `#4a4b48` |
| `--muted` | Texto secundario | `#686863` | `#b5b4b0` |
| `--ink` | Texto principal | `#30312f` | `#f7f6f2` |
| `--primary` | Fondo de acción principal | `#30312f` | `#edece8` |
| `--on-primary` | Texto de acción principal | `#f7f6f2` | `#1b1c1b` |

## Tema del visor

`src/features/reader/config.ts` configura EmbedPDF con la misma preferencia que la aplicación y radio de `6px`. Los tokens del visor se mantienen por separado de las variables CSS:

| Token | Claro | Oscuro |
| --- | --- | --- |
| `background` | `#edece8` | `#1b1c1b` |
| `surface` | `#f7f6f2` | `#30312f` |
| `canvas` | `#d5d4d0` | `#202120` |
| `accent` | `#30312f` | `#edece8` |

El acento general configurado es `#30312f`. El `theme-color` declarado en `index.html` es `#f7f6f2`.

## Composición y controles

La aplicación ocupa `100dvh`, respeta las áreas seguras del dispositivo y evita el desbordamiento exterior. La biblioteca usa márgenes compactos y aprovecha el ancho disponible en tablet; Ajustes ocupa una pantalla completa. El lector ocupa el espacio disponible, su barra admite desplazamiento horizontal y el modo atril oculta la barra y varias herramientas del visor para mostrar controles flotantes de navegación.

Los botones tienen altura mínima de `44px`, radio de `8px`, estados visuales para hover, selección y desactivación, y contorno visible de `2px` para foco de teclado. La acción principal usa los colores `--primary` y `--on-primary`. La bienvenida adapta el tamaño del título con `clamp`; el texto secundario utiliza `--muted` y una altura de línea de `1.55`. El panel de atril usa un borde redondeado de `100px`. Estos valores describen el CSS actual; la usabilidad táctil y el contraste en hardware aún requieren validación.

## Tipografía y jerarquía

No se fija un tamaño base global: `rem` se refiere al tamaño raíz proporcionado por el navegador. Los botones heredan familia, tamaño y estilo del contexto mediante `font: inherit`. Los títulos y párrafos comienzan sin margen predeterminado; los espacios concretos los aportan sus contenedores.

| Elemento | Tamaño | Peso y espaciado |
| --- | --- | --- |
| Marca en cabecera | `1.15rem` | Peso `650`, interletraje `-0.03em` |
| Título de bienvenida | `clamp(1.7rem, 5vw, 2.4rem)` | Interletraje `-0.055em`; peso heredado del estilo del navegador para `h1` |
| Título de documentos | `1.15rem` | Margen inferior `1rem` |
| Nombre del documento en el lector | Heredado | Peso `600`, una línea desplazable en móvil y con puntos suspensivos en pantallas más anchas |
| Mensajes de estado y error | `0.875rem` | Fondo de superficie |
| Botón principal | Heredado | Peso `600` |
| Texto secundario y metadatos | Heredado | `--muted` y altura de línea `1.55` |

Los nombres de documentos en la lista también se limitan a una línea con puntos suspensivos. Las notas de versión conservan espacios y saltos de línea con `white-space: pre-wrap`. No hay una escala tipográfica independiente ni se cargan familias de terceros.

## Espaciado, bordes y estados

Todos los elementos usan `box-sizing: border-box` y el cuerpo tiene margen cero. El CSS define directamente estos valores; no existe todavía una escala centralizada de espaciado o radios.

| Elemento | Espaciado y borde |
| --- | --- |
| Botón estándar | Altura mínima `44px`, relleno vertical `0.55rem` y horizontal `0.85rem`, separación `0.45rem`, borde transparente de `1px`, radio `8px` |
| Barras de marca, lector y ajustes | Separación `0.25rem`, relleno `0.4rem 0.8rem`, borde inferior de `1px` con `--line` |
| Biblioteca | En móvil, relleno adaptable. Desde `600px`, ancho completo con `1rem` de relleno lateral y `0.85rem` vertical |
| Bienvenida | Separación `1rem`; relleno superior `2rem` e inferior `3rem` |
| Fila de documento | Separación `0.5rem` y borde inferior de `1px` con `--line` |
| Estado y error | Relleno `0.5rem 1rem` |
| Ajustes | Pantalla completa con navegación a Preferencias y Actualizaciones |
| Sección de actualizaciones | Cuadrícula con separación `1rem`; panel de versión y controles antes de las notas |
| Controles de atril | Relleno `0.2rem`, separación `0.25rem`, borde `1px`, radio `100px`, distancia inferior `0.5rem` |

En hover y con `aria-pressed=true`, los botones usan fondo `--surface` y borde `--line`. El botón principal usa `--muted` como fondo y `--paper` como texto al pasar el puntero. Los desactivados tienen opacidad `0.5` y cursor predeterminado. El foco visible dibuja un contorno de `2px` del color actual, separado `3px`. Los botones de la barra del lector usan relleno `0.4rem` y no se encogen.

## Disposición por pantalla

- **Contenedor:** columna flexible de altura `100dvh`; aplica las cuatro áreas seguras mediante `env(safe-area-inset-*)`. El contenido exterior no desborda.
- **Cabecera:** marca y acciones se sitúan en extremos opuestos. El logo de marca mide `38 × 38px`, se contiene sin recortarse y se separa `0.5rem` del nombre.
- **Biblioteca:** zona desplazable centrada. La bienvenida es una cuadrícula centrada con logo de `128 × 128px`, título, descripción y acción principal. Debajo aparece la lista sin viñetas ni márgenes; cada fila alinea documento y acción de eliminación horizontalmente. La parte de documento crece y permite truncar el nombre.
- **Lector:** columna flexible con altura mínima cero. El título ocupa el espacio disponible en la barra. Por debajo de `600px`, el título se puede deslizar horizontalmente para leer el nombre completo sin desplazar los botones de la barra. Un toque en el título abre el cuadro de renombrado. El visor ocupa el resto y oculta su propio desbordamiento exterior. Los controles de vista seleccionada usan `aria-pressed` cuando está definido.
- **Atril:** oculta la barra del lector y las partes `toolbar-main`, `toolbar-annotate`, `toolbar-shapes`, `toolbar-insert` y `toolbar-pager` del visor. La navegación se centra horizontalmente sobre el borde inferior, con `z-index: 20` y texto en una línea.
- **Ajustes:** pantalla completa con desplazamiento propio y secciones de Preferencias y Actualizaciones.
- **Mensajes:** estado y error son filas flexibles de superficie secundaria; el error ofrece un botón de cierre y usa `role=alert`, mientras el estado usa `role=status`.

En la cuadrícula de biblioteca, los documentos y las carpetas usan tarjetas con un área de vista previa de proporción 3:4. Las acciones se colocan en la esquina inferior derecha de la vista previa y el nombre va debajo. En lista, se conservan las filas táctiles. La pantalla de carpeta ocupa el espacio de biblioteca y muestra en una sola barra el botón para volver, el título, el buscador con lupa y el botón para recargar. La barra no tiene línea divisoria. El contenido usa la misma preferencia de vista.

## Iconos e imágenes

La aplicación usa `lucide-react`; los iconos heredan el color del texto salvo configuración de la propia biblioteca. Se utilizan `FolderOpen`, `Settings` y `X` en la cabecera; `FileText`, `FolderOpen` y `Trash2` en biblioteca; y `ArrowLeft`, `ScrollText`, `BookOpen`, `Save`, `Maximize`, `ChevronLeft` y `ChevronRight` en el lector. Los iconos con tamaño explícito son `19px` en la acción principal de biblioteca, `23px` en documento, `18px` en eliminación y `20px` en varios controles del lector; el resto usa el tamaño predeterminado de Lucide. Los botones exclusivamente visuales tienen etiquetas accesibles o títulos según el componente; no todos siguen todavía un patrón uniforme de etiquetado.

El archivo `public/logo.png` es el recurso visual compartido por cabecera y bienvenida. Las imágenes decorativas de marca usan texto alternativo vacío y conservan sus proporciones mediante `object-fit: contain`.

## Adaptación y límites

Preferencias permite elegir tema del sistema, claro u oscuro. La elección se guarda localmente. El ancho adaptable, los tamaños con `clamp`, el desplazamiento de la barra y los controles mínimos de `44px` constituyen la adaptación actual. No se ha documentado una validación de contraste, lector de pantalla o interacción táctil en dispositivos físicos; los estilos internos del visor que no se configuran expresamente dependen de EmbedPDF.

En el visor compacto (menos de `600px`), el selector propio de modo queda integrado en la barra del visor bajo el título y presenta «Ver» o «Edición» junto a una flecha cercana. El menú permite cambiar el modo y no dibuja subrayado de selección. En anchuras mayores se conserva el selector integrado de EmbedPDF. Los menús contextuales se montan sobre la página, quedan por encima de las zonas desplazables y se recolocan para mantenerse dentro de la pantalla. Los diálogos propios de confirmación y renombrado usan las variables de tema de la aplicación, bordes y radios locales; el cuadro de impresión de EmbedPDF conserva sus colores del tema y se ensancha para mostrar su contenido. El selector final de impresora es nativo y conserva la apariencia y las opciones de Android.

Los menús, selectores, avisos y cuadros flotantes propios de Musicalium deben usar los colores, bordes, radios y tipografía del tema activo de la aplicación. Esta regla se aplica en todos los tamaños de pantalla y dentro del visor. Evita los selectores nativos del WebView y los cuadros JavaScript del navegador para las acciones de la aplicación. Reutiliza los controles de Musicalium o los componentes temáticos del visor, con botones táctiles y foco visible. Los selectores de archivos, el panel de compartir, la impresión final y el instalador son pantallas del sistema operativo y conservan su apariencia.

Ver / Edición, los selectores de tema e idioma y el cuadro para introducir el color hexadecimal usan superficies y controles temáticos de Musicalium. En el visor compacto, la barra de Edición desplaza sus herramientas horizontalmente. Al final hay un solo menú de tres puntos, con las mismas acciones adicionales que en la barra ancha.

El menú de añadir y el diálogo de edición usan superficies locales, bordes y esquinas redondeadas. El explorador de carpetas usa filas táctiles y un campo de búsqueda con indicador de foco.

Las confirmaciones se muestran por encima del menú contextual. Las notas de versión parten las líneas largas, incluidos los hashes, para ajustarse al ancho disponible.
