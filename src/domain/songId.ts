/**
 * Identifica una canción por su contenido, no por su nombre de archivo.
 * No es criptográfico: crypto.subtle no existe fuera de HTTPS o localhost.
 */
export function songId(bytes: Uint8Array): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (const byte of bytes) {
    h1 = Math.imul(h1 ^ byte, 2654435761);
    h2 = Math.imul(h2 ^ byte, 1597334677);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return `${hex(h1)}${hex(h2)}-${bytes.length}`;
}
