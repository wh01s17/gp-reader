import type { BarRange, ScoreInfo } from './types';

/** Una tablatura abierta. */
export interface TabView {
  /** La misma canción entera y cada fragmento suyo son pestañas distintas, con ajustes distintos. */
  id: string;
  title: string;
  /** De quién es y en qué disco. */
  credits?: string;
  /** Compases de la canción de origen, si es un fragmento. */
  range: BarRange | null;
}

export const creditsOf = ({ artist, album }: Pick<ScoreInfo, 'artist' | 'album'>): string =>
  [artist, album].filter(Boolean).join(', ');

export const tabId = (songId: string, range: BarRange | null): string =>
  range ? `${songId}#${range.start}-${range.end}` : songId;

/** Un tramo elegido dentro de un fragmento, contado en compases de la canción de origen. */
export const rangeInSong = (range: BarRange, excerpt: BarRange | null): BarRange => ({
  start: range.start + (excerpt?.start ?? 0),
  end: range.end + (excerpt?.start ?? 0),
});

/** Como los numera el usuario: «9-12», o «9» si es uno solo. */
const rangeNumbers = ({ start, end }: BarRange): string =>
  start === end ? String(start + 1) : `${start + 1}-${end + 1}`;

export const rangeName = ({ start, end }: BarRange): string =>
  start === end ? `Compás ${start + 1}` : `Compases ${start + 1} a ${end + 1}`;

export const tabName = ({ title, range }: TabView): string =>
  range ? `${title} (${rangeNumbers(range)})` : title;

/** La que está al lado, dando la vuelta en los extremos. */
export function tabBeside(tabs: TabView[], id: string | null, direction: 1 | -1): string | null {
  const index = tabs.findIndex((tab) => tab.id === id);
  if (index < 0 || tabs.length < 2) return null;
  return tabs[(index + direction + tabs.length) % tabs.length]?.id ?? null;
}

/** La que queda a la vista al cerrar esa: la siguiente, o la anterior si era la última. */
export function tabAfterClosing(tabs: TabView[], id: string): string | null {
  const index = tabs.findIndex((tab) => tab.id === id);
  return (tabs[index + 1] ?? tabs[index - 1])?.id ?? null;
}
