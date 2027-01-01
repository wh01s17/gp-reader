# alphaTab 1.10.0: hechos comprobados

Medido el 2026-12-29 en este equipo, con Node 26 y Chromium. Los scripts están en `tools/spikes/`.

Documentación oficial: <https://alphatab.net/docs>. Los tipos instalados (`dist/alphaTab.d.ts`) mandan sobre cualquier ejemplo en línea.

## Compatibilidad

Corpus: 245 archivos de prueba de alphaTab y 22 demos de Guitar Pro 5.

| Formato | Importa y genera MIDI | Notas idénticas tras exportar a `.gp` y reabrir |
|---|---|---|
| GP3 | 18/18 | 16/18 |
| GP4 | 23/23 | 21/23 |
| GP5 | 55/55 | 52/55 |
| GP6 (`.gpx`) | 36/36 | 36/36 |
| GP7 (`.gp`) | 50/50 | 50/50 |
| GP8 (`.gp`) | 63/63 | 63/63 |
| Demos GP5 | 22/22 | 21/22 |
| MusicXML | 221/221 | sin medir |
| TablEdit (`.tef`) | 44/44 | sin medir |
| Capella (`.capx`) | 1/1 | sin medir |

- Las 8 diferencias son **bends con más de cuatro puntos**. El formato `.gp` guarda origen, un valor sostenido y destino, así que un bend que sube, baja y vuelve a subir pierde la segunda subida.
- La comparación cubre altura, cuerda, traste, duración, posición y 17 propiedades de nota. **No cubre** letras, acordes, automatizaciones, mezcla ni estilos. La fase 5 debe ampliarla.
- Exportadores disponibles: `Gp7Exporter` y `AlphaTexExporter`. No hay exportador a GP3/4/5/GPX ni a MusicXML.

## API que se usa

| Necesidad | API |
|---|---|
| Cargar | `importer.ScoreLoader.loadScoreFromBytes`, luego `api.renderScore(score, indexes)` |
| Pistas visibles | `api.renderTracks(tracks)` |
| Ocultar partitura o tablatura | `staff.showStandardNotation`, `staff.showTablature`, luego `api.render()` |
| Velocidad, bucle | `api.playbackSpeed`, `api.playbackRange`, `api.isLooping` |
| Metrónomo, cuenta previa | `api.metronomeVolume`, `api.countInVolume` |
| Mezcla | `api.changeTrackMute`, `changeTrackSolo`, `changeTrackVolume`, `changeTrackBalance`, `changeTrackProgram` (`null`: como en la canción), `changeTrackTranspositionPitch` (semitonos; también cambia las notas que ya suenan) |
| Notas activas | `api.activeBeatsChanged` |
| Posición | `api.playerPositionChanged` (cada 64 ms aprox.; interpolar para animaciones finas) |
| Tick a tiempo musical | `api.tickCache` |
| Selección para bucle | `highlightPlaybackRange`, `applyPlaybackRangeFromHighlight` |
| Audio a archivo | `api.exportAudio` |
| Guardar | `new exporter.Gp7Exporter().export(score, settings)` |

## Trampas

