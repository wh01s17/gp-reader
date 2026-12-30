# gp-reader

Practica con tus archivos de Guitar Pro en el navegador. La velocidad está siempre a mano y cambia mientras suena.

- Abre `.gp3`, `.gp4`, `.gp5`, `.gpx` y `.gp`. Los archivos no salen de tu equipo.
- Tablatura en modo oscuro.
- Velocidad de 25 % a 200 %, bucle por compases y un entrenador que la sube solo.
- Mástil y teclado que muestran las notas de la pista mientras suena.
- Solo, silencio, volumen y paneo por pista.
- Guarda tus canciones en el navegador, cada una con su velocidad, bucle y pistas.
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
| `Inicio` | Volver al inicio |
| `O` | Abrir un archivo o una canción reciente |

## Desarrollo

`pnpm check`, `pnpm test` y `pnpm test:e2e`. Para abrir los archivos de prueba de alphaTab en la aplicación: `node tools/fetch-corpus.mjs` y `pnpm test:corpus`. El plan está en [docs/PLAN.md](docs/PLAN.md).

La notación y el sonido son de [alphaTab](https://alphatab.net/) (MPL-2.0). Los colores son los de [Tokyo Night](https://github.com/tokyo-night/tokyo-night-vscode-theme). Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.
