# Estado

**Fase actual:** 0, sin empezar.
**Siguiente tarea:** `git init` con `.gitignore` que excluya `Guitar pro 5.2/`, y luego el esqueleto de Vite con Vue 3.
**Bloqueos:** ninguno.

## Hecho

- Plan, arquitectura y referencia funcional.
- Stack con Vue 3 validado en una app mínima temporal (no está en el repo). Versiones en [ARQUITECTURA.md](ARQUITECTURA.md#stack).
- Spike de alphaTab: importación, exportación, edición del modelo, render y reproducción en Chromium. Resultados en [ALPHATAB.md](ALPHATAB.md), scripts en `tools/spikes/`.

## Decidido por el usuario

- Vue en lugar de React.
- Práctica primero: la velocidad siempre a mano.

## Supuestos tomados sin preguntar

El usuario puede cambiarlos. Hasta entonces son válidos.

- Aplicación estática sin backend, con los archivos en el equipo del usuario.
- Interfaz en español, escritorio primero.
- Vue con Vite, sin Nuxt.
- El editor es opcional y se decide después de la 1.0.
- Guardar solo en `.gp`.

## Registro

Una entrada por sesión, la más reciente arriba: fecha, qué cambió, qué se comprobó y qué quedó pendiente.

### 2026-12-29 (revisión del plan)
Cambio a Vue 3 y plan reordenado: la fase 1 es ahora una versión mínima para practicar; CI y corpus pasan a la fase 2. Se completaron los contratos (`fret`, `TrackMix`, `ScoreInfo`, `LoadError`, acceso del editor y exportación). Comprobado: velocidad y bucle en vivo, build, tipos, lint y prueba unitaria con Vue. Pendiente: todo el código de la aplicación.

### 2026-12-29
Investigación y plan. No hay código de aplicación. El servidor MCP de REA no conectó; se usó su CLI y lectura directa de recursos. Safari, Firefox y dos pistas de percusión en canales separados quedaron sin comprobar.
