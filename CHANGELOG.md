# Changelog

## 0.6.2 — Pantalla de actualizaciones
- La pantalla de actualizaciones muestra primero la versión instalada y los controles, seguidos de las notas.
- Si hay una versión nueva, se muestran sus notas y el botón para actualizar. Los errores de consulta aparecen en el panel.

## 0.6.1 — Barra del lector y biblioteca en tablet
- En móvil, el título del PDF se desplaza para mostrar el nombre completo y se puede tocar para renombrarlo.
- En tablet, la biblioteca aprovecha mejor el ancho disponible. La barra de cada carpeta reúne Atrás, el título, la búsqueda con lupa y Recargar.

SHA-256 del APK

```
2d4c48a147366dc6f6fe540812b8bcb0af8877bd21992c55ce909c3a178b2bf9
```

## 0.6.0 — Biblioteca en lista y cuadrícula
- En móvil, Ver / Edición usa el tema de Musicalium y la barra de Edición se desliza horizontalmente, con un solo menú de tres puntos al final.
- Los selectores de tema, idioma y color usan controles propios de Musicalium.
- En Android se comparte una copia temporal con permiso de lectura para el destinatario.
- La búsqueda de actualizaciones se inicia solo desde Ajustes.
- Recientes y Carpetas pueden verse en lista o en cuadrícula con miniaturas locales. Las carpetas se abren en una pantalla propia y se pueden quitar de la lista sin borrarlas.

SHA-256 del APK

```
3ac5ed399ae8a6a2c69db3a371b4a2c229a35b6d34bffcc01f53024b8329cdeb
```

## 0.5.2 — Biblioteca y diseño móvil
- Menú contextual más compacto, con opción de compartir PDF mediante Android y confirmaciones por encima.
- La duplicación utiliza el permiso de la carpeta de origen y solicita seleccionarla cuando hace falta.
- Las notas de versión se ajustan al ancho y el selector Ver/Edición queda integrado en la barra del visor en móvil.

SHA-256 del APK

```
7c0ca0e34af88584f855608ee1fa3e117bd8b8a6560a624e05e86b231c3dcac1
```

## 0.5.1 — Menús de biblioteca
- El menú contextual se muestra sobre el contenido sin quedar recortado y está disponible también en los PDF de carpetas.
- En Android se puede solicitar la apertura de la ubicación del archivo en un explorador compatible.

SHA-256 del APK

```
beb88c3205d46929e14da2c077623f539343425924a87820010c12619157f77d
```

## 0.5.0 — Interfaz compacta y acciones de biblioteca
- En pantallas estrechas, el selector del visor muestra el modo actual («Ver» o «Edición») junto a una flecha compacta y sin subrayado.
- Los diálogos de renombrado y confirmación usan el tema de Musicalium; renombrar parte del nombre existente. Guardar sobrescribe directamente el original.
- El diálogo de impresión se adapta a pantallas estrechas y altas. Incluye rango de páginas; orientación y tamaño del papel se eligen en el selector de impresión de Android.
- El menú contextual de Recientes permite renombrar, copiar, mover y eliminar el archivo original; quitarlo de la lista solo elimina los datos locales de Musicalium.
- Se elimina la acción de descargar una copia del PDF.

SHA-256 del APK

```
3d3b429dc34fdebc479c3c43b1a8fe984e77dff87c178d59fb65db93b675b7ed
```

## 0.4.2 — Descargar una copia editada
- El lector permite guardar una copia con el sufijo `-editado.pdf` mediante el selector de archivos.

SHA-256 del APK

```
798dd09f7753b85d9f4b965062a5033e071fccc91d023c1e9499a2cb602bd66a
```

## 0.4.1 — Biblioteca y guardado
- El guardado Android comprueba el contenido del PDF original después de escribirlo y conserva el borrador si no coincide.
- La biblioteca muestra los documentos recientes y permite añadir carpetas mediante el selector de Android, navegar por sus subcarpetas y buscar en ellas.
- Las pulsaciones prolongadas permiten editar el nombre de documentos y carpetas, sujeto a las capacidades del proveedor.
- Los selectores de idioma y tema siguen el estilo de la aplicación.

SHA-256 del APK

```
572c408c9390ec74ba37e7b1fea77dc155f85bd5057d969018dd3bbc28dea840
```

## 0.4.0 — Herramientas y actualizaciones
- Paleta de color compartida para las herramientas de edición.
- Acciones de guardar, imprimir y atril junto al título, y opciones de disposición en el menú de vista.
- Precarga de las páginas adyacentes en lectura página a página.
- Instalación de actualizaciones mediante el instalador de Android, con diagnóstico en caso de error.

SHA-256 del APK

```
0a4b990c4a77f54700b9f5b403d4c9427959ee2cb664969d16b65685eb9fc4fa
```

## 0.3.0 — Ajustes y lectura en atril
- Ajustes reúne Preferencias y Actualizaciones. Preferencias permite elegir tema e idioma: español, inglés o el del sistema.
- Edición prioriza las herramientas rápidas, la paleta y deshacer y rehacer. Las demás herramientas quedan en el menú de tres puntos y el color inicial de las anotaciones es negro.
- El lector distingue el desplazamiento horizontal continuo de la navegación página a página. En modo atril, un toque lateral cambia de página y conserva el zoom y el encuadre.

SHA-256 del APK

```
d100e234adc1fcf40dbb39a014d4e05e4973b0589534bc2d0c8ca0cf2364b40d
```

## 0.2.0 — Edición y preferencias
- Herramientas de anotación y formas reunidas en Edición.
- Apertura de PDF desde Android, nombre del proveedor y guardado confirmado sobre el original cuando hay permiso.
- Doble toque lateral en el modo de página única.
- Ajustes a pantalla completa con tema y notas de las versiones.
- Consulta de actualizaciones con la conexión nativa de Android y diagnóstico visible si falla.

SHA-256 del APK

```
50fc46fe3983b58d2a500a8109cc73a51f4c9868ddfd341883fcc54875a31317
```

## 0.1.0 — Versión inicial
- Biblioteca y lector PDF local, herramientas de anotación, navegación vertical y horizontal.
- Interfaz monocromática cálida, modo atril y exportación de PDF.
- Base nativa Tauri, comprobación de actualizaciones y preparación Docker Android.
