# Arquitectura

## Stack

Versiones publicadas en npm el 2026-12-29. Las marcadas con ✔ están en uso. Si al actualizar alguna no encaja con las demás, usa la última compatible y anótalo en `ESTADO.md`.

| Pieza | Elección | Motivo |
|---|---|---|
| Lectura, notación y audio | `@coderline/alphatab` 1.10.0 ✔ | Cubre GP3 a GP8, MusicXML, TablEdit y Capella, tablatura, partitura, sintetizador y exportación `.gp` |
| Build | `vite` 8.4.6 ✔ + `@coderline/alphatab-vite` 1.10.0 ✔ | El plugin resuelve worker, worklet, fuente y SoundFont |
| UI | `vue` 3.5.48 ✔ + `@vitejs/plugin-vue` 6.1.2 ✔, con `<script setup>` | Preferencia del usuario |
| Lenguaje | `typescript` 6.0.3 ✔, `strict`, con `vue-tsc` 3.4.5 ✔ | `vue-tsc` falla al arrancar con TypeScript 7.1.2 (`ERR_PACKAGE_PATH_NOT_EXPORTED`) |
| Animación | `gsap` 3.15.1 ✔ | Solo se importa desde `src/ui/motion.ts` (y `SplitText` en el inicio) |
| Estado | `pinia` 4.1.1 ✔ | Store oficial de Vue |
| Estilos | `<style scoped>` + variables CSS | Sin dependencia adicional. Los temas son variables |
| Persistencia | IndexedDB sin librería para los archivos, `localStorage` para ajustes | Son dos almacenes y cuatro operaciones (`src/storage/library.ts`): `dexie` no aporta |
| Sin conexión | `src/offline/sw.js` propio, con la lista que escribe `tools/offline.ts` | Un solo caso de uso. Una versión nueva espera a que se cierren las pestañas y baja solo lo que cambió |
| Pruebas | `vitest` 5.1.2 ✔, `happy-dom` 21.0.4 ✔, `@playwright/test` 1.66.1 ✔ | Lógica en Vitest; los componentes se prueban en el navegador, contra el build |
| Lint y formato | `@biomejs/biome` 2.6.12 ✔ | `noRestrictedImports` también detecta el import dentro de `.vue` |
| Paquetes | `pnpm`, Node 26 | Instalados en este equipo |
| Publicación | Vercel, estático. Cada push a `main` despliega | No hay servidor. No necesita cabeceras COOP/COEP |

## Capas

```
features/  (Vue: transporte, pistas, partitura, mástil, teclado, biblioteca)
   │  lee estado            │ llama acciones            │ suscribe eventos
   ▼                        ▼                           ▼
store/ (pinia)    ◄──── engine/ (ScoreEngine) ────► eventos de reproducción
                            ▲            │
domain/ (funciones puras)   │            ▼
                       editing/      @coderline/alphatab
                      (comandos)   (parser, render, synth)
storage/ (IndexedDB y localStorage)
```

Las dependencias van hacia abajo. `domain/` no importa nada de las demás capas; por eso los tipos que comparten todas viven en `domain/types.ts`. `engine/` no importa Vue ni Pinia.

