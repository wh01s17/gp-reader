import * as alphaTab from '@coderline/alphatab';

type Track = alphaTab.model.Track;

/** Guitarras, bajos, sitar, banjo, shamisen y koto. */
const isPlucked = (program: number) =>
  (program >= 24 && program <= 39) || (program >= 104 && program <= 107);

/**
 * Un `.gp` siempre trae cuerdas, también para una flauta: Guitar Pro y `Gp7Exporter` le ponen las de una
 * guitarra y esconden la tablatura.
 */
const hasMadeUpStrings = ({ isPercussion, playbackInfo, staves }: Track) =>
  !isPercussion &&
  !isPlucked(playbackInfo.program) &&
  staves.some((staff) => staff.isStringed) &&
  staves.every((staff) => !staff.showTablature);

/** Quita esas cuerdas: las notas quedan por su altura, como se escribieron. Devuelve si cambió algo. */
export function dropMadeUpStrings(score: alphaTab.model.Score): boolean {
  const tracks = score.tracks.filter(hasMadeUpStrings);
  for (const staff of tracks.flatMap((track) => track.staves)) {
    for (const bar of staff.bars)
      for (const voice of bar.voices)
        for (const beat of voice.beats)
          for (const note of beat.notes) {
            if (!note.isStringed) continue;
            // Un armónico natural solo existe sobre una cuerda: queda la nota que suena.
            const natural = note.harmonicType === alphaTab.model.HarmonicType.Natural;
            const pitch = note.calculateRealValue(false, natural);
            if (natural) note.harmonicType = alphaTab.model.HarmonicType.None;
            note.octave = Math.floor(pitch / 12);
            note.tone = pitch % 12;
            note.string = Number.NaN;
            note.fret = Number.NaN;
          }
    staff.stringTuning = new alphaTab.model.Tuning('', [], false);
    staff.capo = 0;
  }
  return tracks.length > 0;
}
