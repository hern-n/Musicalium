# NN — Nombre de la feature

> Documentación viva de una característica o área funcional general del proyecto. Describe su funcionamiento real y las reglas que deben respetarse al modificarla.

> **Estructura:** Este documento vive directamente en `features/` junto con el resto de features. Las features **no tienen carpeta propia** ni subcarpetas con su mismo nombre; cada una es un solo archivo `.md` plano dentro de `features/`.

## Propósito

<Qué responsabilidad cubre esta feature, qué necesidad resuelve y cuál es su papel dentro del proyecto.>

## Funcionamiento general

<Explica el flujo principal de principio a fin: qué lo inicia, qué procesos intervienen, qué ocurre y cuál es el resultado.>

## Capacidades

- **<Capacidad>:** <qué permite hacer y cómo se comporta.>
- **<Capacidad>:** <qué permite hacer y cómo se comporta.>

## Reglas y comportamiento

- <Reglas de negocio, validaciones, permisos, estados, restricciones e invariantes.>
- <Comportamientos esperados en situaciones especiales.>

## Datos y relaciones

<Información que utiliza o genera, persistencia, entidades implicadas y relaciones con otras features. Evita duplicar esquemas técnicos ya descritos en constitution/tech-stack.md.>

## Interfaz e interacción

<Solo si aplica: pantallas, componentes, acciones, estados visuales y experiencia relevante.>

## Casos límite y gestión de errores

- <Qué sucede si falta información, falla un servicio, se repite una acción, etc.>
- <Cómo se informa o recupera el usuario.>

## Integraciones y dependencias

<Servicios, módulos u otras features de los que depende o con los que interactúa.>

## Consideraciones para cambios futuros

<Restricciones, efectos secundarios, compatibilidades y decisiones que un agente debe conocer antes de modificar esta feature.>

## Material complementario

<Referencia a subcarpetas o archivos relacionados cuando realmente sean necesarios: diagramas, contratos, ejemplos, recursos, etc. No crees documentación auxiliar por defecto.>
