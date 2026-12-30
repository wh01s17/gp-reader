# Arquitectura

## Stack

Versiones publicadas en npm el 2026-12-29. Las marcadas con ✔ se probaron juntas en una app mínima: build, tipos, prueba unitaria, lint y reproducción en Chromium. El resto se valida al incorporarlo. Si alguna no encaja con las demás, usa la última compatible y anótalo en `ESTADO.md`.

| Pieza | Elección | Motivo |
|---|---|---|
| Lectura, notación y audio | `@coderline/alphatab` 1.10.0 ✔ | Cubre GP3 a GP8, tablatura, partitura, sintetizador y exportación `.gp` |
| Build | `vite` 8.4.6 ✔ + `@coderline/alphatab-vite` 1.10.0 ✔ | El plugin resuelve worker, worklet, fuente y SoundFont |
| UI | `vue` 3.5.48 ✔ + `@vitejs/plugin-vue` 6.1.2 ✔, con `<script setup>` | Preferencia del usuario |
| Lenguaje | `typescript` 6.0.3 ✔, `strict`, con `vue-tsc` 3.4.5 ✔ | `vue-tsc` falla al arrancar con TypeScript 7.1.2 (`ERR_PACKAGE_PATH_NOT_EXPORTED`) |
| Estado | `pinia` 4.1.1 ✔ | Store oficial de Vue |
| Estilos | `<style scoped>` + variables CSS | Sin dependencia adicional. Los temas son variables |
| Persistencia | `dexie` 4.4.7 (IndexedDB), `localStorage` para preferencias | Los archivos son binarios y pueden pesar varios MB |
| Pruebas | `vitest` 5.1.2 ✔, `@vue/test-utils` 2.6.0, `happy-dom` 21.0.4 ✔, `@playwright/test` 1.66.1 (`playwright-core` ✔) | |
| Lint y formato | `@biomejs/biome` 2.6.12 ✔ | `noRestrictedImports` también detecta el import dentro de `.vue` |
| Paquetes | `pnpm`, Node 26 | Instalados en este equipo |
| Publicación | Cualquier hosting estático | No hay servidor. No necesita cabeceras COOP/COEP |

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
storage/ (dexie)
```

Las dependencias van hacia abajo. `domain/` no importa nada de las demás capas; por eso los tipos que comparten todas viven en `domain/types.ts`. `engine/` no importa Vue ni Pinia.

```
src/
  app/          composición, disposición, tema, atajos
  engine/       ScoreEngine, types.ts, editable.ts, conversión de Score a vistas simples
  domain/       types.ts, trainer.ts, fretboard.ts, keyboard.ts, pitch.ts, tempo.ts (puro y probado)
  editing/      CommandBus, comandos, cursor (desde la fase 5)
  store/        viewStore, playerStore, mixerStore (Pinia)
  storage/      biblioteca y preferencias
  features/     score-view/ transport/ tracks/ mixer/ fretboard/ keyboard/ library/
  ui/           botones, deslizadores, paneles
tests/          unit junto al código; e2e/ y fixtures/ (alphaTex) aquí
tools/          scripts de desarrollo y spikes
```

## Tres clases de estado

| Clase | Dónde vive | Ejemplo |
|---|---|---|
| Documento | Dentro de `ScoreEngine`, mutable. Fuera del store | `Score` de alphaTab |
| Interfaz | Pinia, serializable | Pista activa, velocidad, paneles visibles, mute |
| Tiempo real | Eventos del motor, sin guardar | Notas que suenan, tick actual |

El store lleva `documentRevision: number`. Sube con cada carga o edición, y los componentes que dependen del documento vuelven a pedir sus vistas al motor.

El motor se crea una vez y se reparte con `provide`/`inject`, como objeto sin reactividad (`markRaw`). Todo lo que entrega son objetos planos, nunca referencias al `Score`.

## Contratos

Punto de partida. Se puede ampliar; mantener la forma.

`src/domain/types.ts`:

```ts
export type NotationView = 'both' | 'tab' | 'score';

export interface TrackView {
  index: number;
  name: string;
  color: string;
  kind: 'stringed' | 'pitched' | 'percussion';
  program: number;
  /** MIDI de cada cuerda. Índice 0 = cuerda más aguda. */
  tuning: number[];
  capo: number;
  /** Máximo entre 24 y el traste más alto usado. */
  fretCount: number;
  /** Otras pistas que comparten su canal MIDI. */
  sharesChannelWith: number[];
}

export interface ActiveNote {
  /** 1 = cuerda más aguda (convención de guitarrista). null si no hay cuerdas. */
  string: number | null;
  /** El que se lee en la tablatura, relativo a la cejilla. En el mástil, la posición física es fret + TrackView.capo. */
  fret: number | null;
  /** Altura MIDI que suena, con cejilla y armónicos. */
  midi: number;
  isTied: boolean;
  isDead: boolean;
}

