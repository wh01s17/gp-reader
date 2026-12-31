import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { soundBankFile } from '../../e2e/soundBankFile';
import { readSoundBank } from './soundBank';

const guitar = { program: 25 };
const make = (...presets: Parameters<typeof soundBankFile>[0]['presets']) =>
  soundBankFile({ name: 'Mi banco', hertz: 1000, presets });

test('reads the name of the bank, or uses the one of the file', () => {
  expect(readSoundBank(make(guitar), 'x.sf2')).toEqual({ name: 'Mi banco', click: true });
  const nameless = soundBankFile({ name: '', hertz: 1000, presets: [guitar] });
  expect(readSoundBank(nameless, 'Guitarras.SF2').name).toBe('Guitarras');
});

test('knows whether its drums bring the metronome click', () => {
  const click = (...args: Parameters<typeof make>) => readSoundBank(make(...args), '').click;
  expect(click({ program: 0, bank: 128 })).toBe(true);
  expect(click(guitar, { program: 0, bank: 128, keys: [35, 81] })).toBe(false);
  // Otra batería no reemplaza a la normal.
  expect(click({ program: 8, bank: 128, keys: [35, 81] })).toBe(true);
});

test('reads real banks, compressed or not', () => {
  const folder = 'node_modules/@coderline/alphatab/dist/soundfont';
  const included = readSoundBank(readFileSync(`${folder}/default.sf3`), '');
  expect(included).toEqual({ name: expect.stringContaining('GeneralUser'), click: true });
  expect(readSoundBank(readFileSync(`${folder}/sonivox.sf2`), 'sonivox.sf2').name).not.toBe('');
});

test('says what is wrong with a file that will not work', () => {
  const read = (bytes: Uint8Array) => () => readSoundBank(bytes, 'x.sf2');
  const whole = make(guitar);
  expect(read(new Uint8Array())).toThrow('no es un SoundFont');
  expect(read(Buffer.from('MThd y otras cosas'))).toThrow('no es un SoundFont');
  expect(read(whole.subarray(0, whole.length / 2))).toThrow('incompleto');
  const broken = Buffer.from(whole);
  broken.write('zzzz', broken.indexOf('phdr'));
  expect(read(broken)).toThrow('dañado');
});
