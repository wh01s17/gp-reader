<div align="center">

<img src="public/icon.svg" width="72" alt="">

# GP Reader

Practica tablaturas y partituras a tu velocidad, y escribe las tuyas, en el navegador.

<p>
  <a href="https://gp-reader-six.vercel.app"><img src="https://img.shields.io/website?url=https%3A%2F%2Fgp-reader-six.vercel.app&label=sitio&up_message=en%20l%C3%ADnea&down_message=ca%C3%ADdo&up_color=9ece6a&style=flat-square&labelColor=1a1b26" alt="Sitio"></a>
  <a href="https://github.com/wh01s17/gp-reader/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/wh01s17/gp-reader/ci.yml?branch=main&label=pruebas&style=flat-square&labelColor=1a1b26" alt="Pruebas"></a>
  <a href="https://github.com/wh01s17/gp-reader/blob/main/package.json"><img src="https://img.shields.io/github/package-json/v/wh01s17/gp-reader?label=versi%C3%B3n&color=7aa2f7&style=flat-square&labelColor=1a1b26" alt="Versión"></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/wh01s17/gp-reader?label=licencia&color=bb9af7&style=flat-square&labelColor=1a1b26" alt="Licencia MIT"></a>
  <a href="https://vuejs.org"><img src="https://img.shields.io/badge/Vue-3.5-4fc08d?logo=vuedotjs&style=flat-square&labelColor=1a1b26" alt="Vue 3.5"></a>
  <a href="https://alphatab.net"><img src="https://img.shields.io/badge/alphaTab-1.10-ff9e64?style=flat-square&labelColor=1a1b26" alt="alphaTab 1.10"></a>
</p>

