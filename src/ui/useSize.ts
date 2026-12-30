import { onBeforeUnmount, onMounted, type Ref, shallowRef } from 'vue';

/** Tamaño en píxeles de un elemento, para dibujar SVG sin deformar textos ni círculos. */
export function useSize(target: Readonly<Ref<Element | null>>) {
  const width = shallowRef(0);
  const height = shallowRef(0);
  const observer = new ResizeObserver(([entry]) => {
    if (!entry) return;
    width.value = entry.contentRect.width;
    height.value = entry.contentRect.height;
  });
  onMounted(() => {
    if (target.value) observer.observe(target.value);
  });
  onBeforeUnmount(() => observer.disconnect());
  return { width, height };
}