```
src/
  app/          App.vue (solo composición), session.ts (une motor y store), shortcuts.ts, editing.ts y
                editShortcuts.ts (modo edición), arranging.ts (la mezcla sigue a su pista), fullScreen.ts, soundBank.ts, recording.ts, midiInput.ts, useFileDrop.ts, theme.css
  engine/       ScoreEngine: alphaTabEngine.ts, scoreView.ts (Score a vistas simples), orchestraSheet.ts (la vista de orquesta), pitched.ts (quita las cuerdas inventadas), excerpt.ts (recorta compases),
                tuning.ts (cambia la afinación), clicks.ts (coloca los clics del metrónomo),
                editable.ts (la puerta al Score), editCursor.ts (cursor sobre la hoja), saveGp.ts, frames.ts y playhead.ts
                (notas y posición en cada cuadro), theme.ts, sheetStyle.ts (tipografía, números, plicas y
                separación; medidas en fonts/), export.ts, loadError.ts, types.ts
  domain/       funciones puras y probadas: velocidad, entrenador, compases, pestañas, mástil, teclado, alturas,
                instrumentos, afinaciones, afinador, tono, metrónomo, escalas,
                acordes, conjuntos, efectos, golpes de batería, temas, acabados, disposiciones. types.ts, los tipos que comparten todos
  editing/      editor.ts (cursor, historial y qué hace cada acción), commands.ts, change.ts (anota y deshace),
                bars.ts (insertar y borrar compases, agregar voces), staffNotes.ts (notas por su lugar en el
                pentagrama), effects.ts (cómo se toca cada nota), grace.ts (apoyaturas), barMarks.ts (compás, tonalidad, tempo, swing y repeticiones), clipboard.ts (copiar y pegar compases), drums.ts (golpes de la batería), tracks.ts (agregar, mover y quitar pistas), setup.ts (nombre, instrumento, afinación y cejilla), reading.ts (las mismas notas en otras cuerdas), passage.ts y
                beatClip.ts (cambiar, transponer, copiar y pegar varios tiempos), selection.ts (lo elegido), barEditor.ts y
                trackEditor.ts (la parte del editor de compases y de instrumentos), arrangement.ts (orden de las pistas), words.ts (texto y letra), chords.ts (acordes escritos), refinger.ts (digitación automática), played.ts (lo tocado en un teclado MIDI), commandBus.ts
  store/        practice.ts y library.ts (Pinia)
  storage/      library.ts (IndexedDB: canciones y banco de sonidos), preferences.ts y songSettings.ts (localStorage)
  features/     home/ shell/ tabs/ settings/ library/ export/ view/ score-view/ timeline/ transport/ speed/
                tracks/ mixer/ tuner/ editor/ new-song/ instruments/ (mástil, teclado, batería, escala y acorde)
  ui/           piezas sin lógica de la app: deslizador, menú, diálogo, tamaños, applyTheme.ts, motion.ts
  offline/      sw.js
e2e/            pruebas de navegador y sus archivos propios (fixtures/). Las unitarias van junto al código
tools/          offline.ts, fetch-corpus.mjs, music-fonts.mjs (recorta las medidas de las tipografías),
                screenshots.mjs (capturas del README y portada.png) y spikes
public/         iconos, manifiesto, robots.txt, sitemap.xml, portada.png (vista previa al compartir)
                y ejercicio.alphatex, el fixture propio. fonts/ trae las tipografías de la hoja con su licencia
```

## Diseño

Hay doce temas en `src/domain/themes.ts`, con Tokyo Night por defecto. Ese archivo es el único lugar con colores de la interfaz: `src/ui/applyTheme.ts` los pone como variables CSS y `src/engine/theme.ts` los pasa a la hoja. Las pruebas exigen contraste AA en todos: un tema nuevo se agrega a la lista y las pruebas dicen qué color no se lee.

