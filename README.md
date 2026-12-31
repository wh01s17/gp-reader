<div align="center">

<img src="public/icon.svg" width="72" alt="">

# GP Reader

Abre tus tablaturas en el navegador y practícalas a la velocidad que quieras.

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

## Formatos

| Programa | Archivos |
|---|---|
| Guitar Pro 3 a 8 | `.gp3` `.gp4` `.gp5` `.gpx` `.gp` |
| MusicXML (MuseScore, Finale, Sibelius y otros) | `.musicxml` `.mxl` `.xml` |
| TablEdit 3 o posterior | `.tef` |
| Capella | `.capx` |

Un archivo sin tablatura se ve como partitura y en el teclado, pero no en el mástil. Los MIDI no se pueden abrir.

## Qué hace

![GP Reader con un ejercicio: la escala de Mi menor en el mástil y el acorde E5 con su digitación](docs/captura.png)

**Practicar**
- Velocidad de 25 % a 200 %, que cambia mientras suena.
- Bucle por compases o secciones, y un entrenador que sube la velocidad en cada vuelta.
- Metrónomo con subdivisiones y acentos a elección, y cuenta previa.
- Avance y retroceso por compases. Para saltar a uno, pulsa el número de compás y escribe el destino.
- Mapa de la canción para ver qué toca cada pista y saltar a cualquier parte.
- Varias tablaturas en pestañas. Cada una conserva su velocidad, bucle, pistas y posición.
- Compases en su propia pestaña: arrastra para elegirlos, haz clic derecho y abre la selección. En el teléfono, usa el botón ⋮ junto a Bucle.

**Ver**
- Tablatura, partitura o ambas, de una o varias pistas.
- Vista de orquesta: todos los instrumentos a la vez, con su nombre y agrupados por familia, para leer, escribir o imprimir.
- Mástil y teclado con las notas que suenan, también para zurdos.
- Escalas en el mástil y el teclado, con nombres de notas o intervalos.
- Nombre y digitación del acorde que suena.
- Doce temas, trece mástiles, doce teclados y seis disposiciones.
- Cuatro tipografías musicales, dos de ellas manuscritas, y a elección los números, el ritmo bajo la tablatura y la separación de las notas.
- Lupas para la hoja, tamaño de toda la interfaz y pantalla completa.
- En el teléfono, de pie o acostado, con la velocidad y el bucle siempre en pantalla.

**Afinar y escuchar**
- Afinador con micrófono, con la afinación de la pista. El sonido no sale del navegador.
- Afinación de cada pista, predefinida o cuerda por cuerda.
- Tono de la canción o de una pista, por semitonos.
- Solo, silencio, volumen y paneo por pista.
- Sonidos incluidos o tu propio SoundFont (`.sf2` o `.sf3`), en Ajustes › Sonidos.
- 128 instrumentos para cambiar el de cada pista sin tocar el archivo.
- Volúmenes separados para la canción y el metrónomo.

**Editar**
- Canción nueva con una guía: estilo de música, compás, tempo, swing, tonalidad, instrumentos y afinación.
- Escribe trastes con los números o con un clic en el mástil o el teclado, y cambia figuras, silencios y ligaduras.
- Agrega, ordena y quita instrumentos, o parte con un cuarteto, un coro o una orquesta.
- Escribe también en la partitura: con un clic en la línea o con las letras `A` a `G`, y con sostenidos y bemoles.
- Agrega, inserta y borra compases.
- Deshacer y rehacer, y los compases que quedan cortos o largos se marcan en rojo, con lo que les falta o les sobra.
- Los cambios se guardan en el navegador sin tocar tu archivo. Puedes descargarlos como `.gp`.

**Guardar**
- Cada canción recuerda su velocidad, bucle, pistas, mezcla, afinación, tono y escala.
- Impresión o PDF, y exportación a MIDI y a audio con tu mezcla, por ejemplo sin tu guitarra.
- Se instala como aplicación y funciona sin conexión después de la primera visita.

## Atajos

| Tecla | Acción |
|---|---|
| `Espacio` | Reproducir o pausar |
| `-` / `+` | Bajar o subir la velocidad 5 % |
| `0` | Velocidad original |
| `←` / `→` | Retroceder o avanzar: una nota en pausa, un compás sonando |
| `L` | Bucle. También puedes arrastrar sobre la tablatura |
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
| `node tools/fetch-corpus.mjs` y `pnpm test:corpus` | Descarga los archivos de prueba de alphaTab y los abre todos en la aplicación |

Hecho con Vue, TypeScript, alphaTab y GSAP. Cada push a `main` corre las pruebas y publica el sitio.

- [Cambios](CHANGELOG.md): qué trajo cada versión.
- [Arquitectura](docs/ARQUITECTURA.md): capas, diseño y decisiones.
- [Estado](docs/ESTADO.md) y [plan](docs/PLAN.md): qué está hecho y qué sigue.
- [alphaTab](docs/ALPHATAB.md): mediciones y trampas de la biblioteca.

## Licencia

El código de GP Reader tiene licencia [MIT](LICENSE). Lo que usa de otros conserva la suya:

- Notación y sonido: [alphaTab](https://alphatab.net/) (MPL 2.0), con el banco [GeneralUser GS](https://schristiancollins.com/generaluser.php).
- Símbolos musicales: [Bravura](https://github.com/steinbergmedia/bravura), [Leland](https://github.com/MuseScoreFonts/Leland), [Petaluma](https://github.com/steinbergmedia/petaluma) y [MuseJazz](https://github.com/musescore/MuseScore/tree/master/fonts/musejazz) (OFL 1.1).
- Animaciones: [GSAP](https://gsap.com/), gratuita pero no de código abierto.
- Colores: las paletas de [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme), Catppuccin, Dracula, Gruvbox, Nord, Rosé Pine, One Dark, Everforest, Monokai, Kanagawa y GitHub, con ajustes de contraste.

Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.
