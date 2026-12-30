# Estado

**Fase actual:** 1 terminada, a falta de que el usuario la pruebe practicando. Sigue la 2.
**Siguiente tarea:** corregir lo que aparezca al practicar. Después, corpus de prueba y CI (fase 2).
**Bloqueos:** ninguno.

## Hecho

- Versión para practicar (fases 0 y 1): 16 pruebas unitarias y 13 de navegador.
- Plan, arquitectura y referencia funcional.
- Stack con Vue 3 validado en una app mínima temporal (no está en el repo). Versiones en [ARQUITECTURA.md](ARQUITECTURA.md#stack).
- Spike de alphaTab: importación, exportación, edición del modelo, render y reproducción en Chromium. Resultados en [ALPHATAB.md](ALPHATAB.md), scripts en `tools/spikes/`.

## Decidido por el usuario

- Vue en lugar de React.
- Práctica primero: la velocidad siempre a mano.
- Colores de Tokyo Night.

## Supuestos tomados sin preguntar

El usuario puede cambiarlos. Hasta entonces son válidos.

- Aplicación estática sin backend, con los archivos en el equipo del usuario.
- Interfaz en español, escritorio primero.
- Vue con Vite, sin Nuxt.
- El editor es opcional y se decide después de la 1.0.
- Guardar solo en `.gp`.

## Por corregir

- En ventanas angostas y muy bajas (700×480) los controles no dejan espacio a la hoja.

## Sin comprobar

- Safari. En Firefox solo se comprobó abrir y reproducir.
- Que solo y mute se oigan bien: las pruebas miran los botones, no el audio.
- GP3, GP4 y GPX dentro de la aplicación. Con `.gp5` y `.gp` reales sí.

## Registro

Una entrada por sesión, la más reciente arriba: fecha, qué cambió, qué se comprobó y qué quedó pendiente.

### 2026-12-29 (versión para practicar)
Repositorio público creado y fases 0 y 1 programadas. Interfaz rehecha con las skills de diseño que instaló el usuario. Comprobado con las pruebas y con un `.gp5` real de 4 pistas y 186 compases en Chromium.

### 2026-12-29 (revisión del plan)
Cambio a Vue 3 y plan reordenado: la fase 1 es ahora una versión mínima para practicar; CI y corpus pasan a la fase 2. Se completaron los contratos (`fret`, `TrackMix`, `ScoreInfo`, `LoadError`, acceso del editor y exportación). Comprobado: velocidad y bucle en vivo, build, tipos, lint y prueba unitaria con Vue. Pendiente: todo el código de la aplicación.

### 2026-12-29
Investigación y plan. No hay código de aplicación. El servidor MCP de REA no conectó; se usó su CLI y lectura directa de recursos. Safari, Firefox y dos pistas de percusión en canales separados quedaron sin comprobar.