- Sobre un color de acento el texto va en su `--on-*`, que se calcula. Lo hundido (campos, mástil) va en `--well`.
- Un `canvas` no se entera de que cambian las variables CSS: debe volver a dibujarse al cambiar `store.theme`.
- Los mástiles están en `src/domain/neckFinish.ts` y los teclados en `src/domain/keyboardFinish.ts`. El color y el movimiento son ajustes separados, por pedido del usuario: cualquiera puede vibrar o hundirse.
- El tamaño de toda la interfaz sale del `font-size` de `:root` en `theme.css`: 15,3 px, un 10 % menos que al principio, por pedido del usuario; 17 px en el teléfono. En Ajustes › Disposición se elige de 80 a 150 % (`uiSize`, variable `--ui-size`), sin efecto en el teléfono y con un tope para que la barra y la hoja sigan cabiendo. Por eso los cortes por ancho de la cabecera y la barra se escriben en `rem` con `@container app`; en `@media` quedan solo los de teléfono. La hoja y los paneles, que se miden en píxeles, lo siguen con `src/ui/uiScale.ts`, que es reactivo. Las lupas de la línea de tiempo cambian solo la hoja (`zoom`).
- La **velocidad** va siempre a la vista junto a reproducir, en un solo control: `−`, número editable y `+`. Sin una segunda barra: el usuario la encontró de más.
- Una clase puesta a un componente hijo desde fuera no debe existir dentro del hijo: el CSS `scoped` de ambos se aplica a su raíz. Ya rompió tres veces (`sheet`, `line`, `instrument`).
- El mástil va sobre la hoja y el teclado debajo, por pedido del usuario; las otras disposiciones están en `src/domain/layout.ts`. En la misma fila comparten el alto y un divisor reparte el ancho; si no caben con su mínimo legible, se apilan. Cada uno guarda su tamaño.
- La lista de pistas gasta una línea por pista: ver, nombre, volumen, solo y silencio. Sonido, afinación, paneo y avisos se abren solo en la pista elegida; así una canción de siete pistas cabe sin desplazar. El menú de instrumentos se abre al costado para no tapar solo ni volumen, y no se cierra al elegir, para ir probando.
- En escritorio, el primer botón de la barra alterna la preferencia `sidebar`. Ocultar el panel cede su ancho a la hoja y los instrumentos sin desmontar el mezclador. En teléfono, el selector de pista abre el panel superpuesto independientemente de esa preferencia.
- La barra inferior reúne reproducción, velocidad, bucle y entrenador. `SongTimeline.vue` pinta el tiempo transcurrido y la duración a ambos lados del deslizador mediante la suscripción de posición. El compás y los BPM se leen y, con un clic, se escriben en el mismo lugar (`src/ui/QuickNumber.vue`), que conserva el número escrito aunque el dato cambie durante la reproducción. Los BPM se convierten en velocidad según el tempo del compás actual (`speedForBpm`). Detener deja preparado el inicio del bucle activo o, si está apagado, el de la canción.
- Metrónomo, cuenta y los volúmenes de canción, clic y general van al pie del panel lateral, por pedido del usuario. El de la canción multiplica el de cada pista sin cambiarlo, y no afecta al audio exportado.
- Cambiar el instrumento es un ajuste de práctica (`changeTrackProgram`), como el volumen: no toca el `Score`.
- **Teléfono** es `(max-width: 760px), (max-height: 430px)`: vale de pie y acostado. Está en `src/ui/phone.ts` y repetida en cada `@media` marcada con "Teléfono". Nada se desplaza salvo la hoja: la velocidad nunca queda fuera de la pantalla.
  - Las pistas y el sonido se abren encima de la hoja desde la cabecera (`TrackSwitch.vue`). Los campos del bucle y del entrenador aparecen al encenderlos.
  - De pie se abre un panel a la vez, el mástil o el teclado, y se corre hasta la nota que suena (`useFollow.ts`). Acostado no hay paneles.
  - El inicio usa nueve trastes, con un riff repartido por todo el ancho (`SPREAD`): juntas a un lado, las notas hacían ver ladeado el plano. El camino ocupa lo que quede entre el texto y el mástil.
- `favicon.svg` y `favicon.ico` son la uñeta sola y con menos cortes, porque a 16 píxeles `icon.svg` no se distingue. La descripción del sitio está en `index.html` (tres veces, con la de compartir y la de datos estructurados) y en el manifiesto. Si cambia la dirección, hay que cambiarla en `index.html`, `robots.txt` y `sitemap.xml`.
- La barra de arriba tiene a la izquierda dos menús sin fondo, Archivo (`library/FileMenu.vue`: todo lo que se hace con la canción como archivo) y Ajustes (`settings/`: todo lo que se configura, más el afinador, los atajos y la versión), y a la derecha, en bloques unidos, lo que se cambia seguido: notación, orquesta, mástil, teclado, escala y acorde. En un teléfono de pie, Acorde pasa al menú de Escala. No se agregan botones sueltos ni otro menú: lo nuevo va en uno de esos lugares. Una función nueva necesita un botón o una entrada de menú, no solo un atajo. Quien prefiera la barra clásica (`menuBar`) tiene además un menú por tema (`shell/menus.ts`): repite lo que ya está en los botones, así que lo nuevo también se agrega ahí, pero nunca solo ahí.
- La hoja y la velocidad tienen prioridad sobre el mástil y el teclado: en ventanas bajas se encogen y luego se ocultan.
- Naranja (`--speed`) significa velocidad y lo que suena ahora (cursor, notas en el mástil y el teclado); azul (`--loop`) significa bucle. No usarlos para adornar: lo demás que esté activo va en `--text`.
- Letra: Sofia Sans Semi Condensed, incluida en el paquete. Tres tamaños de texto, más el número de la velocidad y el título inicial.
- La uñeta y el inicio van en un solo color, el naranja del tema, con las cuerdas neutras: el usuario encontró demasiado arcoíris un color por cuerda. El mástil del inicio es el que se elige en Ajustes. Los colores por cuerda (`--string-1` a `--string-6`) quedan solo para el mástil y el teclado «De colores», y con ese mástil también los llevan las notas del inicio.
- Animar el inicio, la entrada a la práctica y los diálogos. Durante la práctica solo se mueven las cuerdas y las teclas que se tocan (`NeckStrings.vue`, `KeyboardView.vue`), sin pasar por Vue y con opción de apagarlo: medido a 60 cuadros por segundo con `canon.gp5`. Con `prefers-reduced-motion` todo aparece en su estado final.
- Un control se puede usar desde el primer cuadro, aunque su entrada siga en curso.
- Sin cajas para agrupar: se agrupa con espacio.
- Todos los botones y campos de la barra miden `--control` de alto y comparten línea base. Cada campo lleva su etiqueta arriba y su unidad adentro (`src/ui/NumberField.vue`).