1. **La fuente musical falla en producción.** En el build de Vite la busca en `/assets/font/`, pero el plugin la copia a `/font/`. El servidor devuelve el HTML de la página y la partitura queda vacía con "The music font did not load". Solución comprobada: `core.fontDirectory: '/font/'`. Si la aplicación se publica en una subruta, usa `import.meta.env.BASE_URL`.
2. **Las cuerdas están numeradas al revés de lo habitual.** `note.string === 1` es la **más grave**, pero `staff.tuning[0]` es la **más aguda**. Fórmula: `tuning[tuning.length - note.string]`. Convierte en `engine/` y usa fuera la convención 1 = aguda.
3. **El traste es relativo a la cejilla.** La altura es `fret + capo + afinación - transposición`. Para la altura usa `note.realValue`, que ya incluye cejilla y armónicos. En el mástil, la posición física es `fret + capo`.
4. **`activeBeatsChanged` informa de todas las pistas**, incluidas las silenciadas o fuera del solo. Sirve para que el mástil siga funcionando con la pista en mute. Hay entradas sin notas (silencios).
5. **Mute y solo actúan sobre canales MIDI.** Dos pistas con el mismo canal se silencian juntas. Pasa con dos pistas de percusión (ambas en el canal 9), como `Drums` y `Percussion` en `canon.gp5`; `separateDrums` lo resuelve (trampa 22). Cambiar `playbackInfo.isMute` no afecta a la reproducción: usa los métodos de `api`.
6. **La percusión tiene afinación `[0,0,0,0,0,0]`.** Decide con `track.isPercussion`, nunca por la longitud de `tuning`.
7. **El número de trastes se descarta** al importar GP3 a GP5, y al exportar siempre se escribe 24. Hay que deducirlo.
8. **`score.finish(settings)` es obligatorio tras mutar** el modelo: recalcula enlaces y posiciones. Llamarlo dos veces no altera el modelo (118 de 118 archivos).
9. **El modelo tiene ciclos.** No usar `JSON.stringify` ni `structuredClone`; usa `model.JsonConverter`.
10. **Exportar tarda** 0,7 a 0,8 s en un tema largo. Muestra progreso o pásalo a un worker.
11. **No necesita aislamiento de origen cruzado**: funciona con `crossOriginIsolated === false`.
12. **Pesa** 1,7 MB (441 kB con gzip), más 4,3 MB de SoundFont. Cárgalo de forma diferida.
13. **La reactividad de Vue lo vuelve inusable.** Con el `Score` dentro de `reactive`, `finish` pasó de 20 ms a 1,6 s y recorrer las notas, de 4 a 337 ms (186 compases, 4 pistas). Con `markRaw` o `shallowRef` se evita, pero lo correcto es no sacarlo del motor.
14. **El plugin de Vite copia `font/` y `soundfont/` dentro de `public/`** en cada build. Están en `.gitignore`.
15. **Un PDF y un `.gp5` cortado lanzan el mismo `EndOfReaderError`.** `src/engine/loadError.ts` los distingue por la firma del archivo.
16. **El primer segundo de reproducción avanza más lento** (unos 1400 ticks/s en vez de 1600). Al medir la velocidad en una prueba, espera a que pase.
17. **`midiLoaded` puede llegar antes de que `load` termine de resolverse.** Pasa desde la segunda canción, con los sonidos ya en memoria. Por eso el motor emite `ready` con `false` y `true`, y nadie más cambia ese estado.
18. **El metrónomo suena a la mitad de la música.** Pico medido con volumen 1: 0,046 contra 0,10. El motor multiplica por 3 la cuenta previa y por 2,25 el metrónomo, que superpone clics (trampa 34).
19. **En pausa la hoja no sigue al cursor**, y el cursor del DOM se mueve con retraso. Usa `scrollToBeat` con la nota de destino.
20. **Los cursores usan `z-index` altos** y tapan lo que flote sobre la hoja. El contenedor lleva `isolation: isolate`.
21. **`midiLoaded` no significa que ya suene.** El SoundFont carga aparte: antes de tenerlo, `playBeat` no hace nada ("no sound font is loaded"). Hay que esperar también `isReadyForPlayback`.
22. **Hay más de 16 canales.** El sintetizador agrega puertos de 16 y trata como percusión el canal 9 de cada uno. Medido con `canon.gp5`: con `Drums` muda en el 9, `Percussion` suena en el 25.
23. **La posición llega cada 67 ms** y `activeBeatsChanged` depende de ella: quien la espere cambia de nota 55 ms tarde en promedio (hasta 89). El cursor lo compensa con su animación. `Playhead` calcula la posición en cada cuadro; medido, el desfase baja a 3 ms en Firefox y 6 en Chromium.
24. **`downloadMidi` escribe el canal tal cual**, y un archivo MIDI solo tiene 16: con las baterías separadas (trampa 22) saldría corrupto. `src/engine/export.ts` las devuelve al 9 mientras escribe.
25. **`changeTrackProgram` no toca el modelo**: vale desde la nota siguiente y vuelve a cero con cada canción. `downloadMidi` escribe los instrumentos del archivo, y `exportAudio` solo los elegidos en `options.trackProgram`.
26. **El SoundFont trae los 128 instrumentos, pero una sola batería** (banco 128, programa 0): cambiar el programa de una pista de percusión no ofrece nada.
27. **MuseScore exporta la guitarra a MusicXML como dos pentagramas** con las mismas notas, uno en partitura y otro en tablatura. Así, el primero no tiene afinación y no se puede ocultar la partitura. `joinLinkedStaves` deja solo el de tablatura cuando el contenido es idéntico, y conserva los dos si difiere.
28. **Un MIDI puede dar el error "Protected TablEdit files are not supported"**: TablEdit no tiene firma clara. Los MIDI se reconocen antes, por su cabecera `MThd`, y no pasan por alphaTab: `src/engine/midiImport.ts` los convierte a alphaTex.
29. **Un MusicXML sin tablatura abre como partitura**, sin cuerda ni traste: se ve en el teclado, no en el mástil. alphaTab no calcula digitaciones.
30. **De Capella solo se lee `.capx`** (el `.cap` antiguo es binario), y de TablEdit, lo guardado con la versión 3 o posterior y sin protección.

