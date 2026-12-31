# Stack tecnológico y guía de desarrollo

> Referencia técnica del proyecto. Describe cómo está construido **actualmente**, dónde vive cada responsabilidad y cómo trabajar con él. Los comandos deben ser reales y verificables.

## Tecnologías

| Área | Tecnología / versión | Uso en el proyecto |
|---|---|---|
| Lenguaje(s) | <...> | <...> |
| Runtime | <...> | <...> |
| Framework principal | <...> | <...> |
| Interfaz / cliente | <...> | <...> |
| Backend / API | <...> | <...> |
| Base de datos | <...> | <...> |
| Autenticación | <...> | <...> |
| Almacenamiento | <...> | <...> |
| Testing | <...> | <...> |
| Build / bundling | <...> | <...> |
| Despliegue / hosting | <...> | <...> |

<Elimina las filas que no apliquen y añade las que sean relevantes. Indica versiones cuando afecten a compatibilidad o comandos.>

## Estructura del repositorio

```text
<raíz>/
├── <directorio>/       # <responsabilidad>
├── <archivo>           # <responsabilidad>
└── ...
```

### Puntos de entrada y módulos importantes

| Ruta | Responsabilidad | Cuándo consultarla |
|---|---|---|
| `<ruta>` | <qué contiene y qué controla> | <casos de uso> |
| `<ruta>` | <qué contiene y qué controla> | <casos de uso> |

Describe las relaciones importantes entre módulos. Evita enumerar cada archivo: incluye los puntos que ayudan a orientarse y a localizar una responsabilidad.

## Comandos de terminal

> Prioriza comandos concretos que se utilicen habitualmente en este repositorio. Comprueba los scripts y herramientas existentes antes de documentarlos. Indica desde qué directorio deben ejecutarse y qué hacen.

### Instalación y configuración

```bash
<comando para instalar dependencias>
<comando para preparar variables/configuración local, si aplica>
```

### Desarrollo

```bash
<comando para arrancar el servidor o aplicación>
<comando para ejecutar en otro modo, si existe>
```

### Validación y calidad

```bash
<comando para ejecutar tests>
<comando para ejecutar lint>
<comando para comprobar tipos>
<comando para compilar / build>
```

### Base de datos y servicios

```bash
<comando para iniciar servicios locales>
<comando para migraciones / generación de tipos>
<comando para seed / reset, si aplica>
```

### Operaciones habituales

```bash
<comandos frecuentes propios del proyecto: CLI, deploy, generación, limpieza, etc.>
```

| Comando | Directorio | Propósito / precauciones |
|---|---|---|
| `<comando>` | `<ruta>` | <qué hace y si tiene efectos destructivos> |

<Elimina los bloques que no apliquen. No dejes placeholders en la versión final: si una operación no existe, indícalo o elimina su apartado. Nunca inventes scripts.>

## Flujos de trabajo

### Arranque local
<Pasos mínimos y ordenados para poner el proyecto en marcha, incluyendo requisitos previos.>

### Validación antes de integrar cambios
<Qué comprobaciones se esperan y en qué orden.>

### Despliegue
<Cómo se despliega y qué entorno/proveedor interviene. No incluyas secretos.>

## Datos y dominio

<Resume entidades, modelos, tablas, relaciones e invariantes importantes. Evita duplicar el detalle funcional que ya esté en features.>

- **<Entidad / modelo>:** <responsabilidad, relaciones y reglas importantes.>
- **<Campo / estado>:** <significado o restricción no obvia.>

## Convenciones y patrones

- **Nombres:** <convención real para variables, funciones, componentes, archivos, etc.>
- **Módulos:** <cómo se organiza e importa el código.>
- **Estado y datos:** <patrones de gestión de estado, fetching, caché, etc.>
- **Errores y validación:** <patrón establecido.>
- **Tipos y contratos:** <reglas relevantes.>
- **Idioma y contenido:** <idioma de interfaz, comentarios y documentación.>
- **Dependencias:** <criterio para incorporar o evitar dependencias.>

## Configuración y variables de entorno

| Variable | Obligatoria | Uso | Dónde se configura |
|---|---|---|---|
| `<NOMBRE>` | <sí/no> | <propósito, sin revelar el valor> | <archivo/servicio> |

No escribas valores secretos, tokens ni credenciales. Documenta solo nombres y finalidad.

## Interfaz y diseño

<Solo si existe interfaz gráfica. Documenta el sistema visual real y sus reglas compartidas.>

- **Estilo general:** <...>
- **Colores / tokens:** <...>
- **Tipografía:** <...>
- **Componentes y patrones:** <...>
- **Responsive / accesibilidad:** <...>

## Restricciones técnicas

- <Reglas que no deben romperse.>
- <Compatibilidades o limitaciones conocidas.>
- <Zonas delicadas, migraciones o acciones destructivas que requieren cuidado.>
