# Estado

**Fase actual:** 7 terminada: versión 1.46.0. En práctica se puede arrastrar de nota a nota para repetir un pasaje dentro de un compás o entre varios. Hechos los acordes, el buscador de escalas, la digitación automática, tocar con una grabación, escribir con un teclado MIDI y abrir archivos MIDI. De la fase 6 quedaron hechas la canción nueva, los compases, la escritura en la partitura, los instrumentos, la batería, los efectos, los cambios de compás, tonalidad, tempo y repeticiones, y copiar y pegar compases; la afinación, la cejilla y el instrumento del archivo; las voces; elegir tiempos y transponer; texto, letra y secciones. Publicado en https://gp-reader-six.vercel.app; cada push a `main` despliega.
**Próximas mejoras:** [plan de práctica para la 1.x](PLAN.md#próximas-mejoras-de-práctica-en-la-1x). Pestañas, fragmentos, pantalla completa, afinación, transposición, escalas y acordes están hechos (1.11 a 1.15), el metrónomo con subdivisiones y acentos (1.16) y los SoundFonts propios (1.17). Con eso queda terminado el plan de práctica; el EQ por pista se descartó.
**Bloqueos:** ninguno.

## Hecho

- Versión para practicar (fases 0 y 1) y mejoras posteriores, con 608 pruebas unitarias y 178 de navegador.
- Varias tablaturas en pestañas, menú de compases y fragmentos en su propia pestaña.
- Transposición de la canción o de una pista, afinaciones alternativas y afinador con micrófono.
- Escalas, intervalos y acordes en el mástil y el teclado.
- Metrónomo con subdivisiones y acentos por compás.
- SoundFonts propios sobre el incluido.
- Práctica a pantalla completa, lupas para la hoja y tamaño de la interfaz.
- Fase 2: metrónomo, cuenta previa, volúmenes (por pista, de la canción, del metrónomo y general), paneo, notación, zoom, varias pistas en la hoja, vista en una línea, barra de posición, desplazamiento manual y CI. Solo, mute y volumen comprobados midiendo el audio.
- Fase 3: mástil y teclado de la pista activa, con nota siguiente o compás, nombres (C D E o Do Re Mi), zurdos y tamaño ajustable.
- Fase 5: modo edición con cursor, deshacer y rehacer, copia automática de los cambios y descarga en `.gp`.
- De la fase 6: canción nueva con guía y estilos de música; agregar, insertar y borrar compases; escribir en la partitura; agregar, mover y quitar instrumentos; batería; efectos y dinámica; compás, tonalidad, tempo y repeticiones; copiar y pegar compases; afinación, cejilla, instrumento y nombre de cada pista; hasta cuatro voces; elegir varios tiempos; transponer; secciones, texto y letra.
- Fase 4: biblioteca local, uso sin conexión e instalación, secciones, mapa, ayuda, impresión y exportación a MIDI y WAV.
- Inicio con un riff en perspectiva que recorre las seis cuerdas y sigue la velocidad elegida y un mástil que responde al puntero, acerca de y animaciones con GSAP.
- Ajustes en un solo menú: doce temas, trece mástiles, doce teclados, movimiento de cuerdas y teclas, y seis disposiciones del mástil y el teclado, dos de ellas en la misma fila.
- Instrumento de cada pista elegible en vivo entre los 128 de General MIDI, con búsqueda; se guarda por canción y suena también en el audio exportado. La batería no cambia: el banco trae un solo kit. El MIDI exportado conserva los instrumentos del archivo.
- Abre también MusicXML, TablEdit y Capella. Y MIDI, desde la 1.41. Los errores dicen qué hacer con un archivo de MuseScore o un TablEdit antiguo o protegido.
- Los 511 archivos de prueba de alphaTab (245 de Guitar Pro, 221 MusicXML, 44 TablEdit y 1 Capella) abren y quedan listos para reproducir en la aplicación (repetido con la 1.9).
- Teléfono, de pie y acostado: velocidad, bucle y hoja siempre en pantalla, pistas y sonido en un panel que se abre encima, y un camino de notas más largo en el inicio.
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
- Toda la interfaz de escritorio al 90 % de su tamaño inicial.
- Un volumen de la canción aparte del metrónomo; los volúmenes generales, al pie del panel lateral junto a Metrónomo y Cuenta.
- Textos breves y sin frases de relleno. Sin controles repetidos ni porcentaje en el título de la página.
- Nombre visible "GP Reader"; repositorio y dirección siguen como `gp-reader`.
- Incorporar al plan de práctica las pestañas, el menú contextual para crear fragmentos y la pantalla completa.
- Planificar el afinador con micrófono, afinaciones alternativas, transposición, escalas en el mástil, intervalos, identificación y diagramas de acordes.
- Metrónomo con subdivisiones y acentos, y SoundFonts propios. El EQ por pista se descartó: exigía un parche de alphaTab.
- Editar también en la partitura, no solo en la tablatura.
- El editor, desde el 2026-12-31. Su barra tiene que ofrecer descartar y salir.
- Botón para una canción nueva en el inicio, con una guía para configurar lo básico. El estilo de música propone valores: con jazz, las corcheas van con swing, y se puede apagar.

## Supuestos tomados sin preguntar

El usuario puede cambiarlos. Hasta entonces son válidos.

- Aplicación estática sin backend, con los archivos en el equipo del usuario.
- Interfaz en español, escritorio primero.
- Vue con Vite, sin Nuxt.
- Guardar solo en `.gp`.
- Pestañas: la tira aparece desde la segunda, abrir una canción ya abierta va a su pestaña y al recargar no se recuperan.
- Fragmentos: conservan la velocidad y la mezcla de partida, se numeran desde 1 y sus ajustes se pierden al cerrar la pestaña.

## Sin comprobar

- Los `.gp` guardados, en Guitar Pro 7 u 8 y en MuseScore, que ya no está instalado en este equipo.
- El editor en un teléfono de verdad. En el teléfono se escribe tocando el mástil; no hay teclado de números en pantalla.
- SoundFonts grandes, de cientos de MB: se probaron de hasta 4,3 MB.
- El afinador con un micrófono y un instrumento reales: las pruebas usan un micrófono simulado.
- MusicXML, TablEdit y Capella con canciones reales de usuarios: se probaron los archivos de alphaTab, casi todos cortos, y de Capella hay uno solo.
- Mantener el dedo sobre un compás para abrir el menú, en un teléfono de verdad. En iOS no se espera que funcione; queda el botón junto a Bucle.
- Safari y teléfonos reales. Las pruebas de navegador incluyen teléfonos emulados en Chromium desde 360 × 640 de pie y 568 × 320 acostados.
- Firefox instalado, el del usuario, a mano y con sonido: la suite (`pnpm test:firefox`) usa el Firefox 162 de Playwright, sin ventana. Ahí la disposición en teléfono se prueba sin emulación y la pantalla completa en teléfono no se prueba. La integración continua solo usa Chromium.

## Registro

Una entrada por sesión, la más reciente arriba: fecha, qué cambió, qué se comprobó y qué quedó pendiente.

### 2027-01-01 (bucle por notas, 1.46.0)

- Al practicar, el arrastre elige desde el ataque de la primera nota hasta el final de la última. Se guardan los ticks relativos a sus compases. Los campos numéricos siguen eligiendo compases completos y en edición se mantiene la selección de tiempos.
- Chromium y Firefox pasaron las pruebas de arrastre entre compases, arrastre inverso dentro de uno y recuperación al reabrir y desde el menú. La prueba de pegar tiempos en el editor falló en la tanda de Chromium y pasó al repetirla por separado.
- Se comprobó con `pnpm check` y las pruebas unitarias. En Firefox se ejecutaron las tres pruebas de selección del bucle.

### 2027-01-01 (Firefox, 1.45.2)

- Pedido del usuario: la suite completa en Firefox. Fallaron 17 de 176; tres causas eran de la aplicación y el resto, de las pruebas.
- **Página congelada al recargar mientras suena** (una de cada doce veces, más o menos). Es el botón Reproducir desactivado que ya se había visto en Firefox 162 sin explicación. La pila del proceso muestra un interbloqueo en la consulta nativa de `outputLatency`, y se repite sin alphaTab ni la aplicación. `src/engine/outputLatency.ts` da un valor fijo en Firefox: cero cuelgues en 85 recargas. Se probó medirlo en otro contexto, con igual y con otra frecuencia, y también se congela.
- Costo: con audífonos Bluetooth en Firefox el cursor ya no compensa su retardo.
- **Texto perdido con Escape:** si el panel se cierra con el campo enfocado, Firefox no siempre lanza `change`. `TextField` guarda también con Escape.
- **Acentos del metrónomo:** el `DynamicsCompressorNode` de la 1.45.1 dejaba el acento en 0,36 contra 0,30 del pulso en Firefox, y el primer golpe en una fracción en ambos navegadores. Ahora es una curva fija (`WaveShaperNode`): 0,73 contra 0,42, igual en los dos.
- Nuevo `pnpm test:firefox`. Pruebas adaptadas: nada de arrastrar fuera de la ventana, micrófono simulado, `route` con service worker y emulación de teléfono.

### 2026-12-31 (más volumen, 1.45.1)

- Salió de una duda del usuario. Medido en el WAV exportado: una guitarra sola quedaba en −34 LUFS y una banda en −25; la música en streaming ronda −14. Ahora, −20 y −12, sin saturar.
- `src/engine/speaker.ts` pone una ganancia y un limitador entre alphaTab y los parlantes, y suspende la salida tras 10 s sin sonar, porque alphaTab deja de hacerlo cuando se le pide el contexto (hecho 70). El WAV sube lo mismo, o hasta donde cabe su pico (`amplify`).
- Con grabación no se puede poner el limitador: ahí el sintetizador sube solo al doble.
- La prueba de navegador abre diez guitarras saturadas a la vez y exige que no pase de 1. El umbral de `metronome.spec.ts` subió con el volumen; las proporciones entre acento, pulso y subdivisión son las de antes.
- Sin comprobar: la mezcla con una grabación real, escuchada.

### 2026-12-31 (notas en vez de signos de repetir, 1.45.0)

- Pedido del usuario. Con la preferencia `repeatSigns` apagada, `src/engine/simile.ts` cambia cada signo por una copia real de las notas al cargar la canción. No basta con cambiar el dibujo: el cursor, el mástil y la edición buscan los tiempos en el modelo.
- `withSigns` repone los signos al guardar, solo donde el compás y el que repite siguen como estaban antes de editar. Un signo doble vuelve entero o no vuelve.
- Con historial de deshacer no se cambia en vivo, porque los pasos guardan referencias a las notas de antes: vale desde la próxima vez que se abre. Al cambiar de pestaña, la canción se conserva en memoria solo si tiene historial; si no, se lee de nuevo.
- `relink.ts` pasó de `src/editing/` a `src/engine/`, que ahora también lo usa.
- En 552 compases y 4 pistas, el cambio detiene la pantalla unos 240 ms.

### 2026-12-31 (secciones en el teléfono, 1.44.2)

- Pedido del usuario: con muchas secciones, la fila sobre la barra de posición no se leía en un teléfono. Ahí la reemplaza `SectionPicker.vue`: una lista del sistema con la actual y flechas a los lados.

### 2026-12-31 (notas en los compases «igual que antes», 1.44.1)

- Salió de una pregunta del usuario sobre el signo de repetir dos compases. El signo viene del archivo y suena bien, pero el mástil y el teclado quedaban vacíos: `TrackTimeline` ahora toma las notas del compás que se repite. `sourceOf` pasó a `src/engine/simile.ts`, porque ya estaba copiada en dos archivos.

### 2026-12-31 (velocidad en BPM, 1.44.0)

- Pedido del usuario: solo se podía cambiar por porcentaje. Los BPM que se leían sobre el campo ahora se escriben, con la misma pieza que «Compás 1 de 8» (`ui/QuickNumber.vue`).
- La velocidad se guarda con precisión de 0,1 % en vez de 1 %: con 1 %, a 187 BPM no se podía pedir cualquier número. El porcentaje se sigue mostrando entero.
- Los BPM valen para el compás actual; lo que se guarda es la proporción, así que los cambios de tempo de la canción se respetan.

### 2026-12-31 (barra de reproducción centrada, 1.43.1)

- Pedido del usuario. El bloque del medio ya estaba centrado, pero no se veía así: play tenía dos botones antes y tres después, y un lado medía 100 px más que el otro. Ahora play y detener miden lo mismo y son el centro, y el entrenador estira sus campos hasta igualar al otro lado.
- `app/feed.ts` entrega el último aviso a quien se suma tarde: el reloj quedaba en 0:00 si se volvía a montar en pausa.

### 2026-12-31 (barra clásica, 1.43)

- Pedido del usuario: poder elegir entre la barra simple y una con menús completos. `shell/menus.ts` describe los menús, `ui/MenuList.vue` los dibuja y `shell/menuBar.ts` hace que se recorran con el mouse o las flechas. Archivo y Ajustes son los mismos paneles en las dos.
- Al editar, los menús no muestran las teclas de una letra: ahí escriben música.
- Entre 82 y 112 rem los botones de la hoja quedan solo con su icono, porque los menús ocupan ese lugar; el nombre está en Ver y al pasar el mouse. En un teléfono siempre va la simple.

### 2026-12-31 (barra de arriba, 1.42.2)

- Pedido del usuario: sin el nombre, los botones quedaron flotando. A la izquierda van los menús (Archivo y Ajustes) y los avisos («Editada», compases por corregir); a la derecha, la hoja, los instrumentos y Editar.

### 2026-12-31 (nombre y pestañas, 1.42.1)

- Pedido del usuario: el nombre se repetía en la barra y en la pestaña, y nunca calzaban. Eligió que vaya siempre en la pestaña: la tira se ve aunque haya una sola canción, sin botón de cerrar, y lleva el nombre, los compases del fragmento, el autor y el disco. En la barra quedan «Editada» y los compases por corregir. La excepción es un teléfono acostado con una sola canción: sin alto para otra fila, el nombre va en la barra. En lo demás, el `h1` sigue para los lectores de pantalla.
- En el teléfono, Editar pasó a la fila de arriba, donde estaba el nombre.

### 2026-12-31 (drops, 1.42)

- Pedido del usuario. `domain/drops.ts` calcula las notas exactas de cada drop y las pone en grupos fijos de cuerdas (drop 2: cuatro seguidas; drop 3: salta una tras el bajo; drop 2/4: dos, salta una y dos), así que no pasa por la búsqueda de `voicings.ts`. Con séptima, en guitarra se alcanzan todas; en algunas novenas la mano no llega y la celda queda vacía. En un ukelele, con las cuerdas tan juntas, pocas.
- Las novenas van sin la quinta y con la fundamental, para que el acorde se reconozca. Sin fundamental, como en el jazz con bajista, no se ofrecen.
- El nombre escrito no lleva el bajo (Cmaj7 y no Cmaj7/E), igual que en las inversiones del piano.

### 2026-12-31 (abrir MIDI, 1.41)

- `domain/midiFile.ts` lee el archivo, `domain/rhythm.ts` elige la subdivisión de cada pulso y las figuras, y `domain/midiToTex.ts` arma la canción en alphaTex. Las canciones de Guitar Pro del corpus, exportadas a MIDI y vueltas a abrir, conservan al menos el 90 % de los ataques de cada parte y ningún compás queda corto.
- Límites: una voz por pentagrama, así que una nota larga bajo otras termina donde entra la siguiente; una sola dinámica por parte; sin bends, pedal ni cambios de instrumento a mitad de la canción. El tempo es el promedio de cada compás. Falta probar con MIDI de usuarios.

### 2026-12-31 (teclado MIDI, 1.40)

- Entrada paso a paso, no en tiempo real: la figura se elige antes. Probado con un teclado simulado; falta uno de verdad, y Firefox.

### 2026-12-31 (tocar con una grabación, 1.39)

- La grabación lleva el tiempo y el sintetizador la sigue (trampas 65 a 68 de ALPHATAB). Comprobado con un WAV de prueba: 3 s por compás donde la canción dice 2, a media velocidad, en bucle, tras editar y tras recargar.
- Las marcas a mano tiemblan: `pointsFrom` descarta las que se apartan menos de 45 ms del tempo parejo.
- Límites: en los fragmentos no hay grabación; el reloj de la barra cuenta con el tempo escrito; la cuenta previa se desactiva; tras dar play puede faltar la primera nota del sintetizador. Falta probar con grabaciones reales y en Firefox.

### 2026-12-31 (digitación automática, 1.38)

- `domain/handPath.ts` compara las formas de tocar cada momento y elige el camino con menos esfuerzo en todo el pasaje, no nota por nota. Lo ligado o deslizado va en una sola cuerda. Los armónicos naturales, las notas muertas y lo enlazado con algo de fuera del pasaje no se mueven.
- No considera que dos voces compartan la mano: cada una se digita aparte.

### 2026-12-31 (buscador de escalas, 1.37)

- `engine/heard.ts` suma cuánto dura cada nota y en cuál termina. `domain/scaleFinder.ts` puntúa las escalas: lo que queda fuera pesa más, después las notas de la escala que no suenan, la tónica y dónde descansa. Eso separa La menor de Do mayor, que tienen las mismas notas.

### 2026-12-31 (acordes, 1.36)

- Empieza la fase 7. `domain/voicings.ts` busca las formas probando cada cuerda en ventanas de cuatro trastes, con cuatro dedos y cejilla, y las ordena por esfuerzo. Una prueba comprueba con `identifyChord` que cada forma suene como su acorde, en guitarra, ukelele y siete cuerdas.
- En instrumentos sin cuerdas graves (ukelele, banjo) el bajo puede ser cualquier nota del acorde.
- En la hoja los nombres van siempre con letras, aunque la interfaz use Do, Re, Mi.

### 2026-12-31 (secciones, texto y letra, 1.35)

- alphaTab reparte la letra por orden, sílaba a sílaba. Al escribir o borrar una nota la letra se corre, como en Guitar Pro. Al cambiar compases enteros, `keepLyrics` (`words.ts`) deja cada sílaba en su nota y las que esperaban nota siguen esperando.
- La barra de edición impide que sus botones tomen el foco, y eso alcanzaba a los paneles: en Compás no se podía hacer clic en los campos. `PopMenu` ya no deja pasar ese bloqueo.
- Algunos archivos (TablEdit) llevan un ligado más allá del tiempo siguiente. `relink` lo soltaba con cualquier edición y deshacer no lo reponía: ahora `farLinks` los anota antes y se respetan.
- Un campo con `:value` pierde lo escrito si algo se redibuja. `ui/TextField.vue` guarda una copia local.

### 2026-12-31 (elegir tiempos y transponer, 1.34)

- Lo elegido va de un ancla al cursor (`selection.ts`), en una sola voz. Los cambios lo mantienen elegido; escribir una nota lo suelta.
- Arrastrar entre compases sigue marcando compases, para el bucle y para copiarlos.
- Pegar tiempos ocupa lo que duran. Si algo queda a medias, se completa con silencios. Un tiempo que cruza la barra no se parte: su compás queda en rojo.
- Transponer mantiene la cuerda si alcanza; si no, otra cuerda, y al final otra octava. El diagrama de un acorde transpuesto se quita y su nombre cambia.
- `editor.ts` pasó de 1000 líneas y se dividió: `barEditor.ts`, `trackEditor.ts`, `selection.ts` y `arrangement.ts`.
- La 1.33 no salió sola: su prueba mostró que un clic sobre una nota de otra voz no cambiaba si la voz elegida tenía una nota larga en esa cuerda. Se corrigió aquí.

### 2026-12-31 (voces, 1.33)

- El cursor lleva la voz. Las que faltan se agregan vacías al elegirlas, en todos los compases del pentagrama: no cuentan como un cambio.
- Al cambiar de voz el cursor queda en el mismo momento del compás. Al cambiar de pista vuelve a la voz 1.
- Un clic escribe en la voz elegida, salvo que ahí no haya nota y en otra sí.
- El compás incompleto se revisa en las cuatro voces, en las que tengan algo.
- El atajo es `Q`: `Alt+1` a `4`, como estaba previsto, cambia de pestaña en los navegadores de Linux.

### 2026-12-31 (afinación, cejilla, instrumento y nombre, 1.32)

- Van en el panel Ajustar de la pista elegida, solo al editar. Sonido y Afinación siguen siendo de práctica: al cambiar los de la canción, los de práctica se quitan.
- Manteniendo el sonido, cada nota busca su misma cuerda y, si no alcanza, otra; al final, otra octava. Un acorde que no cabe pierde la nota que sobra.
- Con otra cantidad de cuerdas siempre se mantiene el sonido.
- Los diagramas de acorde se ocultan si cambian los trastes: dirían dónde no es. Queda su nombre.
- Los cambios de instrumento a mitad de la canción se conservan, pero no se editan.

### 2026-12-31 (batería, 1.31)

- Los golpes van en el lugar del mástil y el teclado, y valen también para practicar. Con los dos paneles abiertos se ven una sola vez.
- Quince golpes fijos, más los que use la canción (congas, cencerro, palmas).
- El golpe se escribe en la lista propia de la pista: cada archivo numera los suyos a su manera.
- En la batería no hay ligaduras ni alturas. El charles abierto reemplaza al cerrado, y la caja al aro.
- Agregarla la pone al final. En una orquesta hay que moverla.
- Falta: redobles, y elegir otra batería (el banco incluido trae una sola).

### 2026-12-31 (copiar y pegar compases, 1.30)

Lo pidió el usuario: marcar compases, clic derecho, copiarlos con todo y pegarlos en otra sección.

- Lo marcado es la misma selección que usa el bucle. Copiar desde la lectura entra a editar, porque lo copiado es para pegarlo.
- Probado con todo el corpus: lo pegado queda igual al original y se deshace.
- Pegar no trae el tempo, la tonalidad ni las repeticiones del original. En compases nuevos sí trae la cifra.
- La batería se copia y se pega, solo entre baterías. En un fragmento no se puede copiar.
- Falta: elegir tiempos sueltos dentro de un compás.

### 2026-12-31 (compás, tonalidad, tempo y repeticiones, 1.29)

- Todo está en el botón Compás de la barra de edición, y también se puede usar en la batería.
- Las notas no se mueven al cambiar el compás: los que quedan largos o cortos se marcan en rojo.
- Volver a poner el tempo que venía quita el cambio.
- Falta: anacrusa, segno y coda, que se leen y se conservan pero no se editan.

### 2026-12-31 (bend, apoyatura y trino, 1.28)

Con esto quedan todos los efectos previstos en la fase 6.

- El bend se elige por su forma y su altura, y la curva se arrastra con el mouse o se mueve con las flechas. Tiene hasta cuatro puntos: es lo que guarda un `.gp`.
- La apoyatura parte un tono más abajo en la misma cuerda y toma el cursor. Una por tiempo; un archivo con varias se lee y se quita entero.
- El trino es de medio tono o de un tono. Uno de otra distancia que venga en un archivo se conserva, pero no aparece marcado.
- Falta: palanca de trémolo, que no estaba en el plan, y comprobar los `.gp` en Guitar Pro real.

### 2026-12-31 (estela del inicio, 1.27.1)

El usuario vio que la estela de las notas largas desaparecía de golpe. `drawHighway` solo recibía las notas por venir; ahora también las que ya sonaron, mientras les quede estela.

### 2026-12-31 (efectos, 1.27)

Botón «Efectos» en la barra de edición, con los nombres a la vista: sueltos serían más de veinte iconos. Las teclas son las de Guitar Pro 5; `I` dejó de insertar un tiempo.

- Un efecto va a la nota del cursor y, si ahí no hay, a todo el acorde. Tapping, slap, pop y rasgueos son siempre del tiempo entero, porque así los guarda alphaTab.
- La dinámica vale hasta el próximo cambio. Lo que se escribe después toma la de la nota anterior.
- El armónico natural solo se ofrece en los trastes donde existe, y al cambiar de traste se corrige o se quita.
- Escape con un menú abierto ya no saca de la edición.
- A pedido del usuario se repasaron todos los `.md` y los textos del inicio, de «Acerca de» y de la descripción del sitio, que solo hablaban de practicar. El README tiene índice y cinco capturas, y `tools/screenshots.mjs` las rehace con música escrita para eso.
- Comprobado: `pnpm check`, `pnpm test` (476, y 45 con el corpus), `pnpm test:e2e` (152), `pnpm test:corpus` (27) y capturas de 1024 a 1920 px y de 390.
- Falta: bend con su editor de curva, apoyatura y trino. No se comprobó en Guitar Pro real cómo abre el `.gp` con estos efectos; sí que alphaTab los relee iguales.

### 2026-12-31 (componer con varios instrumentos, 1.26)

Segunda entrega de lo pedido: agregar, mover y quitar instrumentos, y partir con un conjunto. Los datos de cada instrumento (clave, octava, afinación) y los conjuntos están en `src/domain/ensembles.ts`.

- «Volver al archivo original» después de cambiar las pistas también repone la mezcla de fábrica: sus números ya no calzan.
- Falta: agregar una batería (todavía no se edita) y transportar en la hoja los instrumentos que se escriben en otro tono.

### 2026-12-31 (barra de arriba, 1.25)

El usuario encontró la barra recargada, con los ajustes repartidos en varias partes, y pidió que se viera como un programa serio. Quedan dos menús (Archivo y Ajustes) y los botones de la vista en bloques. Las reglas para lo que venga están en [ARQUITECTURA.md](ARQUITECTURA.md).

### 2026-12-31 (vista de orquesta, 1.24)

El usuario pidió ver y componer con todos los instrumentos a la vez, como en Sibelius. Va en dos entregas: esta es la vista; la siguiente, agregar, quitar y ordenar instrumentos, y partir una canción nueva con un conjunto.

- Las notas se ven a su altura real también en clarinete, trompeta y trompa (sin transportar).
- Queda por probar en un teléfono real y en Firefox.

### 2026-12-31 (rendimiento, 1.23.1)

Trabajo del hilo principal en ms por segundo, con `canon.gp5`, Chromium, tarjeta gráfica real y el procesador frenado 4 veces (el teléfono, simulado a 390 px y 6 veces):

| Escena | Antes | Ahora |
|---|---|---|
| Inicio | 705 | 307 |
| Inicio en teléfono | 785 | 336 |
| En pausa, con metrónomo | 268 | 13 |
| Sonando, mástil y metrónomo | 352 | 185 |
| Sonando, mástil, teclado y metrónomo | 455 | 234 |

- **Inicio:** escribir los números con un tamaño distinto en cada cuadro era lo más caro; ahora son imágenes. Los trastes no se mueven y tienen su propio lienzo.
- **Péndulo:** es una animación del navegador. En un SVG, Chrome delega `transform` en la tarjeta gráfica, pero no `rotate`.
- **Deshacer:** al anotar un cambio se compara con la canción misma y no con una segunda copia. Una nota pasó de 60 a 38 ms (sin frenar).
- **Sin cambios:** los demás clics probados se ven en menos de 110 ms con el procesador frenado, y la práctica ya iba a 60 cuadros por segundo.
- Al medir: Chromium sin ventana dibuja sin tarjeta gráfica salvo con `--use-angle=gl-egl`, y un `requestAnimationFrame` dentro de la página impide ver el ahorro de las animaciones delegadas. Falta medir en Firefox y en un teléfono real.

### 2026-12-31 (compases incompletos en rojo, 1.23)

El usuario dejó un compás de 4/4 con tres negras, salió de la edición y nada se lo advirtió. Ahora se marca en rojo en ambos modos, con lo que falta o sobra. Solo se revisa la primera voz, que es la que se edita, y no la batería.

El usuario avisó que los acentos del metrónomo a veces no respondían. `$patch` de Pinia mezcla los objetos anidados, así que volver a los habituales (`{}`) no cambiaba nada. `setPreferences` ahora asigna. Además, el MIDI se rehace 300 ms después del último cambio: en `canon.gp5` cada clic congelaba la página unos 300 ms.

### 2026-12-31 (péndulo del metrónomo, 1.22)

El usuario pidió que el icono del metrónomo se mueva cuando está activo. Sonando sigue los pulsos del compás (`pulseAt`) y en pausa oscila solo al tempo; `position` trae ahora `barStart`.

### 2026-12-31 (escribir en la partitura, 1.21)

El usuario pidió editar también en la partitura. Cómo funciona, en [ARQUITECTURA.md](ARQUITECTURA.md#edición).

- Comprobado: en los archivos del corpus que caben en la prueba (unas 15.600 notas), la línea calculada es la que dibuja alphaTab. Quedan fuera las notas sin altura, las de cabeza especial y las barras de ritmo, que alphaTab dibuja siempre al centro: ahí el cursor no cae sobre la cabeza. Los comandos nuevos se deshacen en todo el corpus y las alteraciones elegidas siguen al guardar y reabrir.
- La cuerda se elige por cercanía a la última posición. Para cambiarla hay que tener la tablatura a la vista: `Alt+↑/↓` ahí.
- Revisado en capturas a 1360, 820 y 390 px. En un teléfono de verdad no se probó acertar a la línea con el dedo; quedan los botones de subir y bajar.
- Metrónomo y Cuenta con icono, por pedido del usuario.

### 2026-12-31 (canción nueva, 1.20)

El usuario pidió un botón en el inicio para empezar una canción, con una guía para lo básico y estilos que propongan los valores. Se apoya en el editor, así que trae también agregar, insertar y borrar compases.

- Comprobado: cada estilo y las 24 tonalidades se crean bien; los comandos de compases se deshacen en todo el corpus; una canción creada, escrita y descargada conserva swing, tonalidad, tempo y compases. Guía revisada en capturas a 1360 y 390 px.
- Insertar un compás en `canon.gp5` (224 compases) toma unos 37 ms, sin contar el dibujo.
- El inicio cambió por pedido del usuario: recientes en cuadrícula en vez de una fila con barra, «Nueva» en vez de «Canción nueva» e iconos en los botones. Las canciones sin nombre se numeran.
- La guía no ofrece batería porque todavía no se puede editar. El compás, la tonalidad y el tempo no se pueden cambiar después de crear la canción: es lo siguiente de los compases.

### 2026-12-31 (modo edición, 1.19)

El usuario pidió empezar el editor. Está la fase 5 completa: cómo funciona, en [ARQUITECTURA.md](ARQUITECTURA.md#edición); lo aprendido de alphaTab, en las trampas 40 a 43.

- Comprobado con `pnpm check`, unitarias, navegador y corpus: transcribir ocho compases solo con teclado, guardarlos y reabrirlos da las mismas notas, y cada comando se deshace en todos los archivos del corpus.
- Límites: solo la primera voz, sin batería y sin agregar compases. Los fragmentos no se editan.
- Un compás que solo tiene un silencio de redonda cuenta como vacío: se escribe encima.

### 2026-12-31 (estilos de la hoja, 1.18)

El usuario pidió estilos de tablatura y partitura como los de MuseScore. En Ajustes › Hoja se eligen los símbolos (Bravura, Leland, Petaluma o MuseJazz), los números de la tablatura, el ritmo bajo ella y la distancia entre notas. Decía «plicas», pero el usuario no conocía la palabra: en la interfaz se dice «ritmo». Valen para todas las canciones y también al imprimir.

- Las tipografías están en `public/fonts/` con su licencia (OFL 1.1), sin modificar: solo se comprimieron a WOFF2. Suman 475 kB a lo que se guarda para usar sin conexión.
- Revisado en capturas de Chromium a 1360, 1100 y 360 px, y la hoja impresa con Petaluma. No se probó en Firefox ni en Safari.
- El worker de alphaTab mide los números a mano con otra letra, porque solo recibe las que había al arrancar. En las capturas quedan centrados y con su hueco en la línea.
- Con distancia «Juntas» y ritmo «Notas sueltas», los corchetes de las semicorcheas quedan pegados.

### 2026-12-31 (tres correcciones, 1.17.1)

Los tres comportamientos que quedaban abiertos de la revisión de la 1.9.2:
- `PopMenu` da el foco al panel al abrirse, así que Tab sigue por su contenido. Al cerrarse, el foco vuelve a donde estaba. Comprobado en Chromium; en Firefox no se repitió la prueba.
- `openExercise` aplica siempre la velocidad del inicio, también el 100 %.
- El store de la biblioteca recuerda lo quitado en la visita (`removed`) y la sesión no guarda ajustes de esas canciones hasta que se deshace o se abre otra vez el archivo.

### 2026-12-31 (SoundFonts propios, 1.17)

Página Sonidos en Ajustes: banco en uso, cargar otro y volver al incluido. Se puede cambiar mientras suena.

Comprobado en el audio con un banco generado por las pruebas: suena el propio, el segundo reemplaza al primero, uno dañado no cambia nada, lo que falta suena con el incluido, se repone al recargar y el WAV lo usa. También `pnpm check`, `pnpm test` (416), `pnpm test:e2e` (118), `pnpm test:corpus` (27) y capturas a 1360 y 360 px.

### 2026-12-31 (metrónomo, 1.16)

Botón ⋮ junto a Metrónomo: qué figura marca el clic y qué pulsos se acentúan. Se puede cambiar mientras suena. La cuenta previa sigue marcando solo los pulsos.

Comprobado grabando el audio: separación de los clics y las tres fuerzas en 4/4 y 6/8, en varias vueltas del bucle, al 50 % y al pasar de la cuenta a la canción. También `pnpm check`, `pnpm test` (412), `pnpm test:e2e` (115), `pnpm test:corpus` (27) y capturas a 1360, 640 y 360 px.

### 2026-12-31 (versiones y documentación)

El usuario notó que la versión seguía en 1.9.2 después de varias funciones. Se numeraron de la 1.10 a la 1.15, se agregó `CHANGELOG.md` y `AGENTS.md` pide ahora subir la versión con cada función. Se corrigieron en `ARQUITECTURA.md`, `REFERENCIA-GP5.md` y el README las partes que describían el panel de pistas, la cabecera y los atajos anteriores, y se renovó la captura.

### 2026-12-31 (acordes)

Botón «Acorde»: nombre del acorde que suena, otros nombres posibles si es ambiguo (C6 o Am7/C), bajo de las inversiones y digitación con cuerdas al aire, mudas, traste inicial y cejilla. En un teléfono de pie se activa desde el menú de Escala. Reconoce las notas simultáneas, no los arpegios.

Con `pnpm dev`, cambiar un `.ts` recarga la página entera: el usuario encontró dos veces la interfaz con una mitad vieja y otra nueva.

Comprobado: `pnpm check`, `pnpm test` (404), `pnpm test:e2e` (112) y capturas a 1360, 1000 y 360 px.

### 2026-12-30 (escalas e intervalos)

Botón «Escala» junto a Mástil y Teclado: tónica, 15 escalas o solo la tónica, y rótulos con notas o intervalos. La tónica va llena y las demás en contorno; la que suena conserva su color. Al señalar una nota se lee su intervalo. Se recuerda por canción.

Comprobado: `pnpm check`, `pnpm test` (398), `pnpm test:e2e` (107) y capturas a 1360, 1000 y 360 px, también con el mástil de arce y Do Re Mi. Las notas se nombran siempre con sostenidos, aunque la escala pida bemoles.

### 2026-12-30 (afinador)

Afinador con micrófono, desde Ajustes, el panel de afinación de la pista o con `T`. Reconoce la cuerda o se fija una, dice si subir o bajar y cuántos cents, y marca las que ya quedaron. Explica qué hacer si el micrófono está bloqueado, falta o se desconecta.

Comprobado: `pnpm check`, `pnpm test` (394), `pnpm test:e2e` (103) y capturas a 1360, 568 y 360 px. Con ondas generadas, el error es menor que 1 cent de La#0 a Mi5. **Pendiente: un micrófono y un instrumento reales**; las pruebas usan un micrófono simulado.

### 2026-12-30 (panel de pistas)

El usuario encontró el panel izquierdo recargado y con tamaños disparejos. Ahora cada pista es una línea con las mismas columnas; sonido, afinación y paneo aparecen en la pista elegida. El bloque de abajo es más bajo y alineado. También se corrigió el panel de afinación vacío con `pnpm dev` (dos copias de `session.ts` tras recargar en caliente).

Comprobado: `pnpm check`, `pnpm test` (389), `pnpm test:e2e` (98) y capturas con siete pistas a 1910, 1360 y 360 px.

### 2026-12-30 (afinaciones)

Un clic en la afinación de una pista abre las predefinidas para ese instrumento, cada cuerda por separado (hasta 12 semitonos de la del archivo) y el tono de la pista, que salió del menú de instrumentos. Se conservan los trastes y cambia lo que se oye; se recuerda por canción.

Comprobado: `pnpm check`, `pnpm test` (390), `pnpm test:e2e` (98) y capturas a 1360 y 360 px. Drop D baja solo la sexta (medido en el audio exportado), también con cejilla y sin cortar la reproducción. Sin probar aparte: modo zurdo.

### 2026-12-30 (transposición)

Tono de toda la canción en el panel de sonido y de cada pista junto a su afinación, hasta 12 semitonos. Se recuerda por canción, vale en el audio exportado y no toca la hoja ni el MIDI exportado. Junto a la afinación se ve cuánto se corrió la pista.

Comprobado: `pnpm check`, `pnpm test` (386), `pnpm test:e2e` (95) y capturas a 1360 y 360 px. Sin probar: dos pistas en el mismo canal, porque alphaTab los reparte al abrir.

### 2026-12-30 (pantalla completa, corregida)

El usuario no quiere que se oculte nada: la pantalla completa muestra ahora la interfaz entera. En iPhone, que no la permite, el botón no aparece. El teclado, como el mástil, ya no pide más ancho al agrandar la interfaz.

Comprobado: `pnpm check`, `pnpm test` y `pnpm test:e2e`.

### 2026-12-30 (tamaños)

Pedido del usuario: lupas + y − para la hoja, a la vista en la línea de tiempo, y tamaño de toda la interfaz en Ajustes › Disposición.

Comprobado: `pnpm check`, `pnpm test` (382), `pnpm test:e2e` (92), `pnpm test:corpus` y capturas al 80, 100 y 150 % en 1360 × 850.

### 2026-12-30 (pantalla completa)

Modo práctica con botón en la línea de tiempo y `Mayús+F`; se sale con `Esc`. Al cambiar el ancho de la hoja en pausa, el cursor vuelve a quedar a la vista. Los fragmentos cortos de una canción larga perdían la marca de alphaTab (la biblioteca la omite hasta 10 compases): ahora llevan el crédito al pie.

Comprobado: `pnpm check`, `pnpm test` (381), `pnpm test:e2e` (86) y capturas a 1360, 568 y 360 px. La reproducción no se corta al entrar ni al salir. Pendiente: iPhone, donde solo se aprovecha la ventana.

### 2026-12-30 (pestañas y fragmentos)

Varias tablaturas abiertas a la vez, menú de compases (clic derecho, tecla de menú o botón junto a Bucle) y fragmentos en una pestaña propia. Entre 1360 y 1439 px, Bucle y Entrenador van sin icono para que la fila siga cabiendo.

Comprobado: `pnpm check`, `pnpm test` (380), `pnpm test:e2e` (81) y `pnpm test:corpus`, que ahora también corta tres tramos de cada archivo y compara notas y tempo. Capturas a 1360, 1000, 568 y 360 px. Pendiente: Firefox y lo nuevo de "Sin comprobar".

De la revisión de la 1.9.2, `Mayús+Espacio` durante la reproducción ya no pausa (lo cubre `e2e/transport.spec.ts`). Los otros tres se corrigieron en la 1.17.1.

### 2026-12-30 (reproducción centrada)

Los botones de reproducción quedan centrados bajo la línea de tiempo en escritorio, con la velocidad al lado. En ventanas estrechas, el bucle y el entrenador pasan a otra fila.

Comprobado: `pnpm check`, `pnpm test` (367) y `pnpm test:e2e` (72). Con bucle y entrenador encendidos se midieron 84 tamaños de ventana, de 360 a 3828 px de ancho, sin solapes ni controles fuera de la pantalla.

### 2026-12-30 (controles de práctica y panel lateral)

La barra inferior permite ir a un compás pulsando el número, avanzar y retroceder por compás y detener al principio de la canción o del bucle. En escritorio se puede saltar a los extremos y restaurar la velocidad con un clic. Se corrigió `Mayús+Espacio` durante la reproducción. La cabecera tiene iconos en los cuatro controles de vista y un botón junto al título para ocultar o recuperar el panel de pistas y sonido. La preferencia se guarda en escritorio y deja independiente el panel del teléfono.

Los botones S y M del mezclador se redujeron en escritorio. Sus bordes exteriores coinciden con los extremos del paneo y el borde derecho de M se alinea con el de la afinación. Se mantuvo el tamaño táctil.

Pasaron tipos, lint, las 367 pruebas unitarias y las 71 de Chromium. En Firefox 162.0.1 pasaron las tres pruebas nuevas de reproducción y la alineación. La prueba del panel falló de forma intermitente al recargar durante la reproducción porque el botón Reproducir siguió deshabilitado tras 15 segundos. Pasó al repetirla por separado. También pasaron cuatro recargas adicionales con el panel abierto o cerrado y la canción sonando o en pausa. Falta confirmar la causa de la espera.

### 2026-12-30 (plan de práctica)

Se incorporaron los pedidos de práctica a [PLAN.md](PLAN.md#próximas-mejoras-de-práctica-en-la-1x) con criterios de aceptación. Se separaron las herramientas de práctica de los cambios permanentes en la partitura. Todas las tareas nuevas quedan pendientes. Antes de diseñar el EQ hay que comprobar cómo aislar el audio de cada pista con alphaTab.

### 2026-12-30 (revisión de la 1.9.2)

Sin cambios en la aplicación. Pasaron tipos, lint, 367 pruebas unitarias y 64 de navegador en Chromium. En Firefox 162.0.1 pasaron 9 de 10 pruebas seleccionadas con una configuración temporal de Playwright, incluidas velocidad en vivo, bucle, entrenador, biblioteca, temas, instrumentos y disposición de los paneles.

Quedaron cuatro comportamientos por revisar en el build de producción.

- En la sesión con teclado de `e2e/keyboard-session.spec.ts`, al pulsar `O` desde el entrenador se abre la biblioteca y el foco sigue en el entrenador. Para llegar a «Elegir archivo» hicieron falta 12 pulsaciones de Tab en Chromium. En Firefox sin interfaz gráfica no se llegó en 75.
- En Chromium, `Mayús+Espacio` durante la reproducción vuelve al inicio y deja la canción en pausa. La ayuda indica que reproduce desde el inicio.
- Si se abre el ejercicio al 75 %, se recarga y se vuelve a probar con el inicio al 100 %, el ejercicio conserva el 75 %.
- Al quitar de recientes la canción abierta se borran el archivo de la biblioteca y sus ajustes. Si se cambia la velocidad mientras sigue abierta, los ajustes vuelven a guardarse y reaparecen al abrir el mismo archivo.

### 2026-12-30 (versiones 1.0 a 1.9)

Fases 2 a 4 cerradas y sitio publicado en Vercel. Después, por pedidos del usuario:

El detalle de cada versión está en [CHANGELOG.md](../CHANGELOG.md).

Comprobado: tipos, lint, pruebas unitarias y de navegador, axe-core sin hallazgos en el panel lateral, la lista de instrumentos y los ajustes, y mástil con teclado a unos 60 cuadros por segundo. Pendiente: lo de "Sin comprobar".

### 2026-12-30 (bloqueo de autoskills)

Se corrigió `skills-lock.json` para `autoskills` 0.5.0: versión 1 y hashes de las 13 skills del registro, comprobados contra los archivos instalados y el índice local. `unslop-ui` sigue como skill externa. `autoskills --dry-run` y `doctor` ya leen el archivo; `check` aún propone instalar `gsap-core`, una recomendación nueva ajena al error del lock. Comprobado con `vue-tsc`, Biome y Vitest (340 pruebas); `pnpm` no arrancó por un bloqueo de escritura en su caché fuera del repositorio.

### 2026-12-29 (versión para practicar)
Repositorio público creado y fases 0 y 1 programadas. Interfaz rehecha con las skills de diseño que instaló el usuario. Comprobado con las pruebas y con un `.gp5` real de 4 pistas y 186 compases en Chromium.

### 2026-12-29 (revisión del plan)
Cambio a Vue 3 y plan reordenado: la fase 1 es ahora una versión mínima para practicar; CI y corpus pasan a la fase 2. Se completaron los contratos (`fret`, `TrackMix`, `ScoreInfo`, `LoadError`, acceso del editor y exportación). Comprobado: velocidad y bucle en vivo, build, tipos, lint y prueba unitaria con Vue. Pendiente: todo el código de la aplicación.

### 2026-12-29
Investigación y plan. No hay código de aplicación. El servidor MCP de REA no conectó; se usó su CLI y lectura directa de recursos. Safari, Firefox y dos pistas de percusión en canales separados quedaron sin comprobar.
