# Estado

**Fase actual:** 4 terminada: versión 1.7. Publicado en https://gp-reader-six.vercel.app; cada push a `main` despliega.
**Siguiente tarea:** ninguna. El usuario dejó el editor (fases 5 a 7) pendiente.
**Bloqueos:** ninguno.

## Hecho

- Versión para practicar (fases 0 y 1): 362 pruebas unitarias (la mayoría, contrastes de los temas) y 55 de navegador.
- Fase 2: metrónomo, cuenta previa, volúmenes (por pista, de la canción, del metrónomo y general), paneo, notación, zoom, varias pistas en la hoja, vista en una línea, barra de posición, desplazamiento manual y CI. Solo, mute y volumen comprobados midiendo el audio.
- Fase 3: mástil y teclado de la pista activa, con nota siguiente o compás, nombres (C D E o Do Re Mi), zurdos y tamaño ajustable.
- Fase 4: biblioteca local, uso sin conexión e instalación, secciones, mapa, ayuda, impresión y exportación a MIDI y WAV.
- Inicio con un riff en perspectiva que sigue la velocidad elegida y un mástil que responde al puntero, acerca de y animaciones con GSAP.
- Ajustes en un solo menú: doce temas, trece mástiles, doce teclados, movimiento de cuerdas y teclas, y seis disposiciones del mástil y el teclado, dos de ellas en la misma fila.
- Instrumento de cada pista elegible en vivo entre los 128 de General MIDI, con búsqueda; se guarda por canción y suena también en el audio exportado. La batería no cambia: el banco trae un solo kit. El MIDI exportado conserva los instrumentos del archivo.
- Los 245 archivos GP3 a GP8 de alphaTab abren y quedan listos para reproducir en la aplicación.
- Plan, arquitectura y referencia funcional.
- Stack con Vue 3 validado en una app mínima temporal (no está en el repo). Versiones en [ARQUITECTURA.md](ARQUITECTURA.md#stack).
- Spike de alphaTab: importación, exportación, edición del modelo, render y reproducción en Chromium. Resultados en [ALPHATAB.md](ALPHATAB.md), scripts en `tools/spikes/`.

## Decidido por el usuario

- Vue en lugar de React.
- Práctica primero: la velocidad siempre a mano.
- Tokyo Night por defecto, con otros temas conocidos para elegir (antes no quería selector; lo pidió para la 1.3).
- Animaciones con GSAP.
- Mástil sobre la hoja y teclado debajo por defecto; dónde van se elige entre seis disposiciones en miniatura, sin arrastrar paneles.
- El movimiento de cuerdas y teclas es un ajuste aparte del color del mástil y del teclado.
- El editor queda pendiente.

## Supuestos tomados sin preguntar

El usuario puede cambiarlos. Hasta entonces son válidos.

- Aplicación estática sin backend, con los archivos en el equipo del usuario.
- Interfaz en español, escritorio primero.
- Vue con Vite, sin Nuxt.
- El editor es opcional y se decide después de la 1.0.
- Guardar solo en `.gp`.

## Sin comprobar

- Safari. En Firefox se comprobó a mano abrir, reproducir, flechas, `Espacio`, metrónomo, notación y volumen; las pruebas corren en Chromium.

## Registro

Una entrada por sesión, la más reciente arriba: fecha, qué cambió, qué se comprobó y qué quedó pendiente.

### 2026-12-30 (bloqueo de autoskills)

Se corrigió `skills-lock.json` para `autoskills` 0.5.0: versión 1 y hashes de las 13 skills del registro, comprobados contra los archivos instalados y el índice local. `unslop-ui` sigue como skill externa. `autoskills --dry-run` y `doctor` ya leen el archivo; `check` aún propone instalar `gsap-core`, una recomendación nueva ajena al error del lock. Comprobado con `vue-tsc`, Biome y Vitest (340 pruebas); `pnpm` no arrancó por un bloqueo de escritura en su caché fuera del repositorio.

### 2026-12-29 (versión para practicar)
Repositorio público creado y fases 0 y 1 programadas. Interfaz rehecha con las skills de diseño que instaló el usuario. Comprobado con las pruebas y con un `.gp5` real de 4 pistas y 186 compases en Chromium.

### 2026-12-29 (revisión del plan)
Cambio a Vue 3 y plan reordenado: la fase 1 es ahora una versión mínima para practicar; CI y corpus pasan a la fase 2. Se completaron los contratos (`fret`, `TrackMix`, `ScoreInfo`, `LoadError`, acceso del editor y exportación). Comprobado: velocidad y bucle en vivo, build, tipos, lint y prueba unitaria con Vue. Pendiente: todo el código de la aplicación.

### 2026-12-29
Investigación y plan. No hay código de aplicación. El servidor MCP de REA no conectó; se usó su CLI y lectura directa de recursos. Safari, Firefox y dos pistas de percusión en canales separados quedaron sin comprobar.
