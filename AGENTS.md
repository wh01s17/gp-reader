# GP Reader: guía para agentes

Aplicación web en **Vue 3** para **practicar** con archivos de Guitar Pro (`.gp3 .gp4 .gp5 .gpx .gp`), MusicXML, TablEdit y Capella, y para **escribir** canciones, en tablatura o en partitura, con uno o varios instrumentos. Con mástil y teclado ocultables, mezclador de pistas con cambio de instrumento, control de tempo, partitura/tablatura conmutables y temas. Todo corre en el navegador; no hay backend.

El nombre visible es **GP Reader**; el repositorio, la dirección y las claves guardadas en el navegador siguen siendo `gp-reader` (cambiarlas borraría las canciones y ajustes de quien ya la usa).

## Cómo retomar el trabajo

1. Lee [docs/ESTADO.md](docs/ESTADO.md): qué está hecho, qué sigue y qué está bloqueado.
2. Lee la fase actual en [docs/PLAN.md](docs/PLAN.md): tareas y criterios de aceptación.
3. Lee [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) antes de crear archivos o módulos.
4. Lee [docs/ALPHATAB.md](docs/ALPHATAB.md) antes de tocar `src/engine/`. Reúne hechos medidos y trampas que no se deducen de los tipos.
5. Consulta [docs/REFERENCIA-GP5.md](docs/REFERENCIA-GP5.md) para saber cómo se comporta Guitar Pro 5 en una función concreta.

Al terminar una sesión, actualiza `docs/ESTADO.md`, marca las casillas en `docs/PLAN.md` y revisa que el `README.md` nombre las funciones y los atajos nuevos. Si cambió lo que se ve, rehaz las capturas; si cambió lo que la aplicación hace, revisa también los textos del inicio, de «Acerca de» y de `index.html`. Marca una tarea solo si comprobaste su criterio de aceptación.

## Reglas

- **La velocidad es la función central.** Siempre visible junto al play, a un clic o una tecla, y cambia mientras suena. Nunca dentro de un menú o un diálogo.
- **alphaTab hace el trabajo pesado.** No escribas un parser de GP, un motor de notación ni un sintetizador.
- **Solo `src/engine/` y `src/editing/` importan `@coderline/alphatab`.** El resto usa los tipos propios de `src/domain/types.ts` y `src/engine/types.ts`. Hay una regla de lint para esto.
- **El objeto `Score` y `AlphaTabApi` nunca entran en `ref`, `reactive` ni Pinia.** Vue los envolvería en proxies: `finish` pasó de 20 ms a 1,6 s en la prueba. Viven en variables privadas del motor.
- **Lo que cambia durante la reproducción se pinta de forma imperativa** (template ref + suscripción), sin pasar por la reactividad de Vue en cada evento.
- **Toda edición pasa por un `EditCommand` con `undo`.** Ningún componente modifica el modelo directamente.
- **El archivo original del usuario no se sobrescribe.** Guardar produce un `.gp` nuevo.
- **La marca de alphaTab en la partitura debe seguir visible.** Quitarla, taparla o recortarla requiere permiso de sus autores.
- **Versión exacta de alphaTab** (sin `^`). Al subirla, repite `tools/spikes` y revisa su licencia.
- **Ningún archivo de código pasa de 1000 líneas** (los `.md` no cuentan). Si uno se acerca, divídelo por responsabilidad. Una excepción se justifica con un comentario al inicio del archivo.
- **Commits pequeños y frecuentes, con push** después de cada bloque que pase `pnpm check` y `pnpm test`.
- **Cada función nueva sube la versión** en `package.json`, en el mismo push: la menor si agrega algo (1.15 → 1.16), la de parche si solo corrige. Agrega su entrada en `CHANGELOG.md`, escrita para quien usa la aplicación, y cambia la versión actual en `docs/ESTADO.md`. «Acerca de» la muestra.
- UI en español. Código, identificadores y commits en inglés. Documentación en español.

## Guitar Pro 5: qué se puede usar

La instalación en Wine es **solo referencia de comportamiento**. La carpeta `Guitar pro 5.2/` ya no está en el proyecto; si vuelve a aparecer, valen las mismas reglas.

- Permitido: usar el programa, leer su manual y abrir sus archivos de demostración en local.
- No hacer: descompilar `GP5.exe` (su licencia lo prohíbe y no hace falta), ni copiar al proyecto iconos, skins, fuentes, bancos RSE, textos, diccionarios de escalas o demos.
- No subir a git nada de Guitar Pro ni archivos de tablatura ajenos.

## Comandos

| Comando | Uso |
|---|---|
| `pnpm dev` | Servidor de desarrollo |
| `pnpm check` | Tipos + lint |
| `pnpm format` | Formato y arreglos automáticos de Biome |
| `pnpm test` | Pruebas unitarias (Vitest) |
| `pnpm test:e2e` | Pruebas de navegador contra el build de producción (Playwright) |
| `pnpm test:firefox` | Las mismas, en Firefox (antes: `pnpm exec playwright install firefox`). Repítelas si cambia el audio o el editor |
| `pnpm test:corpus` | Abre los archivos de prueba de alphaTab en la aplicación y prueba fragmentos de cada uno (antes: `node tools/fetch-corpus.mjs`). Repítelo si cambia `src/engine/` |
| `pnpm build` | Build estático en `dist/` |
| `node tools/screenshots.mjs` | Rehace las capturas del README y `public/portada.png`, con `pnpm build` y `pnpm preview` en marcha. Acepta la dirección y los nombres de las que se quieran |

Antes de dar una tarea por hecha: `pnpm check`, `pnpm test` y, si afecta a la UI, `pnpm test:e2e`.
