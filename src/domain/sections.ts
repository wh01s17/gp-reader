import type { Section } from './types';

export function sectionAt(sections: Section[], bar: number): Section | undefined {
  return sections.findLast((section) => section.start <= bar);
}

/** Hacia atrás vuelve primero al inicio de la sección actual, como las canciones de un reproductor. */
export function nextSection(
  sections: Section[],
  bar: number,
  direction: 1 | -1,
): Section | undefined {
  return direction === 1
    ? sections.find((section) => section.start > bar)
    : sections.findLast((section) => section.start < bar);
}
