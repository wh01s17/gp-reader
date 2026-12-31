import * as alphaTab from '@coderline/alphatab';
import { readMidi } from '../domain/midiFile';
import { midiToTex } from '../domain/midiToTex';

export const isMidi = (data: Uint8Array): boolean =>
  data[0] === 0x4d && data[1] === 0x54 && data[2] === 0x68 && data[3] === 0x64;

/** alphaTab no lee MIDI: se pasa a su notación de texto, con compases, figuras y trastes. */
export const fromMidi = (data: Uint8Array, settings: alphaTab.Settings): alphaTab.model.Score =>
  alphaTab.importer.ScoreLoader.loadAlphaTex(midiToTex(readMidi(data)), settings);
