import { defineStore } from 'pinia';
import { DEFAULT_TRAINER } from '../domain/trainer';
import type { BarRange, ScoreInfo, TrackMix, TrackView, TrainerConfig } from '../domain/types';

interface PracticeState {
  songId: string | null;
  info: ScoreInfo | null;
  tracks: TrackView[];
  mixes: TrackMix[];
  track: number;

  loading: boolean;
  ready: boolean;
  playing: boolean;
  error: string | null;

  speed: number;
  /** BPM del compás actual, sin aplicar la velocidad. */
  tempo: number;
  bar: number;
  loop: BarRange | null;
  loopOn: boolean;
  trainer: TrainerConfig;
  trainerOn: boolean;
  laps: number;
}

/** Solo datos serializables. El Score y la API de alphaTab nunca entran aquí. */
export const usePracticeStore = defineStore('practice', {
  state: (): PracticeState => ({
    songId: null,
    info: null,
    tracks: [],
    mixes: [],
    track: 0,
    loading: false,
    ready: false,
    playing: false,
    error: null,
    speed: 1,
    tempo: 120,
    bar: 0,
    loop: null,
    loopOn: false,
    trainer: { ...DEFAULT_TRAINER },
    trainerOn: false,
    laps: 0,
  }),
});
