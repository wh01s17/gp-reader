/** El color de una cuerda y el del texto que va encima. Con más de seis cuerdas se repiten. */
export function stringColor(string: number) {
  const n = ((string - 1) % 6) + 1;
  return { fill: `var(--string-${n})`, text: `var(--on-string-${n})` };
}