## Tres clases de estado

| Clase | Dónde vive | Ejemplo |
|---|---|---|
| Documento | Dentro de `ScoreEngine`, mutable. Fuera del store | `Score` de alphaTab |
| Interfaz | Pinia, serializable | Pista activa, velocidad, paneles visibles, mute |
| Tiempo real | Eventos del motor, sin guardar | Notas que suenan, tick actual |

`app/session.ts` es el único que habla con el motor. Los componentes leen el store y llaman a la sesión, que se reparte con `provide`/`inject`. El motor vive en una variable normal de la sesión, fuera de la reactividad, y se carga con `import()` porque alphaTab pesa 1,6 MB. Todo lo que entrega son objetos planos, nunca referencias al `Score`.

Con `pnpm dev`, cambiar un `.ts` de `src/` recarga la página entera (`reloadOnLogic` en `vite.config.ts`): recargar solo un módulo dejaba el store o la sesión con la forma anterior.

## Contratos

El código manda: `src/domain/types.ts` (datos) y `src/engine/types.ts` (`ScoreEngine` y sus eventos). Reglas que deben mantenerse al ampliarlos:

- El motor recibe y entrega **compases** (`BarRange`, desde 0, ambos incluidos). Los ticks MIDI solo salen en `position` y `beatClicked`, y vuelven tal cual por `seekTick`.
- Se puede llamar a `setSpeed`, `setLoop` y `seekBar` antes de que el sintetizador esté listo: el motor guarda el valor y lo aplica.
- `load` rechaza con `LoadError` y conserva el documento anterior.
- Al abrir, `parse` une los dos pentagramas iguales que MuseScore escribe para una guitarra (`joinLinkedStaves`): el resto del código ve uno solo.
- Un mensaje de `LoadError` dice qué pasa y qué puede hacer el usuario. Un formato nuevo se agrega en `loadError.ts`, en el `accept` de `App.vue`, en el texto del inicio y en el README.
- `TrackView.tuning[0]` es la cuerda más aguda.

```ts
export interface ActiveNote {
  /** 1 = cuerda más aguda (convención de guitarrista). null si no hay cuerdas. */
  string: number | null;
  /** Posición física: traste de la tablatura más la cejilla. */
  fret: number | null;
  /** Altura MIDI que suena, con cejilla y armónicos. */
  midi: number;
  isDead: boolean;
}

/** Evento `instrumentView`: lo que muestran el mástil y el teclado. */
export interface InstrumentView {
  current: ActiveNote[];
  struck: ActiveNote[]; // las de `current` que se tocan justo ahora: ni ligadas ni de antes
  next: ActiveNote[]; // las próximas, saltando silencios
  bar: ActiveNote[]; // todas las del compás, sin repetir
}
```

`src/engine/editable.ts` es la única puerta al `Score`, y solo la importa `src/editing/`. `Editor` recibe el motor y lo trata como `EditableEngine`; el resto de la aplicación ve `EditState`, un objeto plano.

## Edición

