<img src="public/icon.svg" width="72" alt="">

# GP Reader

Abre tus tablaturas en el navegador y practícalas a la velocidad que quieras.

**[Abrir GP Reader](https://gp-reader-six.vercel.app)**

![GP Reader tocando un ejercicio, con el mástil marcando la nota que suena](docs/captura.png)

## Formatos

| Programa | Archivos |
|---|---|
| Guitar Pro 3 a 8 | `.gp3` `.gp4` `.gp5` `.gpx` `.gp` |
| MusicXML (MuseScore, Finale, Sibelius y otros) | `.musicxml` `.mxl` `.xml` |
| TablEdit 3 o posterior | `.tef` |
| Capella | `.capx` |

Un archivo sin tablatura se ve como partitura y en el teclado, pero no en el mástil. Los MIDI no se pueden abrir.

## Qué hace

**Practicar**
- Velocidad de 25 % a 200 %, que cambia mientras suena.
- Bucle por compases o secciones, y un entrenador que sube la velocidad en cada vuelta.
- Metrónomo y cuenta previa.
- Mapa de la canción para ver qué toca cada pista y saltar a cualquier parte.

**Ver**
- Tablatura, partitura o ambas, de una o varias pistas.
- Mástil y teclado con las notas que suenan, también para zurdos.
- Doce temas, trece mástiles, doce teclados y seis disposiciones.

**Escuchar**
- Solo, silencio, volumen y paneo por pista.
- 128 instrumentos para cambiar el de cada pista sin tocar el archivo.
- Volúmenes separados para la canción y el metrónomo.

**Guardar**
- Cada canción recuerda su velocidad, bucle, pistas y mezcla.
- Impresión o PDF, y exportación a MIDI y a audio con tu mezcla, por ejemplo sin tu guitarra.
- Se instala como aplicación y funciona sin conexión después de la primera visita.

![Inicio de GP Reader, con un riff que viaja en perspectiva hacia el mástil](docs/inicio.png)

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
| `G` | Mostrar u ocultar el mapa |
| `O` | Abrir un archivo o una canción reciente |
| `Ctrl+P` | Imprimir |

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

- [Arquitectura](docs/ARQUITECTURA.md): capas, diseño y decisiones.
- [Estado](docs/ESTADO.md) y [plan](docs/PLAN.md): qué está hecho y qué sigue.
- [alphaTab](docs/ALPHATAB.md): mediciones y trampas de la biblioteca.

## Licencia

El código de GP Reader tiene licencia [MIT](LICENSE). Lo que usa de otros conserva la suya:

- Notación y sonido: [alphaTab](https://alphatab.net/) (MPL 2.0), con el banco [GeneralUser GS](https://schristiancollins.com/generaluser.php).
- Animaciones: [GSAP](https://gsap.com/), gratuita pero no de código abierto.
- Colores: las paletas de [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme), Catppuccin, Dracula, Gruvbox, Nord, Rosé Pine, One Dark, Everforest, Monokai, Kanagawa y GitHub, con ajustes de contraste.

Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.
