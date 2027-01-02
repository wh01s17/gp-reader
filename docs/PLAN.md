# Plan

## Objetivo

Una app para **practicar** con tablaturas en el navegador, de Guitar Pro y otros programas, y para **escribir** las propias. Primero una versión mínima que ya sirva para practicar (fases 0 y 1, versión 0.1). Luego el **visor y reproductor** completo (fases 2 a 4, versión 1.0). Ambos están terminados, y la 1.x sigue creciendo con lo que pide el usuario. El **editor** (fases 5 a 7) empezó como opcional; el usuario lo pidió el 2026-12-31. La fase 5 está terminada y la 6, en curso, con entregas desde la 1.19.

El usuario principal es un guitarrista que abre un archivo, elige su pista, la practica más lento, silencia su instrumento y mira en el mástil dónde van los dedos. Cambia la velocidad a cada rato, así que eso nunca puede quedar escondido.

## Requisitos pedidos

| Requisito | Fase |
|---|---|
| Abrir y ver archivos gp* | 1 |
| Velocidad a mano, con atajos y en vivo | 1 |
| Bucle y entrenador de velocidad | 1 |
| Modo oscuro | 1 |
| Separación por pistas, solo y mute | 1 |
| Ocultar la partitura | 1 (oculta por defecto), 2 (conmutable) |
| Volumen, paneo y mezclador | 2 |
| Mástil de guitarra ocultable | 3 |
| Teclado ocultable | 3 |
| Temas, tipos de mástil y de teclado, disposiciones | Después de la 1.0 |
| Cambiar el instrumento de cada pista | Después de la 1.0 |
| Abrir otros formatos: MusicXML, TablEdit y Capella | Después de la 1.0 |
| Varias tablaturas abiertas, menú de selección y fragmentos en pestañas nuevas | [Práctica 1.x](#pestañas-y-fragmentos) |
| Modo práctica a pantalla completa | [Práctica 1.x](#práctica-a-pantalla-completa) |
| Afinador con micrófono, afinaciones alternativas y transposición | [Práctica 1.x](#afinación-y-transposición) |
| Escalas en el mástil, intervalos, identificación y diagramas de acordes | [Práctica 1.x](#escalas-intervalos-y-acordes) |
| Metrónomo con subdivisiones y acentos, y SoundFonts propios | [Práctica 1.x](#metrónomo-y-sonido) |
| Editar, escribir en la partitura y componer para varios instrumentos | 5 a 7 |

## Restricciones

**Producto**
- Página web estática, sin servidor, cuentas ni subida de archivos. Los archivos del usuario no salen de su equipo.
- Navegadores: las dos últimas versiones de Chrome/Edge, Firefox y Safari. Escritorio primero (1280 px o más). En tableta se puede ver y reproducir. En teléfono, desde la 1.9, todo lo de practicar cabe en una pantalla sin desplazar la página.
- Fuera de alcance: colaboración en tiempo real, buscador de tablaturas en línea, sonidos RSE y guardar en `.gp3/.gp4/.gp5/.gpx`.

**Técnicas**
- Se guarda siempre en `.gp` (formato de Guitar Pro 7/8). Es el único formato Guitar Pro que alphaTab exporta. Guitar Pro 5 no puede abrirlo, y la interfaz debe decirlo.
- El banco predeterminado es el SoundFont General MIDI de alphaTab (4,3 MB). Se pueden cargar bancos locales `.sf2` y `.sf3`.
- El audio exige un gesto del usuario antes de empezar.

**Legales**
- alphaTab 1.10.0 es MPL-2.0: si se modifican *sus* archivos, hay que publicar esos cambios. El código propio tiene licencia MIT.
- GSAP 3.15.1 se usa con su licencia estándar, gratuita también para uso comercial. No es de código abierto: prohíbe usarla en herramientas que compitan con el editor visual de animaciones de Webflow.
- La marca de alphaTab debe quedar visible. Sus autores anunciaron que una versión futura cambiará a una licencia con cláusula de atribución, así que cada actualización requiere revisar la licencia.
- No se copia nada de Guitar Pro (ver `AGENTS.md`). El producto no debe llamarse "Guitar Pro" ni imitar su marca.

**Presupuestos de rendimiento** (tema de referencia: `canon.gp5`, 9 pistas, 224 compases)

| Acción | Máximo | Medido en el spike |
|---|---|---|
| Abrir archivo hasta ver la primera pista | 2,5 s | 1,4 s, incluida la carga del SoundFont en local |
| Cambiar de pista u ocultar partitura | 400 ms | 150 a 250 ms |
| Ver todas las pistas | 1 s | 470 ms |
| Editar una nota hasta verla en pantalla | 250 ms | `finish` 17 a 25 ms + render de una pista, unos 160 ms |

---

## Fase 0: base mínima

Solo lo necesario para empezar la fase 1.

- [x] `git init` y `.gitignore` con `Guitar pro 5.2/`, `node_modules/`, `dist/`, `test-corpus/` y `*.gp`, `*.gp3`, `*.gp4`, `*.gp5`, `*.gpx` (desde la 1.8, también los de MusicXML, TablEdit y Capella). **Hacerlo antes de cualquier `git add`.**
- [x] Vite + Vue 3 + TypeScript estricto con pnpm, versiones exactas de [ARQUITECTURA.md](ARQUITECTURA.md#stack).
- [x] Plugin `@coderline/alphatab-vite` y `core.fontDirectory` fijado (ver [ALPHATAB.md](ALPHATAB.md#trampas)).
- [x] Biome con la regla que prohíbe importar alphaTab fuera de `src/engine/` y `src/editing/`.
- [x] Vitest y Playwright. Los e2e corren contra `vite preview`, no contra `vite dev`.
- [x] Un fixture propio en alphaTex, con dos pistas y al menos 8 compases.

**Aceptación:** el build de producción muestra el fixture con la fuente musical cargada, y un e2e lo comprueba.

## Fase 1: práctica mínima (versión 0.1)

Lo primero que se usa de verdad. Si una tarea no ayuda a practicar una canción hoy, va en la fase 2.

- [x] `ScoreEngine` (contrato en ARQUITECTURA) que envuelve `AlphaTabApi`. `destroy()` libera audio y listeners al desmontar el componente y en cada recarga de HMR.
- [x] Abrir con botón y arrastrando. Si el archivo falla, un mensaje claro, y el documento anterior sigue abierto.
- [x] Solo tablatura y tema oscuro por defecto, incluida la hoja. En pistas sin cuerdas se muestra partitura.
- [x] Elegir pista. Solo y mute por pista.
- [x] Reproducir/pausa, volver al inicio, clic en un tiempo para mover el cursor y desplazamiento automático.
- [x] **Velocidad junto al play:** `−`, porcentaje y `+`, en pasos de 5 %, de 25 % a 200 %. Clic en el porcentaje para escribirlo. Muestra también los BPM resultantes. Se aplica mientras suena.
- [x] **Bucle:** arrastrar sobre la partitura para elegir un tramo y activar o quitar con una tecla.
- [x] **Bucle por notas (1.46):** repetir desde una nota hasta otra incluida, incluso dentro del mismo compás y al arrastrar hacia atrás. Recuperar el tramo al reabrir la canción.
- [x] **Entrenador:** velocidad inicial, final, incremento y cada cuántas vueltas sube. Se configura junto a la velocidad, no en un diálogo aparte.
- [x] Recordar por canción la velocidad, el bucle, la pista y la posición. La canción se identifica por el hash de su contenido.
- [x] Atajos de práctica (tabla en REFERENCIA-GP5): `Espacio`, `-`, `+`, `0`, `L`, `Mayús+L`.

**Aceptación:**
- Desde que la canción está abierta, bajar a 70 % toma como máximo 6 pulsaciones o un clic y escribir el número, sin abrir ninguna ventana.
- E2e: cambiar de 100 % a 50 % durante la reproducción reduce los ticks por segundo a la mitad, sin pasar por pausa.
- E2e: el bucle vuelve al inicio, y el entrenador sube la velocidad tras las vueltas indicadas y se detiene en la final.
- E2e: recargar y reabrir el mismo archivo recupera velocidad, bucle y pista.
- Una sesión de práctica real con una canción propia, sin necesitar TuxGuitar. **Pendiente: la hace el usuario.**

## Fase 2: visor y reproducción completos

- [x] `tools/fetch-corpus.mjs`: descarga los archivos de prueba de alphaTab a `test-corpus/` (ignorado por git). `pnpm test:corpus` los abre todos en la aplicación.
- [x] CI en GitHub Actions: check, test, build, e2e.
- [x] Disposición: barra superior, partitura al centro, lista de pistas a la izquierda, y mástil y teclado alrededor de la hoja.
- [x] Vista de una pista, varias o todas. Lista con nombre y afinación.
- [x] Instrumento de cada pista a la vista en la lista. El color se descarta: en 46 de 69 archivos con varias pistas es el mismo para todas.
- [x] Conmutar partitura y tablatura por separado. Al menos una queda siempre visible. En pistas sin cuerdas no se ofrece tablatura.
- [x] Zoom.
- [x] Disposición horizontal, en una sola línea.
- [x] Información de la canción, sin panel aparte: título, artista y álbum en la cabecera, tempo junto a la velocidad, afinación y cejilla en cada pista.
- [x] Nota y compás anterior y siguiente con las flechas.
- [x] Barra de posición, con el tramo del bucle.
- [x] El desplazamiento automático cede si el usuario se desplaza a mano, con un botón para volver a seguir.
- [x] Metrónomo y cuenta previa, con volumen propio (compartido entre ambos).
- [x] Volumen por pista y volumen general.
- [x] Paneo por pista.
- [x] **Pistas que comparten canal MIDI.** En 252 archivos solo ocurre con dos o más baterías; cada una recibe el canal de percusión de otro puerto (9, 25, 41…). Se cambia en el `Score` cargado: al exportar (fase 5) hay que devolver los originales.
- [x] Sonido de la nota al pulsarla en pausa.

**Aceptación:** los archivos de prueba GP3 a GP8 abren sin error. Cambiar de pista y ocultar la partitura respetan el presupuesto. Un archivo corrupto no deja la aplicación inutilizable. Solo y mute verificados por audio exportado (`exportAudio`), no solo por el estado del botón.

## Fase 3: mástil y teclado

- [x] `src/domain/fretboard.ts` y `keyboard.ts`: funciones puras de nota a posición, con pruebas de afinación, cejilla, bajo de 4 y 5 cuerdas, guitarra de 7, armónicos y zurdos.
- [x] Mástil en SVG adaptado a la pista activa: cuerdas, afinación, cejilla y marcas de trastes. 24 trastes por defecto y más si la pista los usa.
- [x] Teclado en SVG de 88 teclas, con opción de ajustarlo al rango de la pista.
- [x] Ambos siguen la reproducción y, en pausa, el tiempo seleccionado. Siempre reflejan la **pista activa**, suene o no.
- [x] Mostrar y ocultar cada uno, y recordar la elección. Redimensionables.
- [x] Modos: tiempo actual, tiempo + compás, tiempo + siguiente. Los tres tomados de GP5.
- [x] Nombres de nota: ninguno, solo el tiempo actual o todos. Notación americana (C D E) y latina (Do Re Mi).
- [x] Orientación para zurdos. Nota bajo el puntero.
- [x] Percusión: el mástil y el teclado muestran un estado "no aplica". Pistas sin cuerdas: solo teclado.

**Aceptación:** con un fixture conocido, las posiciones coinciden nota a nota con la tablatura. Ocultar ambos devuelve el espacio a la partitura. Reproducir `canon.gp5` con los dos visibles no baja de 50 fps.

## Fase 4: pulido y versión 1.0

- [x] Marcadores y secciones: sobre la barra de posición, solo si la canción los trae. Un clic salta y deja la sección elegida como tramo; con el bucle activo, pasa a repetirla.
- [x] Mapa global: rejilla de pistas por compases con densidad de notas y navegación por clic, alineada con la barra de posición. Apagado por defecto.
- [x] El resto de los atajos (tabla en REFERENCIA-GP5) y panel de ayuda (`?`).
- [x] Biblioteca local en IndexedDB: guardar los archivos, recientes y borrado con deshacer. Los ajustes por canción siguen en `localStorage`: se escriben al instante aunque se cierre la pestaña.
- [x] PWA con funcionamiento sin conexión.
- [x] Accesibilidad: todo operable con teclado, etiquetas ARIA, contraste AA. axe-core sin hallazgos en inicio, canción, menús y ayuda.
- [x] Exportar a PDF por impresión del navegador, y a MIDI y WAV. El audio usa la mezcla actual y el bucle, a velocidad original: `exportAudio` no acepta otra.

**Aceptación:** una sesión de práctica completa sin tocar el ratón. Abre y reproduce sin red tras la primera visita. **Publicar 1.0.**

## Después de la 1.0: pedidos del usuario

- [x] 1.1: inicio con un riff animado, logo, acerca de y licencia MIT.
- [x] 1.2: mástil sobre la hoja y teclado debajo.
- [x] 1.3: ajustes en un solo menú, doce temas (dos claros), trece mástiles, y cuerdas que vibran como ajuste aparte del color.
- [x] 1.4: doce teclados, y teclas que se hunden como ajuste aparte.
- [x] 1.5: seis disposiciones, con mástil y teclado en la misma fila si caben.
- [x] 1.6: cambiar el instrumento de cada pista, sin modificar la canción. Panel lateral ordenado y riff del inicio en las seis cuerdas.
- [x] 1.7: volumen de la canción aparte del metrónomo, e interfaz de escritorio al 90 %.
- [x] 1.8: abrir MusicXML, TablEdit y Capella, y nombre visible GP Reader.
- [x] 1.9: inicio y práctica rehechos para teléfono, de pie y acostado.
- [x] 1.9.1: favicon legible en la pestaña y datos para buscadores y vista previa al compartir.
- [x] 1.9.2: inicio, logo e iconos en un solo color; el inicio muestra el mástil elegido.
- [x] 1.10: barra inferior con avance y retroceso por compás, salto por número, inicio, último compás, pausa, detener y vuelta al 100 %. El tiempo transcurrido y la duración flanquean la barra de posición. En escritorio, los botones de reproducción van centrados con la velocidad a su izquierda.
- [x] 1.10: iconos para tablatura, partitura, mástil y teclado. En teléfono pequeño se apilan sobre el texto.
- [x] 1.10: panel de pistas y sonido ocultable desde la cabecera en escritorio, con la elección guardada. Botones S y M más pequeños y alineados con el paneo.

## Próximas mejoras de práctica en la 1.x

Lo marcado está en la aplicación (1.11 a 1.18) y lo que falta va sin orden fijo. El editor va en las fases 5 a 7. Todas las funciones deben conservar el archivo original y mantener la velocidad junto a reproducir.

### Pestañas y fragmentos

- [x] **Varias tablaturas abiertas.** Abrir archivos y canciones de la biblioteca en pestañas dentro de GP Reader. Poder cambiar de pestaña y cerrarla con ratón, teclado o pantalla táctil. Al cambiar, pausar la anterior y conservar por pestaña la posición, la velocidad, el bucle, el entrenador, las pistas visibles, la pista activa y la mezcla. Solo suena la activa.
- [x] **Menú contextual de compases.** Marcar uno o varios compases completos y hacer clic derecho sobre la selección sin perderla. Ofrecer «Abrir selección en otra pestaña», «Repetir selección» y «Quitar selección». Permitir abrir el mismo menú con teclado y desde un botón en pantallas táctiles. Mantener el gesto actual de arrastrar para repetir.
- [x] **Nueva tablatura con la selección.** Crear una pestaña independiente con solo los compases marcados, incluidos ambos extremos. Se propone conservar todas las pistas y la mezcla de partida. Mantener el tempo, el compás, la tonalidad, la afinación y la cejilla vigentes al comenzar, y respetar sus cambios internos. Identificar el fragmento por canción y rango de origen.

**Aceptación**

- Abrir dos canciones, configurar velocidades y bucles distintos, alternar entre ellas y recuperar cada estado. Una apertura fallida deja disponibles las pestañas anteriores.
- Marcar del compás 9 al 12 y abrir la selección. La pestaña nueva contiene cuatro compases. La hoja, el mapa, la navegación y el audio se limitan a ellos incluso con el bucle apagado. Cambiar su velocidad, comprobar que el original conserva sus ajustes, cerrarlo y seguir practicando el fragmento.
- Probar un compás aislado, una selección en sentido inverso, un cambio de tempo y cortes en ligaduras y repeticiones. Ningún salto debe salir del fragmento.

**Cómo quedó.** El fragmento no usa `display.startBar`: se recorta el `Score` recién leído (`src/engine/excerpt.ts`), y así ninguna parte de la aplicación puede salirse. Los compases del fragmento se numeran desde 1; la pestaña y la cabecera dicen de qué compases de la canción salen. Los ajustes de un fragmento duran mientras su pestaña está abierta. Las pestañas no se recuerdan al recargar. Detalles en [ARQUITECTURA.md](ARQUITECTURA.md#flujos).

### Práctica a pantalla completa

- [x] **Pantalla completa con toda la interfaz.** Entrar y salir desde un botón y un atajo, o salir con `Esc`. No oculta nada (pedido del usuario; la primera versión escondía la cabecera, las pestañas y el mezclador).

**Aceptación.** Entrar mientras suena un bucle, ajustar la velocidad y salir sin interrumpir el audio. Recuperar la pestaña, la disposición y los paneles anteriores. Probar en escritorio y en teléfono en ambas orientaciones, con la marca de alphaTab visible.

### Tamaño de la hoja y de la interfaz

- [x] **Lupas en la línea de tiempo** para acercar y alejar la hoja, también a pantalla completa. De pie en un teléfono quedan en Ajustes › Hoja.
- [x] **Tamaño de toda la interfaz** en Ajustes › Disposición, de 80 a 150 %.

### Estilos de la hoja (pedido del usuario, 2026-12-31)

- [x] **Estilos de tablatura y partitura** en Ajustes › Hoja, como los de MuseScore: tipografía de los símbolos, números, ritmo bajo la tablatura y distancia entre notas.

**Aceptación.** Cambiar cada opción mientras suena sin que se corte, encontrarla igual al recargar e imprimir con ella. Si la tipografía no se puede bajar, la hoja queda como estaba y se avisa.

### Afinación y transposición

- [x] **Afinador con micrófono.** Pedir permiso al activarlo. Mostrar la nota detectada, la cuerda objetivo y la desviación en cents, indicando si hay que subir o bajar. Procesar el audio localmente, sin grabarlo, y liberar el micrófono al cerrar el afinador. Si se deniega el permiso, explicar cómo recuperarlo y permitir seguir practicando.
- [x] **Afinaciones alternativas.** Elegir una afinación predefinida o ajustar cada cuerda de la pista activa. Usar la misma afinación en el afinador, el mástil y los diagramas. Para la reproducción se propone conservar los trastes y cambiar las alturas de las cuerdas afectadas. Poder restaurar la afinación del archivo.
- [x] **Transposición.** Subir o bajar por semitonos la canción o una pista melódica. Indicar el desplazamiento y permitir volver a cero. Mantener la percusión sin cambios. Distinguir la digitación escrita de las alturas que se oyen al mostrar notas, intervalos y acordes.

**Aceptación**

- Probar el afinador con una señal de 440 Hz y otras por encima y por debajo. Verificar también silencio, permiso denegado y apagado del micrófono.
- Pasar de afinación estándar a Drop D en una guitarra de seis cuerdas. La sexta al aire baja de Mi a Re y las demás conservan su altura. Verificar cejilla y orientación para zurdos.
- Transponer dos semitonos, comprobar el audio y los nombres de las notas, y volver a cero. Probar con batería. (Hecho en `e2e/transpose.spec.ts`. Dos pistas en el mismo canal MIDI no se pudo probar: alphaTab 1.10 reparte los canales al abrir y ninguno de los 247 archivos de Guitar Pro del corpus queda así.)

### Escalas, intervalos y acordes

- [x] **Escalas en el mástil.** Elegir tónica y escala, destacar la tónica y mostrar las posiciones de las notas en todas las cuerdas. La nota que suena debe seguir distinguiéndose.
- [x] **Visualizador de intervalos.** Elegir una nota de referencia y alternar entre nombres de notas e intervalos en el mástil. Distinguir, por ejemplo, tercera menor y tercera mayor.
- [x] **Identificador de acordes.** Analizar las notas simultáneas de la pista activa en el tiempo seleccionado o en reproducción. Mostrar el nombre y el bajo en las inversiones. Ante una combinación ambigua, mostrar alternativas o indicar que faltan notas.
- [x] **Diagramas de acordes.** Mostrar la digitación del acorde con cuerdas al aire, silenciadas y pisadas, traste de inicio y cejilla cuando corresponda. Adaptar el dibujo a la afinación y a la orientación del mástil.

**Aceptación.** En Do mayor, destacar Do, mostrar Mi como tercera mayor y Sol como quinta justa. Identificar Do mayor y su primera inversión a partir de las notas de un ejercicio propio. Comparar el diagrama con los trastes de la tablatura. Repetir con otra afinación, con la pista silenciada y en modo zurdo.

### Metrónomo y sonido

- [x] **Metrónomo con subdivisiones y acentos.** Elegir la subdivisión del pulso y marcar qué pulsos se acentúan. Se proponen corcheas, tresillos y semicorcheas. Seguir los cambios de compás, tempo y velocidad, la cuenta previa y los reinicios del bucle. Conservar el control de volumen del clic.
- [x] **SoundFonts propios.** Cargar un banco local, mostrar el banco activo y poder volver al incluido. Probar archivos `.sf2` y `.sf3` con alphaTab antes de anunciar compatibilidad. Si falla la carga, recuperar el banco anterior y mostrar un error útil.

**Aceptación**

- Medir los clics y sus acentos en 4/4 y 6/8, al cambiar de velocidad y durante varias vueltas de un bucle. Comprobar que el volumen de la canción sigue siendo independiente.
- Probar un banco válido, uno dañado y la vuelta al predeterminado. Comprobar el sonido en reproducción y verificar qué banco usa la exportación WAV.

**Cómo quedó el metrónomo.** La cuenta previa dura lo mismo y sigue marcando solo los pulsos, con el primero acentuado: alphaTab genera sus clics aparte y no admite otros. Los acentos valen para todas las canciones con ese compás. Medido en `e2e/metronome.spec.ts`.

**Cómo quedaron los SoundFonts.** El banco propio va encima del incluido, que pone lo que falte, y se guarda en IndexedDB. Un archivo dañado no cambia nada. Si el banco trae batería sin la nota 33, el metrónomo no suena y Ajustes lo avisa. Medido en `e2e/sound-bank.spec.ts`.

**Descartado por el usuario: EQ por pista.** alphaTab entrega las pistas ya mezcladas. Se probó en una copia que se puede filtrar cada nota antes de la mezcla sin tocar las demás pistas, pero exige un parche de la biblioteca (MPL-2.0: habría que publicarlo y revisarlo en cada actualización). No hacerlo sin que lo pida.

## Fase 5: base del editor

Pedida por el usuario el 2026-12-31 y publicada en la 1.19.

- [x] `CommandBus` con ejecutar, deshacer, rehacer y agrupar. Cada comando anota la diferencia exacta de los campos que cambiaron, también en las notas vecinas.
- [x] Prueba genérica: para todo comando, `ejecutar + deshacer` deja el JSON del modelo idéntico.
- [x] Modo lectura/edición. Cursor de edición por cuerda y tiempo, movible con teclado.
- [x] Introducir trastes con números (dos dígitos si se teclean rápido), borrar, silencio, duración, puntillo, tresillo y ligadura.
- [x] Añadir y quitar notas desde el mástil y el teclado.
- [x] Compás incompleto o excedido señalado visualmente.
- [x] Guardar como `.gp`, con aviso de las pérdidas conocidas, y autoguardado en IndexedDB.

**Aceptación:** transcribir 8 compases solo con teclado, guardar, reabrir y obtener las mismas notas. El archivo exportado abre en MuseScore con el mismo número de notas (procedimiento en [ALPHATAB.md](ALPHATAB.md#comprobar-con-musescore)).

Comprobado todo menos MuseScore, que ya no está instalado en este equipo. En su lugar, los 245 archivos de Guitar Pro del corpus se guardan y se releen con las mismas notas, textos, letras, acordes y mezcla.

## Fase 6: editor completo

- [x] Efectos: slide, hammer/pull, vibrato, palm mute, let ring, nota muerta y fantasma, staccato, armónicos, tapping, slap/pop, rasgueos, acentos y dinámica (1.27).
- [x] Efectos: bend (editor de curva), apoyatura y trino (1.28).
- [x] Compases: agregar, insertar y borrar en todas las pistas (1.20).
- [x] Compases: cambiar compás, tonalidad, repeticiones, finales alternativos, tempo y triplet feel (1.29).
- [x] Vista de orquesta: todos los instrumentos a la vez, con nombres y llaves por familia, para leer, escribir e imprimir (1.24).
- [x] Pistas: crear, borrar y reordenar, y canción nueva con un conjunto (1.26).
- [x] Pistas: agregar una batería y escribir en ella (1.31).
- [x] Pistas: editar la afinación del archivo (conservar trastes o conservar notas), cejilla, instrumento y nombre (1.32).
- [x] Marcar compases, copiarlos, cortarlos y pegarlos, también entre pistas y canciones (1.30).
- [x] Voces 1 a 4 (1.33).
- [x] Selección de tiempos sueltos dentro de un compás (1.34).
- [x] Escribir en la partitura: por línea o por letra, alteraciones, acordes y ligaduras, también en piano (1.21).
- [x] Canción nueva desde cero, con una guía y estilos de música que proponen los valores (1.20).
- [x] Transponer las notas del documento con deshacer (1.34).
- [x] Texto, letra y secciones (1.35).

**Aceptación:** cada comando pasa la prueba genérica de deshacer y conserva su efecto tras guardar y reabrir.

## Fase 7: herramientas avanzadas

Orden según interés del usuario:

- [x] Construir acordes e insertarlos en la partitura (1.36), también en drop 2, drop 3 y drop 2/4 (1.42).
- [x] Escalas sobre el teclado (1.15) y buscador de escala de un pasaje (1.37).
- [x] Digitación automática (1.38).
- [x] Sincronizar con una grabación de audio, marcando los compases mientras suena (1.39). En los fragmentos no suena.
- [x] Escribir con un teclado MIDI (Web MIDI), paso a paso (1.40).
- [x] Importar archivos MIDI, con lector propio y digitación automática (1.41). MusicXML, TablEdit y Capella ya abren desde la 1.8.

---

## Riesgos

| Riesgo | Respuesta |
|---|---|
| alphaTab no es un editor: su modelo se puede mutar, pero no ofrece cursor, comandos ni validación | Fase 5 dedicada a esa base. El spike ya mostró que mutar, `finish`, renderizar y exportar funciona |
| Pérdida al guardar en `.gp` | Prueba de ida y vuelta sobre el corpus. Se conserva siempre el original. Bends de más de cuatro puntos: aviso al guardar |
| Editar temas largos se siente lento | Re-render solo de la pista visible, MIDI regenerado con retardo, y `RenderHints` si hace falta |
| Vue envuelve el `Score` en proxies y todo se vuelve lento | El motor nunca expone el `Score`. Las vistas que entrega son objetos planos |
| `vue-tsc` no funciona con TypeScript 7 | TypeScript 6.0.3 hasta que `vue-tsc` lo soporte |
| Cambio de licencia o ruptura de API de alphaTab | Versión exacta y un único punto de contacto (`src/engine/`) |
| Tipografía rota en producción aunque en desarrollo funcione | Ya ocurrió en el spike. E2E siempre contra el build |
| Safari: diferencias de audio | Sigue sin comprobar en ninguna versión |