31. **Para recortar compases no basta con acortar las listas**: las notas guardan enlaces (ligadura, slide, hammer-on) hacia las que ya no están. Pasar por `JsonConverter` los rehace, y los que apuntan fuera desaparecen. Antes hay que heredar lo que se anota solo donde cambia (tempo, `beamingRules`, automatizaciones de instrumento, volumen y paneo), copiar las notas de los compases con `simileMark` y reescribir la letra, que se cuenta desde la primera sílaba. Lo hace `src/engine/excerpt.ts`, probado con tres cortes en cada archivo del corpus.
32. **`contextmenu` en Linux y Mac llega al apretar, no al soltar**: un `popover="auto"` abierto ahí se cierra al soltar el botón. El menú de compases usa `manual`.
33. **La marca de alphaTab no sale en canciones de hasta 10 compases** con una o dos pistas a la vista: es así en la propia biblioteca, y por eso no se ve en el ejercicio. En las demás va al final del primer sistema. Un fragmento corto de una canción larga la perdería, así que `excerpt.ts` escribe el crédito al pie, en la hoja y en la impresión.
34. **Los clics del metrónomo se pueden reescribir en `midiLoad`**, que llega antes de cargar el MIDI: son los `AlphaTabMetronomeEvent`, y si hay alguno el sintetizador no genera los suyos. Solo tienen dos fuerzas: 120 si `metronomeNumerator` es exactamente 0 y 70 si no. Dos en el mismo instante se suman. La cuenta previa sale del primer clic desde donde se empieza y dura `(pulsos del compás + metronomeNumerator) × duración` menos lo que falte para ese clic: si el número miente, la cuenta dura de más o de menos. Sus propios clics no se pueden cambiar.
35. **Varios bancos se apilan** con `loadSoundFont(datos, true)`: gana el último que traiga ese programa, y si ninguno lo trae se usa el piano. Un banco dañado dispara `soundFontLoadFailed` y no toca los demás, pero con `false` los anteriores ya se quitaron. No se puede quitar uno solo. Cargar un banco pausa la reproducción. `exportAudio` usa los que estén cargados.
36. **El metrónomo toca la tecla 33 de la batería normal (banco 128, programa 0)** del último banco que la traiga. Si esa batería no tiene la tecla, el clic queda mudo sin avisar.
37. **La tipografía musical se puede cambiar en vivo**, aunque alphaTab solo la elige al arrancar. Son dos partes: las medidas, con `engravingSettings.fillFromSmufl(...)` dentro de `updateSettings`, y la letra, con una regla CSS más específica que `.at-surface.at .at`. Ninguna tipografía trae todos los símbolos (a Leland le faltan 104 de 287): hay que mezclar sus medidas con las de Bravura y dejar `alphaTab` al final de `font-family`.
38. **La ventana de impresión no hereda los estilos de la página ni sus tipografías.** `printScore` se las copia. `api.print` no devuelve la ventana, así que se toma de `window.open`.
39. **La marca de alphaTab es un trazado dentro de las líneas del pentagrama**, no texto: cambiar las letras no la toca. `NotationElement.BarNumber` solo da la letra de su etiqueta opcional (`attributionLabel`), que aquí va vacía.
40. **No se puede quitar un tiempo mientras alphaTab dibuja.** El worker devuelve medidas por índice y se leen sobre el `Score` como esté en ese momento: si falta un tiempo, lanza `Cannot read properties of undefined (reading 'voice')`.
41. **`finish` no se deshace volviendo a llamarlo.** Convierte en nota normal una ligadura sin origen, copia trastes a las ligadas, arrastra let ring y palm mute a los silencios y conserva enlaces viejos de hammer y slide. Llamarlo dos veces sí da lo mismo que una.
42. **Un calderón se contagia** a los tiempos de las demás pistas que caen en el mismo lugar.
43. **`Gp7Exporter` conserva** notas, efectos, textos, letra, acordes, tempo y mezcla de los 245 archivos del corpus. Pierde la doble barra del último compás, el cambio de instrumento de un primer tiempo que repite el de la pista, y las curvas de más de cuatro puntos. No se comprobó con Guitar Pro.
44. **Las llaves solo unen pistas seguidas con el mismo instrumento MIDI** (`GroupSimilarInstruments`): violín y violonchelo quedan separados. `renderer.renderScore` copia la canción en el acto, así que se puede cambiar antes y reponer después.
45. **`print` dibuja más tarde**, cuando cargan las letras de la ventana: ahí hay que pasarle una copia de la canción.
46. **El nombre de una pista sin `style` sale del color de lo último dibujado.** Un `TrackStyle` lo arregla.
47. **Un `.gp` siempre trae cuerdas.** `Gp7Exporter` le pone a una flauta o a un piano la afinación de una guitarra, con la tablatura escondida. `dropMadeUpStrings` las quita al abrir.
48. **En alphaTex, un pentagrama vacío sin `\tuning none` recibe las cuerdas de una guitarra**, salvo el piano.
49. **Solo y mute quedan en el sintetizador por canal.** Al quitar una pista en solo hay que apagarlo, o calla a las demás.
50. **`finish` enlaza un ligado o un slide con su destino, pero no lo suelta** al apagar `isHammerPullOrigin` o `slideOutType`: hay que limpiar `hammerPullDestination` y `slideTarget` de las dos notas.
51. **Tapping, slap, pop y rasgueos son del `Beat`, no de la nota.** Un rasgueo sin `brushDuration` suena como un acorde a la vez.
52. **`harmonicValue` no sigue al traste.** Un armónico natural necesita el punto exacto de la cuerda (2,4 en el traste 2; 14,7 en el 15), y hay trastes donde no existe.
53. **La dinámica está en cada `Beat`** y solo se dibuja donde cambia, salvo que `showDynamics` diga otra cosa. Un tiempo nuevo parte en *f*.
54. **La forma de un bend la deduce `finish`, y simplifica los puntos.** Solo lo hace con `bendType` en `Custom`; quita los que sobran, así que hay que volver a leer la curva después. Entre 0 y 60 va el tiempo, y cada unidad de altura es un cuarto de tono.
55. **`trillValue` es una altura y no un traste.** Al cambiar el traste, la cuerda o la afinación hay que moverlo, o el trino suena y se escribe a otra distancia.
56. **Una apoyatura es un `Beat` con `graceType`**, con `displayDuration` 0. La que va antes del pulso se relee con `graceSlash`: sin ponerlo al crearla, cambia el dibujo tras guardar.
57. **Cada compás hereda la agrupación de corcheas del anterior** (`beamingRules`), aunque su cifra sea otra. Un `.gp` siempre la trae, así que cambiar el compás obliga a escribir una nueva y a devolver la de antes donde termina el cambio.
58. **Un `.gp` guarda una sola armadura por compás**, la del primer pentagrama. Las demás salen de su transposición, y una canción que tenía otra cosa vuelve distinta.
59. **Un final alternativo sigue valiendo en los compases sin marcar** al reproducir, pero su corchete solo cubre los marcados. Una repetición sin inicio vuelve al inicio del grupo, que puede ser el compás 1.
60. **`JsonConverter` conserva los números internos (`id`) de tiempos y notas.** Si la copia vuelve a la misma canción hay que darles otros, o la hoja y el sonido confunden una nota con la otra.
61. **El número de un golpe (`percussionArticulation`) depende de la pista.** Es un lugar en `track.percussionArticulations` o, si esa lista no llega hasta ahí, el número de la batería común, que en los golpes habituales es el de General MIDI. Al llevar un golpe a otra pista hay que buscarlo en la suya (`src/editing/drums.ts` y `clipboard.ts`). La batería común solo se obtiene con `registerDefaultPercussionArticulations`.
62. **`note.stringTuning` ya incluye la cejilla**, y `trillFret` se calcula con él. Los trastes del modelo se cuentan desde la cejilla, así que al moverla hay que leer los trinos antes.
63. **La letra no está en las notas.** `Lyrics` guarda sílabas en orden y la n-ésima va en el n-ésimo tiempo con notas desde `startBar`. Quitar o agregar compases la corre. `beat.lyrics` se lee del pentagrama del tiempo: al mover un tiempo a otro pentagrama hay que leerla antes.
64. **Los diagramas de acordes del inicio solo se dibujan con la hoja entera.** Con `firstChangedMasterBar` no aparecen ni se van. `Editor` compara `drawnChords` antes y después, y si cambió pide dibujar todo. Al reabrir un `.gp`, `barreFrets` trae el mismo traste repetido.
65. **Tocar con una grabación es otro reproductor.** Con `PlayerMode.EnabledBackingTrackWithSynthesizer` la grabación (`score.backingTrack.rawAudioFile`) marca el tiempo y el sintetizador la sigue. Al cambiar de modo con `updateSettings`, alphaTab crea un reproductor nuevo con el banco incluido: hay que volver a poner el propio y esperar, porque cargarlo pausa. No hace la cuenta previa, y se salta las notas de los primeros milisegundos tras dar play: una redonda al inicio puede no oírse.
66. **Los puntos de sincronía valen también sin grabación** (`useSyncPoints`, encendido de fábrica): el sintetizador solo seguiría los tiempos del audio. El motor lo apaga cuando no hay una puesta.
67. **Un `.gp` guarda los puntos contados desde el primero**, y lo que ese tarda en llegar va en `FramePadding`, que solo se escribe si hay grabación. Para guardarlos sin el audio hace falta una de cero bytes (`src/engine/recording.ts`).
68. **`currentTime` y `endTime` siguen el tempo escrito** aunque mande la grabación. El tempo real está en `modifiedTempo`, ya multiplicado por la velocidad.
69. **Un compás con signo de repetir los anteriores (`simileMark`) suena, pero `tickCache` no trae sus notas**: solo un silencio del largo del compás. Las notas hay que buscarlas en el compás de origen (`sourceOf`), o ponerlas de verdad en el compás (`writeOut`). La línea de reproducción va de silencio a silencio, así que al final de ese compás ya entra en el siguiente.
70. **Suena unos 12 dB más bajo que la música grabada y no trae limitador.** `masterVolume` admite hasta 3, pero una canción cargada satura. Desde la 1.10, `api.player.output.destination` acepta un nodo propio; hay que ponerlo de nuevo con cada reproductor, y el de una grabación no lo tiene. Leer `output.context` hace que alphaTab ya no lo suspenda en pausa, aunque sí lo reanuda al reproducir. El `DynamicsCompressorNode` no sirve para frenar los picos: aplasta los acentos del metrónomo y el primer golpe tras un silencio, y cada navegador lo hace distinto. Una curva fija (`WaveShaperNode`) no.
71. **En Firefox, leer `AudioContext.outputLatency` puede congelar la página** (162), sobre todo tras recargar con el audio sonando. alphaTab lo lee con cada mensaje al sintetizador. `src/engine/outputLatency.ts` lo reemplaza por un valor fijo antes de crear la API. Al subir alphaTab, comprueba que no lo lea por otra vía (`getOutputTimestamp`).

