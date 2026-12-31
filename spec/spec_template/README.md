# SDD — Documentación viva del proyecto

Plantilla para trabajar con **Spec-Driven Development (SDD)** usando documentación funcional y técnica que describe el proyecto de forma continua.

La documentación no es una colección de planes de implementación ni una lista de tareas. Su objetivo es ofrecer al agente y a las personas una **visión fiable, rápida y mantenible de cómo funciona el proyecto**: qué problema resuelve, con qué tecnologías está construido y cómo se comportan sus principales características y áreas.

## Principios

1. **Documentar el sistema, no cada cambio.** Las specs describen características, áreas y comportamientos generales; no se crea una spec por cada ticket, ajuste o implementación.
2. **Una fuente de verdad por área.** Las características relacionadas se documentan juntas en el documento Markdown de la feature correspondiente dentro de `features/`, sin carpetas ni tríos de archivos por feature.
3. **Documentación viva.** El código y las specs deben mantenerse completamente sincronizados. Un cambio en uno exige revisar y actualizar el otro.
4. **Reutilizar antes que fragmentar.** Antes de crear una nueva sección o documento, busca si la información encaja en una spec existente y amplíala.
5. **Contexto antes que exploración.** Al investigar una parte del proyecto, consulta primero las specs relacionadas para entender su propósito y funcionamiento antes de profundizar en el código.
6. **La documentación describe el estado real.** No presentes como implementado algo que solo está propuesto o parcialmente desarrollado.

## Estructura

```text
spec/
├── README.md
├── constitution/
│   ├── mission.md          # Propósito, usuarios, principios y dirección general
│   └── tech-stack.md       # Stack, estructura, comandos y convenciones reales
└── features/
    ├── 01- Nombre de la feature.md
    ├── 02- Nombre de otra feature.md
    └── ...
```

### `constitution/mission.md`

Define qué es el proyecto, para quién existe, qué necesidad cubre, sus principios y sus límites. Puede incluir una **dirección futura orientativa** muy breve, pero no debe convertirse en un roadmap de tareas ni competir con la documentación de features.

### `constitution/tech-stack.md`

Es la guía técnica de referencia. Debe reflejar las tecnologías y versiones relevantes, la estructura real del repositorio, los archivos y módulos importantes, los comandos habituales (especialmente los de terminal), los flujos de desarrollo, las convenciones y las restricciones.

Incluye comandos ejecutables y específicos del proyecto siempre que sea posible. No inventes comandos: comprueba `package.json`, scripts, gestores de paquetes, configuración y documentación existentes.

### `features/`

Contiene **un documento Markdown plano por cada característica o área funcional general**. Cada feature es un solo archivo llamado `NN- Nombre de la feature.md` directamente dentro de `features/`, sin carpeta propia ni subcarpetas con su mismo nombre. El prefijo numérico permite mantener un orden estable y legible.

No crees subcarpetas ni archivos auxiliares por sistema: el documento Markdown principal debe concentrar la explicación funcional. Añade material relacionado (diagramas, contratos, ejemplos) solo cuando realmente sea necesario y coloca los archivos en `features/` junto al documento de la feature.

Las features no son specs de implementaciones concretas. Cada documento describe el propósito, funcionamiento, capacidades, reglas, datos, relaciones y consideraciones de mantenimiento de un área general del proyecto. No se crean archivos separados de spec, plan y tasks, ni checklists de implementación.

## Cómo inicializar esta plantilla en un proyecto

1. Copia `spec/` en la raíz del repositorio.
2. Investiga el proyecto existente antes de redactar: revisa estructura, manifiestos, configuración, scripts, modelos, rutas, componentes y documentación disponible.
3. Completa `constitution/mission.md` a partir del propósito real del proyecto. Si no se conoce algo, indícalo como pendiente de confirmar en lugar de inventarlo.
4. Completa `constitution/tech-stack.md` con el stack real, el mapa del repositorio y comandos verificados.
5. Crea un documento `NN- Nombre de la feature.md` directamente en `features/` (sin carpeta propia) por cada área funcional general que ya exista. Prioriza explicar el funcionamiento real sobre enumerar funcionalidades de forma superficial. Añade recursos relacionados solo cuando sean necesarios y coloca los archivos en `features/` junto al documento de la feature.
6. Crea o actualiza el `AGENTS.md` de la raíz incorporando íntegramente las instrucciones de la sección siguiente. Si ya existe, integra las reglas sin borrar ni sobrescribir instrucciones válidas.
7. Comprueba que las rutas, comandos, tecnologías y comportamientos documentados coinciden con el repositorio.

