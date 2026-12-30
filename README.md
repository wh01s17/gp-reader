<img src="public/icon.svg" width="72" alt="">

# gp-reader

Practica con tus archivos de Guitar Pro en el navegador. La velocidad está siempre a mano y cambia mientras suena.

![Inicio de gp-reader, con un riff que viaja en perspectiva hacia el mástil](docs/inicio.png)

![gp-reader tocando un ejercicio, con el mástil marcando la nota que suena](docs/captura.png)

## Qué hace

- Abre `.gp3`, `.gp4`, `.gp5`, `.gpx` y `.gp`. Los archivos no salen de tu equipo.
- Cambia la velocidad de 25 % a 200 % mientras suena.
- Repite compases o secciones, con un entrenador que sube la velocidad solo.
- Muestra las notas en el mástil y el teclado mientras suenan, también para zurdos.
- Trece mástiles, de palisandro a guitarra clásica, con cuerdas que vibran al tocarse, y doce teclados con teclas que se hunden.
- Seis disposiciones: mástil y teclado sobre o bajo la hoja, apilados o en la misma fila.
- Doce temas: Tokyo Night, Catppuccin, Dracula, Gruvbox, Nord, Rosé Pine y más, dos de ellos claros.
- Tablatura, partitura o ambas, de una o varias pistas.
- Cambia el instrumento de cada pista entre 128, sin tocar el archivo.
- Solo, silencio, volumen y paneo por pista.
- Metrónomo y cuenta previa, y volúmenes separados para la canción y el clic.
- Mapa de la canción para ver qué toca cada pista y saltar a cualquier parte.
- Guarda tus canciones en el navegador, cada una con su velocidad, bucle, pistas y mezcla.
- Imprime o guarda en PDF, y exporta a MIDI y a audio con tu mezcla, por ejemplo sin tu guitarra.
- Funciona sin conexión después de la primera visita, y se puede instalar como aplicación.

## Usarlo

Entra a [gp-reader-six.vercel.app](https://gp-reader-six.vercel.app).

## Correrlo en tu equipo

Necesitas Node 26 y pnpm.

```sh
pnpm install
pnpm dev
```

## Atajos

| Tecla | Acción |
|---|---|
| `Espacio` | Reproducir o pausar |
| `Mayús+Espacio` | Reproducir desde el inicio |
| `←` / `→` | Retroceder o avanzar: una nota en pausa, un compás sonando |
| `Ctrl+←` / `Ctrl+→` | Compás anterior o siguiente |
| `-` / `+` | Bajar o subir la velocidad 5 % |
| `0` | Velocidad original |
| `L` | Bucle. También puedes arrastrar sobre la tablatura |
| `Mayús+L` | Entrenador |
| `S` / `M` | Solo o silencio de la pista activa |
| `F` / `K` | Mostrar u ocultar el mástil o el teclado |
| `P` | Mostrar u ocultar la partitura |
| `N` | Metrónomo |
| `C` | Cuenta previa |
| `Alt+Mayús+←` / `Alt+Mayús+→` | Sección anterior o siguiente |
| `Ctrl+↑` / `Ctrl+↓` | Pista anterior o siguiente |
| `G` | Mostrar u ocultar el mapa |
| `Inicio` / `Fin` | Primer o último compás |
| `O` | Abrir un archivo o una canción reciente |
| `Ctrl+P` | Imprimir |
| `?` | Ver todos los atajos |

## Desarrollo

`pnpm check`, `pnpm test` y `pnpm test:e2e`. Para abrir los archivos de prueba de alphaTab en la aplicación: `node tools/fetch-corpus.mjs` y `pnpm test:corpus`. Cada push a `main` corre las pruebas y publica el sitio.

El estado del proyecto está en [docs/ESTADO.md](docs/ESTADO.md), el plan en [docs/PLAN.md](docs/PLAN.md) y cómo está hecho en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md).

## Licencia

El código de gp-reader tiene licencia [MIT](LICENSE). Lo que usa de otros conserva la suya:

- Notación y sonido: [alphaTab](https://alphatab.net/) (MPL 2.0), con el banco [GeneralUser GS](https://schristiancollins.com/generaluser.php).
- Animaciones: [GSAP](https://gsap.com/), gratuita pero no de código abierto.
- Colores: las paletas de [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme), Catppuccin, Dracula, Gruvbox, Nord, Rosé Pine, One Dark, Everforest, Monokai, Kanagawa y GitHub, con ajustes de contraste.

Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.