## Comprobar con MuseScore

MuseScore 4.7.8 (`mscore`) abre los `.gp` exportados. Notas en el MusicXML que genera, desde el original y desde el exportado:

| Tema | Original | Exportado |
|---|---|---|
| `serenade.gp` (GP7) | 2586 | 2586 |
| Demo GP5 `06 - Funky Blues` | 658 | 658 |
| `canon.gp5` | 12252 | 12183 |

`canon.gp5` necesita `--force` también en su versión original (sale con código 40 sin él). La diferencia de 69 notas no está explicada: puede venir de los importadores de MuseScore, que son distintos para GP5 y GP7. Revisarla en la fase 5.

```sh
node exportar.mjs <archivo gp>      # escribe out.gp
QT_QPA_PLATFORM=offscreen mscore -o out.musicxml out.gp
grep -c '<note' out.musicxml
```

## Velocidad y bucle en vivo

Medido en Chromium con un `.gp5` real de 4 pistas y 186 compases (script no guardado):

- `api.playbackSpeed` se puede cambiar mientras suena. A 100, 95, 70, 50 y 125 % avanzó 1600, 1515, 1120, 800 y 2000 ticks/s, sin cambios de estado del reproductor.
- `api.playbackRange` con `api.isLooping` repite el compás elegido y también se puede activar mientras suena.
- Una app mínima en Vue 3 con Pinia, compilada con Vite, cargó la fuente musical y cambió la velocidad en vivo.

## Sin comprobar

- Safari. En Firefox 162 pasa la suite de navegador (`pnpm test:firefox`), salvo los archivos de prueba de alphaTab, que solo se abren en Chromium.
- Rendimiento con temas de más de 500 compases.
- Compatibilidad de los `.gp` exportados con Guitar Pro 7/8 real.

## Repetir las mediciones

```sh
# corpus, en una carpeta fuera del proyecto
git clone --depth 1 --filter=blob:none --sparse https://github.com/CoderLine/alphaTab.git
cd alphaTab && git sparse-checkout set packages/alphatab/test-data

# en tools/spikes
npm install
node corpus.mjs <carpeta con archivos gp>
node edit.mjs <archivo gp>
node finish-idempotente.mjs <carpeta>

# navegador: copiar un tema como web/public/canon.gp5 y, dentro de web/
npx vite build && npx vite preview --port 4391
node play.mjs http://localhost:4391/
node render.mjs http://localhost:4391/
```

Los scripts de navegador usan `/usr/bin/chromium`.
