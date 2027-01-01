# Stack y desarrollo

La interfaz utiliza React 19, TypeScript y Vite 7; el visor usa EmbedPDF 3.11 y PDFium WebAssembly. Tauri 2 proporciona el contenedor nativo y sus plugins de diálogo, archivos y HTTP. El proyecto requiere Node.js 24 o posterior; el paquete Rust declara Rust 1.94 y edición 2021. Las versiones exactas de npm están fijadas en `package-lock.json`.

## Organización

- `src/features/`: biblioteca, lector y actualizaciones; `src/platform/`: operaciones de archivos; `src/storage/`: persistencia; `src/styles/`: estilos.
- `src/i18n/`: catálogo local de mensajes y función de traducción compartida por la interfaz, el almacenamiento y la plataforma.
- `src-tauri/`: configuración, código Rust, capacidades e iconos del contenedor nativo.
- `deploy/android/`: scripts, contenedor y módulo nativo de actualización Android; `deploy/README.md` documenta firma y distribución.
- `tests/`: pruebas de lógica con el ejecutor de Node; `spec/`: documentación viva del proyecto y plantilla reutilizable en `spec/spec_template/`.
- `.gitignore` excluye dependencias, compilaciones, claves y archivos locales; `.gitattributes` normaliza el texto y preserva los recursos binarios entre sistemas operativos. `CLAUDE.md` y `GEMINI.md` remiten a las instrucciones comunes de `AGENTS.md`.

## Comandos

```bash
npm ci
npm run dev
npm run check
npm test
npm run build
```

El servidor de desarrollo escucha en `127.0.0.1:1420`. `npm run check` comprueba tipos sin emitir archivos; `npm test` ejecuta las pruebas locales. `npm run build` comprueba tipos y genera la aplicación web en `dist/`. La compilación Android se realiza mediante `bash deploy/android/build.sh` y requiere autorización explícita para cada ejecución; utiliza el SDK 36 y el lockfile de Rust, y no se ha validado en hardware. Las instrucciones de colaboración, permisos y SDD están en `AGENTS.md`.

## Idioma

Los textos propios de la interfaz se consultan mediante claves en `src/i18n/i18n.ts`, que admite interpolar valores como nombres y versiones. Los catálogos locales `es.ts` y `en.ts` contienen español e inglés. Al iniciar, se usa inglés si el idioma del navegador comienza por `en`; para cualquier otro se usa español. En Preferencias se puede elegir español, inglés o el idioma del sistema. La elección se conserva localmente. El idioma elegido también se aplica al atributo `lang`, a las fechas y a la configuración del visor EmbedPDF. Los mensajes procedentes del módulo nativo Android, errores externos y notas de versión pueden aparecer en otro idioma. Para añadir idiomas hay que ampliar los catálogos y su selección y adaptar esas fuentes externas. Las traducciones se empaquetan localmente y no requieren red.
