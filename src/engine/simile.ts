import * as alphaTab from '@coderline/alphatab';

const { SimileMark } = alphaTab.model;
type Bar = alphaTab.model.Bar;

/** Un compás escrito como «igual que antes»: de dónde salen en realidad sus notas. */
export function sourceOf(bar: Bar): Bar {
  if (bar.simileMark === SimileMark.None) return bar;
  const back = bar.simileMark === SimileMark.Simple ? 1 : 2;
  const source = bar.staff.bars[bar.index - back];
  return source ? sourceOf(source) : bar;
}