- **Un comando** (`ScoreCommand`) es un nombre, el compás que cambia y una función que modifica el modelo. No escribe su inverso: `Change.record` copia los campos antes y después de `finish` y guarda solo lo distinto. Hace falta porque `finish` también cambia notas vecinas (ligaduras, enlaces, let ring) y no lo revierte.
- `src/engine/simile.ts` cambia los signos de repetir compases por copias de las notas al cargar (`writeOut`), si así se eligió, y los repone al guardar donde nada cambió (`withSigns`).
- Antes de `finish`, `relink` (`src/engine/relink.ts`) suelta los enlaces que ya no llevan a la nota siguiente.
- **Un comando nuevo** se agrega a `everyCommand` en `commands.test.ts`: la prueba genérica lo deshace y rehace sobre una canción y sobre todo el corpus.
- **Dos lugares donde escribir:** `EditCursor.on` dice si se escribe en la tablatura (`string`) o en el pentagrama (`line`: 0 es la línea de arriba y crece hacia abajo). Lo decide lo que esté a la vista; con ambas, el último clic. `domain/staff.ts` pasa de línea a altura y de vuelta, y elige cuerda y traste; `staffNotes.ts` agrega lo que depende del modelo: clave, armadura, transposición, 8va y alteraciones anteriores. Su prueba dibuja las notas con alphaTab y compara la línea.
- **Efectos:** `src/domain/effects.ts` tiene nombre, explicación, tecla y dibujo de cada uno, y de ahí salen el panel y la línea de estado. `src/editing/effects.ts` dice cómo se lee y se escribe cada uno en el modelo; para agregar otro bastan esas dos entradas, y las pruebas exigen que se deshaga y que sobreviva a guardar.
- **Apoyaturas:** son tiempos aparte, sin duración, delante del suyo. Borrar un tiempo se las lleva, insertar va antes de ellas, y una sin notas desaparece en vez de quedar como silencio. `EditState.step` cuenta los tiempos sin ellas.
- **Bends:** `domain/bend.ts` tiene las formas y cómo se mueve un punto. La forma no se guarda: la deduce alphaTab de los puntos, así que el panel muestra lo que quedó en el modelo. `BendCurve.vue` avisa al soltar, para que un arrastre sea un solo paso al deshacer.
- **Copiar compases:** lo copiado es una canción aparte, hecha con el paso por JSON de alphaTab, que no olvida ningún campo. Vive en una variable de `editor.ts`, común a todas las canciones abiertas. Pegar en otra afinación busca las mismas alturas.
- **Compás, tonalidad y swing** valen desde el compás del cursor hasta el próximo que ya era distinto. `EditState.marks` lleva la tonalidad como suena; cada pentagrama recibe la que le toca leer.
- **Cambiar la altura de una nota** pasa por `repitch`, que lleva consigo el trino y el armónico natural.
- **Pistas agregadas, quitadas o movidas:** el editor le da un número fijo a cada pista y avisa el orden de antes y de después. `src/app/arranging.ts` mueve con eso la mezcla y lo que se ve, y `engine.arrange` redibuja. Fuera de ahí, las listas por pista siguen usando su posición.
- **Vista de orquesta:** `setSheetView` cambia notación, tamaño y pistas con un solo dibujo. Los nombres, las llaves por familia y las barras largas se ponen en la canción justo antes de cada dibujo (`dressed`) y se quitan después: alphaTab la copia al dibujar, así que no llegan al sonido ni al archivo. La notación y el tamaño de esta vista son preferencias aparte; se leen con `store.sheetNotation` y `store.sheetZoom`.
- **Compases mal medidos:** los revisa el motor (`engine/fill.ts`) después de cada dibujo, en las pistas a la vista, si `setBarChecks` está activo. La sesión lo activa al editar y en canciones editadas; un archivo ajeno que solo se practica no se revisa. `EditCursorLayer` los pinta y `store.wrongBars` alimenta los avisos.
- **Un clic en el pentagrama solo mueve el cursor**; el segundo en el mismo lugar escribe. Así recorrer la hoja no agrega notas.
- **Los comandos de compases** (`bars.ts`) cambian todas las pistas. Para no copiar la canción entera, su `Scope` limita las notas que se copian a unos compases alrededor; de los demás solo se anotan índices y vecinos. Después se redibuja todo.
- **Después de cada cambio** el motor redibuja desde el compás anterior y rehace el MIDI tras 300 ms, o al pulsar reproducir. En `canon.gp5` (224 compases) son unos 55 ms de cambio y 60 de dibujo.
- **Mientras alphaTab dibuja no se edita:** `engine.whenDrawn` pone la acción en cola (trampa 40). Guardar y salir pasan por la misma cola.
- **En pausa**, la reproducción sigue al cursor de escribir, así que Espacio toca desde ahí y al pausar vuelve.
- **Borrador:** 1,5 s después del último cambio, en pausa, la canción se guarda como `.gp` en IndexedDB (`draft:<id>`). Al abrirla se carga el borrador en vez del original, que sigue intacto. El identificador de la canción es siempre el del original.
- **Pestañas:** al dejar una canción editada, el motor entrega un `KeptScore` opaco y la sesión lo guarda junto a su `Editor`; así vuelve con su historial.
- **Al guardar**, `asWritten` repone lo que la práctica cambió en el `Score`: qué pentagramas se ven, los canales de las baterías y la afinación.

