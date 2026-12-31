const HEADER_BYTES = 44;
const CHANNELS = 2;
const BYTES_PER_SAMPLE = 2;

/** De muestras entre -1 y 1 a enteros de 16 bits. Lo que se pasa se recorta, no da la vuelta. */
export function toPcm16(samples: Float32Array): Int16Array<ArrayBuffer> {
  const pcm = new Int16Array(samples.length);
  samples.forEach((sample, i) => {
    pcm[i] = Math.round(Math.max(-1, Math.min(1, sample)) * 32767);
  });
  return pcm;
}

/** Sube el volumen hasta `gain` veces, o hasta donde el pico más alto todavía cabe. */
export function amplify(parts: Int16Array[], gain: number): void {
  let peak = 0;
  for (const part of parts) for (const value of part) peak = Math.max(peak, Math.abs(value));
  const applied = Math.max(1, Math.min(gain, (0.97 * 32767) / peak));
  for (const part of parts)
    for (let i = 0; i < part.length; i++) part[i] = Math.round((part[i] ?? 0) * applied);
}

/** WAV estéreo de 16 bits. */
export function wavHeader(dataBytes: number, sampleRate: number): ArrayBuffer {
  const view = new DataView(new ArrayBuffer(HEADER_BYTES));
  const text = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) view.setUint8(offset + i, value.charCodeAt(i));
  };
  const frame = CHANNELS * BYTES_PER_SAMPLE;
  text(0, 'RIFF');
  view.setUint32(4, HEADER_BYTES - 8 + dataBytes, true);
  text(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, CHANNELS, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * frame, true);
  view.setUint16(32, frame, true);
  view.setUint16(34, BYTES_PER_SAMPLE * 8, true);
  text(36, 'data');
  view.setUint32(40, dataBytes, true);
  return view.buffer;
}
