import { gsap, reducedMotion } from './motion';

interface Line {
  /** Extremos y altura de la cuerda en reposo. */
  from: number;
  to: number;
  y: number;
}

/** Una cuerda dibujada con uno o más `path` iguales: se tiende, se estira con el puntero y vibra al soltarla. */
export class VibratingString {
  /** Cuánto se aparta del reposo, en píxeles, y en qué x. */
  offset = 0;
  at = 0;
  /** De 0 a 1: cuánto de la cuerda está tendido. */
  reach = 1;
  held = false;

  constructor(
    private readonly paths: SVGPathElement[],
    private readonly line: () => Line,
  ) {
    this.draw();
  }

  readonly draw = () => {
    const { from, to, y } = this.line();
    const end = from + (to - from) * this.reach;
    // Con el dedo encima forma un ángulo; suelta, una curva.
    const shape = this.held
      ? `L${this.at} ${y + this.offset}L`
      : `Q${this.at} ${y + this.offset * 2} `;
    const d = `M${from} ${y}${shape}${end} ${y}`;
    for (const path of this.paths) path.setAttribute('d', d);
  };

  hold(at: number, offset: number) {
    gsap.killTweensOf(this, 'offset');
    this.held = true;
    this.at = at;
    this.offset = offset;
    this.draw();
  }

  /** `period` es lo que dura cada vaivén respecto del total: las cuerdas gruesas van más lento. */
  release(at: number, offset: number, period = 0.06) {
    this.held = false;
    this.at = at;
    this.offset = reducedMotion() ? 0 : offset;
    this.draw();
    if (!this.offset) return;
    gsap.to(this, {
      offset: 0,
      duration: 1.5,
      ease: `elastic.out(1, ${period})`,
      overwrite: 'auto',
      onUpdate: this.draw,
    });
  }

  /** Queda apartada, sin vibrar. */
  bend(at: number, offset: number) {
    this.held = false;
    this.at = at;
    gsap.to(this, {
      offset,
      duration: reducedMotion() ? 0 : 0.45,
      ease: 'back.out(2)',
      overwrite: 'auto',
      onUpdate: this.draw,
    });
  }

  dispose() {
    gsap.killTweensOf(this);
  }
}
