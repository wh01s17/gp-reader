import { describe, expect, it } from 'vitest';
import { contrast, readableOn } from './color';
import { KEYBOARD_STYLES, keyboardFinishOf } from './keyboardFinish';
import { finishOf, finishVariables, NECK_STYLES } from './neckFinish';
import { THEME_IDS, themeOf, themeVariables } from './themes';

describe('contrast', () => {
  it('follows WCAG', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
  });

  it('falls back to black or white when the preferred color cannot be read', () => {
    expect(readableOn('#ffffff', '#111111')).toBe('#111111');
    expect(readableOn('#ffff00', '#eeeeee')).toBe('#000000');
  });
});

describe.each(THEME_IDS)('theme %s', (id) => {
  const theme = themeOf(id);
  const v = themeVariables(theme);
  const text: [string, string][] = [
    ['--text', '--ground'],
    ['--text', '--surface'],
    ['--text', '--surface-hover'],
    ['--text', '--well'],
    ['--text-dim', '--ground'],
    ['--text-dim', '--surface'],
    ['--text-dim', '--well'],
    ['--speed', '--ground'],
    ['--speed', '--well'],
    ['--on-text', '--text'],
    ['--on-speed', '--speed'],
    ['--on-loop', '--loop'],
    ['--on-danger', '--danger'],
    ['--key-black', '--key-white'],
    ...[1, 2, 3, 4, 5, 6].map((n): [string, string] => [`--on-string-${n}`, `--string-${n}`]),
  ];
  it.each(text)('reads %s on %s', (front, back) => {
    expect(contrast(v[front] ?? '', v[back] ?? '')).toBeGreaterThanOrEqual(4.5);
  });

  // La marca de alphaTab y los bordes de los campos usan --line.
  it.each(['--line', '--loop', '--danger'])('tells %s from the background', (name) => {
    expect(contrast(v[name] ?? '', theme.ground)).toBeGreaterThanOrEqual(3);
  });

  it('has six different string colors', () => {
    expect(new Set(theme.strings).size).toBe(6);
  });
});

describe.each(NECK_STYLES)('neck %s', (style) => {
  const finish = finishOf(style);

  it('keeps names, inlays and sounding notes readable in every theme', () => {
    if (!finish) return;
    expect(contrast(finish.text, finish.wood)).toBeGreaterThanOrEqual(4.5);
    if (finish.inlayShape !== 'none')
      expect(contrast(finish.inlay, finish.wood)).toBeGreaterThanOrEqual(3);
    for (const id of THEME_IDS) {
      const { speed } = themeOf(id);
      const ring = finishVariables(finish, speed)['--neck-ring'] ?? speed;
      expect(contrast(ring, finish.wood)).toBeGreaterThanOrEqual(3);
    }
  });
});

it.each(KEYBOARD_STYLES)('reads the keyboard %s', (style) => {
  const finish = keyboardFinishOf(style);
  if (!finish) return;
  expect(contrast(finish.text, finish.white)).toBeGreaterThanOrEqual(4.5);
  expect(contrast(finish.black, finish.white)).toBeGreaterThanOrEqual(4.5);
});