**[Abrir GP Reader](https://gp-reader-six.vercel.app)**

![Inicio de GP Reader, con un riff que viaja en perspectiva hacia el mástil](docs/inicio.png)

</div>

## Índice

- [Formatos](#formatos)
- [Practicar](#practicar)
- [Ver](#ver)
- [Afinar y escuchar](#afinar-y-escuchar)
- [Editar y componer](#editar-y-componer)
- [Guardar y exportar](#guardar-y-exportar)
- [En el teléfono](#en-el-teléfono)
- [Atajos](#atajos)
- [Desarrollo](#desarrollo)
- [Licencia](#licencia)

## Formatos

| Programa | Archivos |
|---|---|
| Guitar Pro 3 a 8 | `.gp3` `.gp4` `.gp5` `.gpx` `.gp` |
| MusicXML (MuseScore, Finale, Sibelius y otros) | `.musicxml` `.mxl` `.xml` |
| MIDI | `.mid` `.midi` `.kar` |
| TablEdit 3 o posterior | `.tef` |
| Capella | `.capx` |

Un archivo sin tablatura se ve como partitura y en el teclado, pero no en el mástil. Un MIDI no trae figuras ni trastes: el ritmo se ajusta a la más cercana, las guitarras y los bajos reciben la digitación más cómoda, y cada pentagrama lleva una sola voz.

## Practicar

![GP Reader con un ejercicio: la escala de Mi menor en el mástil y el acorde E5 con su digitación](docs/captura.png)

- Velocidad de 25 % a 200 %, o escrita en BPM, que cambia mientras suena.
- Para repetir un pasaje, arrastra desde la primera nota hasta la última, incluida. Puedes hacerlo dentro de un compás o cruzar varios. Los campos del bucle permiten elegir compases completos. El entrenador sube la velocidad en cada vuelta.
- Metrónomo con subdivisiones y acentos a elección, y cuenta previa.
- Tu grabación de la canción (MP3, OGG, WAV y otros) sonando con la hoja: marcas dónde empieza cada compás y el bucle y la velocidad la siguen. La grabación no sale del navegador.
- Avance y retroceso por compases. Para saltar a uno, pulsa el número de compás y escribe el destino.
- Mapa de la canción para ver qué toca cada pista y saltar a cualquier parte.
- Varias tablaturas en pestañas. Cada una conserva su velocidad, bucle, pistas y posición.
- Compases en su propia pestaña: arrastra para elegirlos, haz clic derecho y abre la selección. En el teléfono, usa el botón ⋮ junto a Bucle.

## Ver

![Nueve instrumentos en la vista de orquesta, con sus nombres y agrupados por familia](docs/orquesta.png)

- Tablatura, partitura o ambas, de una o varias pistas.
- Vista de orquesta: todos los instrumentos a la vez, con su nombre y agrupados por familia, para leer, escribir o imprimir.
- Mástil y teclado con las notas que suenan, también para zurdos.
- Escalas en el mástil y el teclado, con nombres de notas o intervalos. Si no sabes cuál es, la busca en lo que se toca.
- Nombre y digitación del acorde que suena.
- Doce temas, trece mástiles, doce teclados y seis disposiciones.
- Cuatro tipografías musicales, dos de ellas manuscritas, y a elección los números, el ritmo bajo la tablatura y la separación de las notas.
- Los signos de repetir compases, o en su lugar las notas que repiten.
- Lupas para la hoja, tamaño de toda la interfaz y pantalla completa.
- Barra de arriba simple, o clásica con todos los menús de un programa de escritorio, en Ajustes › Disposición.

## Afinar y escuchar

- Afinador con micrófono, con la afinación de la pista. El sonido no sale del navegador.
- Afinación de cada pista, predefinida o cuerda por cuerda.
- Tono de la canción o de una pista, por semitonos.
- Solo, silencio, volumen y paneo por pista.
- Sonidos incluidos o tu propio SoundFont (`.sf2` o `.sf3`), en Ajustes › Sonidos.
- 128 instrumentos para cambiar el de cada pista sin tocar el archivo.
- Volúmenes separados para la canción, la grabación y el metrónomo.

## Editar y componer

![Un riff en tablatura y partitura, con ligados, slides, un bend, vibrato, palm mute, un armónico y rasgueos](docs/edicion.png)

- Canción nueva con una guía: estilo de música, compás, tempo, swing, tonalidad, instrumentos y afinación.
- Escribe trastes con los números o con un clic en el mástil o el teclado, y cambia figuras, silencios y ligaduras.
- Agrega, ordena y quita instrumentos, o parte con un cuarteto, un coro o una orquesta.
- Con un teclado MIDI conectado, escribe lo que tocas, también en tablatura. Se activa en Ajustes › Teclado.
- Batería: escribe los golpes con los números, con un clic en su línea o en las almohadillas, que también se encienden al practicar.
- Pasa un pasaje a las cuerdas donde sea más cómodo tocarlo, o cerca del traste que quieras.
- Elige un acorde, mira las formas de tocarlo en tu instrumento, también en drop 2, drop 3 y drop 2/4, y escríbelo con su nombre y su dibujo.
- Nombra las secciones, escribe textos sobre las notas y pon la letra, con varias estrofas.
- Elige varios tiempos para cambiarlos, copiarlos o transponerlos juntos. También se transpone un instrumento o toda la canción.
- Escribe hasta cuatro voces en el mismo pentagrama, cada una con su ritmo.
- Cambia la afinación, la cejilla, el instrumento y el nombre de cada pista, y decide si se mantienen los trastes o el sonido.
- Escribe también en la partitura: con un clic en la línea o con las letras `A` a `G`, y con sostenidos y bemoles.
- Efectos: ligados, slides, vibrato, palm mute, dejar sonar, apoyaturas, trinos, armónicos, acentos, rasgueos y más, y la dinámica de cada pasaje.
- Bends con su curva: elige cuánto suben o arrastra los puntos.
- Compás, tonalidad, tempo y swing, que pueden cambiar a mitad de la canción, y repeticiones con finales distintos.
- Copiar, cortar y pegar compases con todo lo que llevan: en otra parte, en otro instrumento o en otra canción.
- Agrega, inserta y borra compases.
- Deshacer y rehacer, y los compases que quedan cortos o largos se marcan en rojo, con lo que les falta o les sobra.
- Los cambios se guardan en el navegador sin tocar tu archivo. Puedes descargarlos como `.gp`.

## Guardar y exportar

- Cada canción recuerda su velocidad, bucle, pistas, mezcla, afinación, tono y escala.
- Impresión o PDF, y exportación a MIDI y a audio con tu mezcla, por ejemplo sin tu guitarra.
- Se instala como aplicación y funciona sin conexión después de la primera visita.

Todo queda en tu navegador: no hay cuentas ni servidor. Si borras los datos del sitio se pierden las canciones recientes y lo que hayas escrito, así que descarga lo que quieras conservar.

## En el teléfono

<img src="docs/telefono.png" width="260" alt="La misma canción en un teléfono de pie, con la velocidad y el bucle abajo">

De pie o acostado, con la velocidad y el bucle siempre en pantalla. Las pistas y el sonido se abren encima de la hoja, y para escribir se toca el mástil.

## Atajos

| Tecla | Acción |
|---|---|
| `Espacio` | Reproducir o pausar |
| `-` / `+` | Bajar o subir la velocidad 5 % |
| `0` | Velocidad original |
| `←` / `→` | Retroceder o avanzar: una nota en pausa, un compás sonando |
| `L` | Activar o desactivar el bucle. Arrastra de una nota a otra para elegir el tramo |
| `S` / `M` | Solo o silencio de la pista activa |
| `F` / `K` | Mostrar u ocultar el mástil o el teclado |
| `,` / `.` | Pestaña anterior o siguiente |
| `Mayús` + `F` | Pantalla completa |
| `T` | Afinador |
| `E` | Escala |
| `A` | Acorde que suena |
| `Mayús` + `E` | Editar |
| `Ctrl` + `S` | Descargar como `.gp` |
| `?` | Ver todos los atajos |

<details>
<summary>Los demás atajos</summary>

| Tecla | Acción |
|---|---|
| `Mayús+Espacio` | Reproducir desde el inicio |
| `Ctrl+←` / `Ctrl+→` | Compás anterior o siguiente |
| `Alt+Mayús+←` / `Alt+Mayús+→` | Sección anterior o siguiente |
| `Inicio` / `Fin` | Primer o último compás |
| `Ctrl+↑` / `Ctrl+↓` | Pista anterior o siguiente |
| `Mayús+L` | Entrenador |
| `N` | Metrónomo |
| `C` | Cuenta previa |
| `P` | Mostrar u ocultar la partitura |
| `Mayús+O` | Ver todos los instrumentos a la vez |
| `G` | Mostrar u ocultar el mapa |
| `O` | Abrir un archivo o una canción reciente |
| `Mayús+W` | Cerrar la pestaña |
| `Ctrl+P` | Imprimir |
| `Ctrl+Insert` | Insertar un compás, al editar |
| `A` a `G`, `Enter` | Escribir una nota, al editar en la partitura |
| `H`, `S`, `B`, `V`, `G` | Al editar: ligado, slide, bend, vibrato y apoyatura |
| `I`, `P`, `X`, `O` | Al editar: dejar sonar, palm mute, nota muerta y nota fantasma |
| `Q` | Al editar: siguiente voz del pentagrama |
| `Mayús` + `←` `→`, `Ctrl` + `A` | Al editar: elegir varios tiempos o todo el instrumento |
| `[`, `]` | Al editar: empezar y terminar una repetición |
| `Ctrl+C`, `Ctrl+X`, `Ctrl+V` | Al editar: copiar, cortar y pegar compases |
| `Alt+↑` / `Alt+↓` | Al editar: medio tono en la partitura, otra cuerda en la tablatura |

</details>

## Desarrollo

Necesitas Node 26 y pnpm.

```sh
pnpm install
pnpm dev
```

| Comando | Qué hace |
|---|---|
| `pnpm check` | Tipos y lint |
| `pnpm test` | Pruebas unitarias |
| `pnpm test:e2e` | Pruebas de navegador |
| `pnpm test:firefox` | Las mismas, en Firefox |
| `node tools/fetch-corpus.mjs` y `pnpm test:corpus` | Descarga los archivos de prueba de alphaTab y los abre todos en la aplicación |
| `node tools/screenshots.mjs` | Rehace estas capturas, con `pnpm build` y `pnpm preview` en marcha |

Hecho con Vue, TypeScript, alphaTab y GSAP. Cada push a `main` corre las pruebas y publica el sitio.

- [Cambios](CHANGELOG.md): qué trajo cada versión.
- [Arquitectura](docs/ARQUITECTURA.md): capas, diseño y decisiones.
- [Estado](docs/ESTADO.md) y [plan](docs/PLAN.md): qué está hecho y qué sigue.
- [alphaTab](docs/ALPHATAB.md): mediciones y trampas de la biblioteca.
- [Guitar Pro 5](docs/REFERENCIA-GP5.md): cómo se comporta cada función que sirvió de referencia.

## Licencia

El código de GP Reader tiene licencia [MIT](LICENSE). Lo que usa de otros conserva la suya:

- Notación y sonido: [alphaTab](https://alphatab.net/) (MPL 2.0), con el banco [GeneralUser GS](https://schristiancollins.com/generaluser.php).
- Símbolos musicales: [Bravura](https://github.com/steinbergmedia/bravura), [Leland](https://github.com/MuseScoreFonts/Leland), [Petaluma](https://github.com/steinbergmedia/petaluma) y [MuseJazz](https://github.com/musescore/MuseScore/tree/master/fonts/musejazz) (OFL 1.1).
- Animaciones: [GSAP](https://gsap.com/), gratuita pero no de código abierto.
- Colores: las paletas de [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme), Catppuccin, Dracula, Gruvbox, Nord, Rosé Pine, One Dark, Everforest, Monokai, Kanagawa y GitHub, con ajustes de contraste.

Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.