export interface BeatFrame {
  trackIndex: number;
  barIndex: number;
  startTick: number;
  durationTicks: number;
  notes: ActiveNote[];
}

export interface ScoreInfo {
  title: string;
  artist: string;
  album: string;
  /** BPM iniciales, sin aplicar la velocidad de práctica. */
  tempo: number;
  barCount: number;
  endTick: number;
}

export interface TrackMix {
  mute: boolean;
  solo: boolean;
  volume: number;                     // 0 a 1
  balance: number;                    // -1 izquierda, 1 derecha
}

export interface LoadError {
  kind: 'unsupported-format' | 'corrupt-file' | 'soundfont' | 'unknown';
  message: string;                    // para el usuario, en español
  cause?: unknown;
}

export interface TrainerConfig {
  from: number;                       // multiplicadores, 0.25 a 2
  to: number;
  step: number;                       // 0.05 = 5 %
  loopsPerStep: number;
}
```

`src/engine/types.ts`:

```ts
export interface ScoreEngine {
  mount(host: HTMLElement, scrollParent: HTMLElement): void;
  destroy(): void;

  load(data: ArrayBuffer): Promise<ScoreInfo>;      // rechaza con LoadError tipado
  getTracks(): TrackView[];
  showTracks(indexes: number[]): void;
  setNotation(view: NotationView): void;
  setZoom(scale: number): void;
  setLayout(layout: 'page' | 'horizontal'): void;

  play(): void; pause(): void; stop(): void;
  seekTick(tick: number): void;
  seekBar(barIndex: number): void;
  setSpeed(multiplier: number): void;               // 0.25 a 2
  setLoop(range: { startTick: number; endTick: number } | null): void;
  setMetronome(volume: number): void;
  setCountIn(volume: number): void;
  setTrackMix(index: number, mix: Partial<TrackMix>): void;

  /** .gp nuevo, con las banderas de vista originales restauradas. */
  exportGp(): Promise<Uint8Array>;

  /** Consultas para mástil y teclado. */
  getFrameAt(trackIndex: number, tick: number): BeatFrame | null;
  getNextFrame(frame: BeatFrame): BeatFrame | null;
  getBarFrames(trackIndex: number, barIndex: number): BeatFrame[];

  on<E extends keyof EngineEvents>(event: E, fn: (e: EngineEvents[E]) => void): () => void;
}

export interface EngineEvents {
  frames: BeatFrame[];                // una entrada por pista, al cambiar de tiempo
  position: { tick: number; timeMs: number; endTick: number; isSeek: boolean };
  state: 'stopped' | 'playing' | 'paused';
  ready: void;
  documentChanged: { revision: number };
  beatClicked: BeatFrame;
  loopCompleted: { count: number };   // vueltas desde que se activó el bucle
  error: LoadError;
}
```

`src/engine/editable.ts` (fase 5). Es la única puerta al `Score` y solo la importa `src/editing/`:

```ts
export interface EditContext {
  readonly score: model.Score;        // de alphaTab
  readonly settings: Settings;
}

export interface EditableEngine extends ScoreEngine {
  /** Ejecuta fn y después hace finish, sube la revisión, renderiza y programa el MIDI. */
  edit(fn: (ctx: EditContext) => void): void;
}
```

`src/editing/` (fase 5):

```ts
export interface EditCommand {
  readonly label: string;             // "Cambiar traste", para el menú deshacer
  execute(ctx: EditContext): void;    // guarda aquí lo necesario para deshacer
  undo(ctx: EditContext): void;
}
```

El `CommandBus` pasa cada `execute` y `undo` por `edit()`, que después hace siempre lo mismo: `score.finish(settings)`, sube la revisión, renderiza las pistas visibles y programa la regeneración de MIDI con un retardo de unos 300 ms (inmediata si se pulsa reproducir).

## Flujos

**Abrir:** archivo → `ArrayBuffer` → `ScoreLoader` → si falla, `LoadError` y el documento anterior sigue abierto → vistas de pistas al store → render de la primera pista → MIDI → `ready`.

**Velocidad:** tecla o clic → `playerStore.speed` (redondeado a 1 % y limitado de 0,25 a 2) → `engine.setSpeed` → se guarda para la canción. No pausa ni regenera el MIDI. Los BPM mostrados son el tempo del compás actual por la velocidad.

**Entrenador:** evento `loopCompleted` → `domain/trainer` calcula la velocidad siguiente (función pura) → mismo camino que la velocidad. Cambiarla a mano detiene el entrenador.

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

Para cambiar una decisión, añade una fila con el motivo; no reescribas las anteriores.
