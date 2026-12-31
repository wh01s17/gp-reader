import type * as alphaTab from '@coderline/alphatab';
import type { ActiveNote, InstrumentView } from '../domain/types';
import { sourceOf } from './simile';

type Beat = alphaTab.model.Beat;
type Note = alphaTab.model.Note;

interface Frame {
  start: number;
  barIndex: number;
  notes: ActiveNote[];
  struck: ActiveNote[];
}

export function describeNote(note: Note): ActiveNote {
  const { tuning, capo } = note.beat.voice.bar.staff;
  // alphaTab cuenta las cuerdas desde la más grave; fuera del motor, 1 es la más aguda.
  const stringed = note.isStringed;
  return {
    string: stringed ? tuning.length - note.string + 1 : null,
    fret: stringed ? note.fret + capo : null,
    midi: note.realValue,
    isDead: note.isDead,
  };
}

const unique = (notes: ActiveNote[]) => [
  ...new Map(notes.map((n) => [`${n.string}/${n.fret}/${n.midi}`, n])).values(),
];

/** Qué notas de una pista suenan en cada momento, en el orden de reproducción. */
export class TrackTimeline {
  readonly #frames: Frame[] = [];
  readonly #barNotes = new Map<number, ActiveNote[]>();

  constructor(bars: alphaTab.midi.MasterBarTickLookup[], trackIndex: number) {
    const isMine = (beat: Beat) => beat.voice.bar.staff.track.index === trackIndex;
    const lookups = new Map(bars.map((bar) => [bar.masterBar.index, bar]));
    for (const bar of bars) {
      // De un «igual que antes» alphaTab solo anota el signo: sus notas están en el compás que repite.
      const { index, score } = bar.masterBar;
      const written = score.tracks[trackIndex]?.staves
        .map((staff) => staff.bars[index])
        .find((own) => own?.simileMark);
      const played = (written && lookups.get(sourceOf(written).index)) ?? bar;
      for (let slice = played.firstBeat; slice; slice = slice.nextBeat) {
        if (slice.start >= bar.end - bar.start) break;
        const sounding = slice.highlightedBeats.filter((item) => isMine(item.beat));
        if (!sounding.some((item) => item.playbackStart === slice.start)) continue;
        this.#frames.push({
          start: bar.start + slice.start,
          barIndex: bar.masterBar.index,
          struck: unique(
            sounding
              .filter((item) => item.playbackStart === slice.start)
              .flatMap((item) => item.beat.notes.filter((n) => !n.isTieDestination))
              .map(describeNote),
          ),
          notes: unique(sounding.flatMap((item) => item.beat.notes.map(describeNote))),
        });
      }
    }
  }

  get starts(): number[] {
    return this.#frames.map((frame) => frame.start);
  }

  indexAt(tick: number): number {
    return Math.max(
      0,
      this.#frames.findLastIndex((frame) => frame.start <= tick),
    );
  }

  view(index: number): InstrumentView {
    const frame = this.#frames[index];
    if (!frame) return { current: [], struck: [], next: [], bar: [] };
    const next = this.#frames.slice(index + 1, index + 65).find((f) => f.notes.length);
    const { notes: current, struck } = frame;
    return { current, struck, next: next?.notes ?? [], bar: this.#notesOfBar(frame.barIndex) };
  }

  #notesOfBar(barIndex: number): ActiveNote[] {
    const known = this.#barNotes.get(barIndex);
    if (known) return known;
    const notes = unique(
      this.#frames.filter((f) => f.barIndex === barIndex).flatMap((f) => f.notes),
    );
    this.#barNotes.set(barIndex, notes);
    return notes;
  }
}
