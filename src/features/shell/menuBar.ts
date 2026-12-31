import type { ShallowRef } from 'vue';

const ITEM = '[role^=menuitem]:not(:disabled)';

/**
 * Los menús de una barra se recorren como en cualquier programa: con uno abierto, basta pasar el mouse por
 * otro o usar ← y →. ↓ y ↑ recorren sus opciones.
 */
export function useMenuBar(bar: Readonly<ShallowRef<HTMLElement | null>>, on: () => boolean) {
  /** Los que están a la vista, en orden. */
  const triggers = () =>
    [...(bar.value?.children ?? [])].filter(
      (each): each is HTMLButtonElement =>
        each instanceof HTMLButtonElement && Boolean(each.popoverTargetElement && each.offsetWidth),
    );
  const panelOf = (trigger: HTMLButtonElement) => trigger.popoverTargetElement as HTMLElement;
  const isOpen = (trigger: HTMLButtonElement) => panelOf(trigger).matches(':popover-open');

  function open(trigger: HTMLButtonElement, byKey: boolean): void {
    // Abrir uno cierra el que estaba.
    if (!isOpen(trigger)) panelOf(trigger).showPopover();
    if (byKey) panelOf(trigger).querySelector<HTMLElement>(ITEM)?.focus();
  }

  function onPointerover({ target, pointerType }: PointerEvent): void {
    if (!on() || pointerType !== 'mouse') return;
    const all = triggers();
    const over = all.find((trigger) => trigger.contains(target as Node));
    if (over && !isOpen(over) && all.some(isOpen)) open(over, false);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (!on() || event.ctrlKey || event.altKey || event.shiftKey || event.metaKey) return;
    const all = triggers();
    const target = event.target as HTMLElement;
    // En un panel con campos, como Ajustes, las flechas son de ellos.
    const inMenu = target.closest('[role=menu]');
    const at = all.findIndex((trigger) => {
      const panel = panelOf(trigger);
      return trigger === target || panel === target || (inMenu && panel.contains(target));
    });
    const trigger = all[at];
    if (!trigger || !move(event.key, all, at, trigger, target)) return;
    // Si no, también moverían la canción.
    event.preventDefault();
  }

  function move(
    key: string,
    all: HTMLButtonElement[],
    at: number,
    trigger: HTMLButtonElement,
    target: HTMLElement,
  ): boolean {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[key];
    const next = step && all.at((at + step) % all.length);
    if (next) {
      if (all.some(isOpen)) open(next, true);
      else next.focus();
      return true;
    }
    if (trigger === target && !isOpen(trigger)) {
      if (key !== 'ArrowDown') return false;
      open(trigger, true);
      return true;
    }
    const items = [...panelOf(trigger).querySelectorAll<HTMLElement>(ITEM)];
    const now = items.indexOf(target);
    const item = {
      ArrowDown: items[(now + 1) % items.length],
      ArrowUp: items.at(now < 0 ? -1 : now - 1),
      Home: items[0],
      End: items.at(-1),
    }[key];
    item?.focus();
    return Boolean(item);
  }

  return { onPointerover, onKeydown };
}
