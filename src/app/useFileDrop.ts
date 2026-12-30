import { onBeforeUnmount, onMounted, shallowRef } from 'vue';

/** Acepta un archivo soltado en cualquier parte de la ventana. */
export function useFileDrop(onFile: (file: File) => void) {
  const dragging = shallowRef(false);
  let depth = 0;

  const listeners = {
    dragenter: (event: DragEvent) => {
      event.preventDefault();
      depth += 1;
      dragging.value = true;
    },
    dragover: (event: DragEvent) => event.preventDefault(),
    dragleave: () => {
      depth = Math.max(0, depth - 1);
      dragging.value = depth > 0;
    },
    drop: (event: DragEvent) => {
      event.preventDefault();
      depth = 0;
      dragging.value = false;
      const file = event.dataTransfer?.files[0];
      if (file) onFile(file);
    },
  };

  onMounted(() => {
    for (const [name, fn] of Object.entries(listeners))
      window.addEventListener(name, fn as EventListener);
  });
  onBeforeUnmount(() => {
    for (const [name, fn] of Object.entries(listeners))
      window.removeEventListener(name, fn as EventListener);
  });

  return { dragging };
}
