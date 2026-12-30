import { nextTick } from 'vue';
import { gsap, reducedMotion } from '../../ui/motion';
import { onPhone } from '../../ui/phone';
import { GUTTER, NUMBERS } from '../instruments/neckGeometry';

const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

/** El mástil de la práctica se dibuja cuando sabe su tamaño: uno o dos cuadros después. */
async function findNeck(root: HTMLElement) {
  for (let i = 0; i < 6; i++) {
    const neck = root.querySelector<SVGElement>('[data-practice-neck] svg');
    if (neck?.getBoundingClientRect().height) return neck;
    await frame();
  }
  return null;
}

/** Al abrir, el motor ocupa el hilo unas décimas: se espera al primer cuadro fluido. */
async function untilSmooth() {
  let before = performance.now();
  for (let i = 0; i < 12; i++) {
    await frame();
    const now = performance.now();
    if (i > 1 && now - before < 30) return;
    before = now;
  }
}

/**
 * Pasa del inicio a la práctica: una copia del mástil viaja hasta su lugar nuevo mientras entran los
 * controles. Se llama antes de que Vue quite el inicio. La hoja no se toca: el motor la está midiendo.
 */
export async function enterPractice(root: HTMLElement, leftHanded: boolean) {
  const board = root.querySelector<SVGElement>('[data-home-neck] svg');
  if (!board || reducedMotion()) return;
  const from = board.getBoundingClientRect();
  const ghost = board.cloneNode(true) as SVGElement;
  Object.assign(ghost.style, {
    position: 'fixed',
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    pointerEvents: 'none',
  });
  ghost.setAttribute('aria-hidden', 'true');
  for (const note of ghost.querySelectorAll('.note')) note.remove();
  await nextTick();
  document.body.append(ghost);

  const enter = { opacity: 0, duration: 0.45, ease: 'power3.out', clearProps: 'opacity,transform' };
  const timeline = gsap
    .timeline({ paused: true, onComplete: () => ghost.remove() })
    .from(root.querySelectorAll('[data-enter=top] > *'), { ...enter, y: -18, stagger: 0.05 }, 0)
    .from(root.querySelectorAll('[data-enter=side] > *'), { ...enter, x: -24, stagger: 0.07 }, 0.05)
    .from(
      root.querySelectorAll('[data-enter=bottom] > *'),
      { ...enter, y: 24, stagger: 0.06 },
      0.1,
    );

  // En un teléfono los dos mástiles no se parecen: el del inicio solo se despide.
  const neck = onPhone() ? null : await findNeck(root);
  if (!neck) {
    timeline.to(ghost, { opacity: 0, y: 40, duration: 0.3, ease: 'power2.in' }, 0);
    await untilSmooth();
    timeline.play();
    return;
  }
  gsap.set(neck, { opacity: 0 });
  const to = neck.getBoundingClientRect();
  // Los márgenes no se escalan: se hace calzar la madera, de la cejuela al último traste.
  const scaleX = (to.width - GUTTER) / (from.width - GUTTER);
  const scaleY = (to.height - NUMBERS) / (from.height - NUMBERS);
  timeline
    .to(
      ghost,
      {
        x: to.left - from.left + (leftHanded ? 0 : GUTTER * (1 - scaleX)),
        y: to.top - from.top,
        scaleX,
        scaleY,
        transformOrigin: '0 0',
        duration: 0.6,
        ease: 'power3.inOut',
      },
      0,
    )
    .to(neck, { opacity: 1, duration: 0.15, clearProps: 'opacity' }, 0.55)
    .to(ghost, { opacity: 0, duration: 0.15 }, 0.65);
  await untilSmooth();
  timeline.play();
}