## Flujos

**Canción nueva:** `features/new-song/` arma un `NewSong` → `session.createSong` → `domain/newSong.ts` lo escribe como alphaTex, con una marca única para que dos canciones iguales no compartan `songId` → se abre como cualquier archivo, queda en la biblioteca y entra al modo edición con la figura elegida. `STYLES` tiene lo que propone cada estilo; `withStyle` respeta lo que se eligió a mano.

**Abrir:** archivo → `ArrayBuffer` → `ScoreLoader` → si falla, `LoadError` y el documento anterior sigue abierto → vistas de pistas al store → render de la primera pista → MIDI → `ready`. Un MIDI pasa antes por `domain/midiFile.ts` (lo lee), `domain/rhythm.ts` (figuras) y `domain/midiToTex.ts` (lo escribe en alphaTex, con la digitación de `domain/handPath.ts`).

**Pestañas:** la tira se ve siempre, y es el único lugar con el nombre y el autor de la canción (salvo en un teléfono acostado con una sola: ahí van en la barra). Hay un solo motor. Cada pestaña guarda en la sesión los bytes de su archivo y su práctica (`Practice`: posición, velocidad, bucle, entrenador, pistas y mezcla, con solo y silencio), y mostrarla vuelve a cargar el archivo. Abrir, cambiar y cerrar pasan de a uno por `inTurn`. La identidad es la canción, o la canción más el rango si es un fragmento (`domain/tabs`): abrir algo ya abierto va a su pestaña. `store.songId` es `null` en un fragmento, y por eso sus ajustes no llegan a `localStorage`. La tira se ve desde la segunda pestaña, y la última no se cierra.

**Fragmento:** `engine.load(bytes, pistas, rango)` → `excerpt` recorta el `Score` → el resto de la aplicación ve una canción corta. El primer compás hereda tempo, barrado, instrumento, volumen y paneo; compás, tonalidad, afinación y cejilla ya están en cada compás o pista. Una nota ligada a otra anterior al corte se toca. Las repeticiones que no caben enteras y los saltos (segno, coda) se quitan.

**Menú de compases:** clic derecho, dedo mantenido, tecla de menú o el botón junto a Bucle → `session.openBarMenu` decide el rango: el elegido (`store.loop`, esté o no repitiéndose) o, si se señala un compás de afuera, solo ese. `engine.highlight` lo marca mientras el menú está abierto, sin cambiar lo que suena.

**Pantalla completa:** `app/fullScreen.ts` pide toda la pantalla al navegador y no oculta nada: la interfaz es la misma, por pedido del usuario. `store.fullScreen` solo refleja lo que dice el navegador. Donde no se puede (iPhone), el botón no aparece.

**Escala:** `session.setScale` guarda tónica y escala con la canción (`store.scale`); `session.matchScales` busca las que calzan con lo que suena (`engine/heard.ts` y `domain/scaleFinder.ts`); `intervals`, si se rotula con nombres o intervalos, es una preferencia. El mástil y el teclado las comparan con lo que se oye (`domain/scales.ts`), así que siguen la afinación, la cejilla y el tono. `useNoteLabel` decide el rótulo de cualquier nota.

**Acorde:** `ChordCard` va junto al mástil, o al teclado si no hay mástil. `domain/chords.ts` nombra las notas que suenan a la vez en la pista elegida, con las alturas que se oyen, y ordena los nombres posibles: primero los completos y con la fundamental en el bajo. La digitación sale de los trastes escritos, contados desde la cejilla.