## Instrucciones que deben añadirse a `AGENTS.md`

Al inicializar SDD, añade al `AGENTS.md` del proyecto un apartado equivalente a este (adaptando únicamente las rutas si la estructura cambia):

```md
## Spec-Driven Development (SDD)

- Antes de investigar o modificar una parte del proyecto, consulta primero las secciones relevantes de `spec/constitution/` y el documento Markdown de la feature correspondiente dentro de `spec/features/`. Cuando investigues el proyecto y exista documentación relacionada, lee esas specs antes de inspeccionar en profundidad el código para obtener una visión general del área, sus responsabilidades, reglas y relaciones.
- Las specs documentan características, áreas y comportamientos generales del proyecto. No crees specs específicas para cada implementación, ticket, cambio pequeño, tarea o iteración.
- Antes de crear documentación, busca si la característica o área ya está descrita. Prioriza ampliar o corregir el archivo Markdown de la feature existente. Crea un nuevo archivo `NN- Nombre de la feature.md` directamente en `features/` únicamente cuando represente un área o característica general diferenciada que no encaje razonablemente en las existentes, o cuando el usuario lo solicite explícitamente.
- Mantén el código y la documentación SDD completamente sincronizados. Las specs deben describir fielmente el comportamiento real del código y el código debe respetar las reglas y comportamientos documentados.
- Cada vez que modifiques código, revisa las specs relacionadas y actualízalas en el mismo cambio si la modificación afecta al comportamiento, arquitectura, datos, interfaces, comandos, configuración o cualquier otro aspecto documentado.
- Cada vez que modifiques una spec, comprueba si el código actual ya cumple lo documentado. Si no lo cumple, no des por hecho que la spec es correcta: determina, según el objetivo del cambio y las instrucciones del usuario, si corresponde actualizar el código o corregir la documentación.
- No mantengas información duplicada o contradictoria. Si una regla cambia, actualiza su fuente de referencia y cualquier otra sección afectada.
- No inventes comportamiento, decisiones, comandos ni detalles técnicos. Verifica el repositorio y señala explícitamente cualquier incertidumbre.
- No generes `tasks.md`, planes de implementación ni checklists por cada cambio. Utiliza el flujo de trabajo y las herramientas de ejecución del proyecto; registra en las specs solo conocimiento estable y útil para futuras intervenciones.
```

## Flujo de trabajo recomendado

### Al empezar una sesión o investigar un área

1. Lee `mission.md` y las partes pertinentes de `tech-stack.md`.
2. Busca en el documento Markdown de la feature correspondiente dentro de `features/` la característica o área relacionada y léela antes de profundizar en el código.
3. Inspecciona después los archivos concretos para verificar cómo está implementado actualmente.
4. Si detectas diferencias entre documentación y código, determina cuál refleja el comportamiento deseado y resuelve la discrepancia; no asumas automáticamente que una de las dos fuentes es correcta.

### Al implementar o modificar algo

1. Identifica qué área funcional y qué reglas documentadas se ven afectadas.
2. Consulta sus specs antes de cambiar el código.
3. Implementa y valida el cambio con los comandos reales del proyecto.
4. Actualiza las secciones existentes de el documento Markdown de la feature correspondiente dentro de `features/` y, si procede, `tech-stack.md` o `mission.md`.
5. Revisa que documentación y código queden sincronizados.

### Al añadir una característica general nueva

1. Comprueba primero si pertenece a un área ya documentada.
2. Si encaja, amplía el documento Markdown de esa feature; evita crear otro por conveniencia.
3. Si es un área realmente independiente, crea un documento `NN- Nombre de la feature.md` directamente en `features/` (sin carpeta propia).
4. Documenta su propósito, comportamiento, reglas, interacciones, datos y casos relevantes según corresponda.
5. No añadas un plan, tareas ni una spec de implementación temporal.

## Criterios de calidad

- **Precisión:** todo lo descrito debe estar respaldado por el proyecto o marcado como pendiente de confirmar.
- **Orientación:** una persona o agente nuevo debe poder entender rápidamente dónde está cada cosa y cómo funciona.
- **Nivel adecuado:** suficiente detalle para trabajar con seguridad, sin convertir la documentación en una copia del código.
- **Mantenibilidad:** evita duplicación, historiales de cambios extensos y listas de tareas caducadas. Mantén un documento principal por feature y material complementario solo cuando sea necesario.
- **Sincronización:** ninguna modificación relevante debe dejar documentación obsoleta.
