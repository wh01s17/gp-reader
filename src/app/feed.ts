/** Avisos que se pintan sin pasar por Vue. Quien llega tarde recibe de inmediato el último. */
export function createFeed<T>() {
  const listeners = new Set<(value: T) => void>();
  let last: { value: T } | null = null;
  return {
    emit(value: T): void {
      last = { value };
      for (const fn of listeners) fn(value);
    },
    on(fn: (value: T) => void): () => void {
      listeners.add(fn);
      if (last) fn(last.value);
      return () => listeners.delete(fn);
    },
  };
}