**Estilo de la hoja:** `session.setPreferences` con `musicFont`, `tabDigits`, `tabRhythm` o `noteSpacing` → `engine.setSheetStyle` → `engine/sheetStyle.ts` carga la tipografía y sus medidas → se redibuja sin pausar. `src/ui/sheetFonts.css` declara las tipografías y las pone en la hoja con `--music-font`; la ventana de impresión recibe una copia de esas reglas. Abrir una canción espera al estilo, para no dibujarla dos veces.

**Metrónomo:** `session.setPreferences` con `subdivision` o `accents` → `engine.setClicks` → se vuelve a generar el MIDI desde el mismo lugar, como con la afinación → `engine/clicks.ts` reescribe los clics en `midiLoad`, antes de que lleguen al sintetizador. Los acentos se guardan por compás (`domain/metronome.ts`) y solo si no son los habituales.

**Banco de sonidos:** `app/soundBank.ts` lee el archivo, `domain/soundBank.ts` lo revisa (que esté entero, su nombre y si trae el clic) → `engine.setSoundBank` lo pone sobre el incluido → se guarda en IndexedDB y se repone al abrir la aplicación. No se guarda antes de cargar: un archivo malo no reemplaza al bueno.

**Grabación:** `app/recording.ts` recibe el audio y lo guarda en IndexedDB con sus marcas → `features/mixer/SyncDialog.vue` anota en qué milisegundo empieza cada compás → `domain/recording.ts` deja solo las marcas donde cambia el tempo → `engine.setRecording` (`engine/recording.ts`) las pone en el `Score` y cambia de reproductor. Al editar, las marcas se mueven con sus compases y se guardan en el borrador, sin el audio; `saveGp` devuelve al archivo lo que traía. Se repone al mostrar la canción, sin hacer esperar.

**Teclado MIDI:** `app/midiInput.ts` pide permiso al activarlo y, en las visitas siguientes, solo si el navegador ya lo dio → cada tecla llega a `editor.pressKey`, que reescribe el tiempo con todo lo que sigue apretado, en un solo paso de deshacer (`editing/played.ts`) → al soltar la última, `editor.releaseKeys` avanza.

**Afinador:** `session.openTuner` pausa la canción y abre `features/tuner/TunerDialog.vue` → `microphone.ts` pide el micrófono sin los filtros para voz y entrega 4096 muestras cada 50 ms → `domain/tuner.ts` halla la frecuencia (YIN) y la compara con la afinación de la pista elegida. No pasa por el motor ni por alphaTab. Al cerrar, por cualquier vía, se detiene el micrófono.

**Mezcla:** `session.setMix` cambia la pista y las que comparten su canal → el volumen que recibe el motor es el de la pista por el de la canción (`songVolume`) → `engine.setTrackMix`. El tono es la suma de `store.transpose` (canción) y `mix.transpose` (pista), siempre 0 en la batería; la hoja y los trastes siguen como están escritos, y el mástil y el teclado reciben las alturas que se oyen (`domain/transpose.ts`). La afinación (`mix.tuning`, `null` = la del archivo) sí cambia el `Score`: `engine.setTuning` conserva los trastes, regenera el MIDI y sigue desde el mismo lugar sin repetir la cuenta. Por eso también vale en la partitura y en el MIDI exportado. Al exportar audio se usa la mezcla de las pistas, sin `songVolume` ni el general.

**Salida:** alphaTab → ganancia → curva que redondea los picos → parlantes (`src/engine/speaker.ts`). Todo lo que hace sonar algo pasa por `Speaker.play` o `Speaker.playBeat`, que mantienen despierta la salida. Exportar a WAV no pasa por ahí: `amplify` sube las muestras ya calculadas.

**Velocidad:** tecla o clic → `session.setSpeed` → `store.speed` (redondeado a 1 % y limitado de 0,25 a 2) → `engine.setSpeed` → se guarda para la canción. No pausa ni regenera el MIDI. Los BPM mostrados son el tempo del compás actual por la velocidad.

**Entrenador:** evento `loopCompleted` → `domain/trainer` calcula la velocidad siguiente (función pura) → mismo camino que la velocidad. Cambiarla a mano o apagar el bucle detiene el entrenador.

**Bucle:** al practicar, el arrastre guarda en `LoopRange.offsets` los ticks de inicio y fin respecto a sus respectivos compases. El fin queda justo después de la última nota. Los campos numéricos, las secciones y el arrastre entre compases en edición usan compases completos. Un clic fuera del bucle lo apaga, pero el rango se recuerda para volver a activarlo.

**Ajustes por canción:** `domain/songId` calcula un hash del contenido → `storage/songSettings` guarda velocidad, pista activa y pistas a la vista, compás, bucle, entrenador, volúmenes, paneos, instrumentos, afinaciones, tonos y escala en `localStorage`. Lo que vale para todas las canciones (tema, disposición, notación, zoom, tamaño de la interfaz, intervalos, acorde, metrónomo, volúmenes de la canción, del clic y general) va en `storage/preferences`.

**Mástil durante la reproducción:** evento `frames` → filtrar por pista activa → `domain/fretboard` calcula posiciones → se actualizan atributos SVG por ref. En pausa, la fuente es el tiempo seleccionado, por la misma ruta.

**Ocultar partitura:** se cambian las banderas de cada `Staff` y se vuelve a renderizar. Los valores originales del archivo se guardan antes y se restauran al exportar, porque ocultar es una preferencia de vista, no una edición.

## Decisiones

| # | Decisión | Alternativa descartada y motivo |
|---|---|---|
| 1 | alphaTab como motor único | VexFlow/OSMD + parser + sintetizador propios: meses de trabajo para algo ya resuelto |
| 2 | No aplicar ingeniería inversa al binario de GP5 | Los formatos ya se leen (267 de 267 archivos). Su licencia lo prohíbe y el manual documenta el comportamiento |
| 3 | Sin backend | No hace falta para ver, tocar ni editar. Evita alojar tablaturas ajenas |
| 4 | Usar el modelo `Score` de alphaTab también para editar | Un modelo propio exige conversión doble y perdería datos en cada paso |
| 5 | Deshacer con comandos inversos | Snapshots JSON: 13 MB y unos 0,5 s por paso en un tema largo |
| 6 | Mástil y teclado en SVG | Canvas: innecesario para unas 150 celdas; SVG da accesibilidad, estilos y eventos |
| 7 | Guardar solo en `.gp` | Escribir GP5 obliga a crear un exportador binario propio |
| 8 | Vue 3 en vez de React | React era un supuesto; el usuario prefiere Vue. alphaTab no depende de ninguno |
| 9 | Vue con Vite, sin Nuxt | Nuxt aporta SSR, rutas y servidor. Esta app es una sola pantalla, estática, y alphaTab necesita el navegador |
| 10 | TypeScript 6.0.3 | 7.1.2 rompe `vue-tsc`. Revisar cuando `vue-tsc` lo soporte |
| 11 | Práctica primero: velocidad, bucle, entrenador y tema oscuro en la fase 1 | El orden anterior los dejaba en las fases 2 y 4, y la app no servía para practicar hasta el final |
| 12 | IndexedDB y `localStorage` sin librería | `dexie`, elegida en el plan: sobra para dos almacenes y cuatro operaciones |
| 13 | Doce temas a elección | Un solo tema, Tokyo Night: era la decisión inicial; el usuario pidió poder elegir |
| 14 | Seis disposiciones fijas, elegidas en miniatura | Arrastrar los paneles libremente: más complejo de usar para un resultado que cabe en seis casos |
| 15 | Cambiar el instrumento como ajuste de práctica | Editar el `Score`: sería una edición, con deshacer y guardado, para algo que solo afecta a lo que se oye |
| 16 | Recortar el `Score` para los fragmentos | `display.startBar` y `barCount`: solo limitan la hoja; mapa, navegación, audio, exportación y numeración necesitarían cada uno su propio límite |
| 17 | Un motor que recarga al cambiar de pestaña | Un motor por pestaña: cada uno con su sintetizador, su banco de sonidos y su hoja en memoria |
| 18 | Cambiar la afinación en el `Score` cargado | Transponer el canal: movería todas las cuerdas por igual, y Drop D baja solo una |
| 19 | Afinador propio con YIN, sin librería | Una dependencia para una función pura que con ondas generadas falla menos de 1 cent |
| 20 | Superponer clics de alphaTab para los acentos y subdivisiones | Un metrónomo propio con Web Audio: habría que sincronizarlo con la velocidad, el bucle y las búsquedas del sintetizador |
| 21 | Banco propio sobre el incluido | Reemplazarlo: un banco de solo guitarras dejaría mudas las demás pistas |

Para cambiar una decisión, añade una fila con el motivo; no reescribas las anteriores.
