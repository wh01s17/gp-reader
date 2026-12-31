/** Un tono en WAV de 8 kHz. */
export function tone(seconds: number): Buffer {
  const rate = 8000;
  const size = rate * seconds * 2;
  const file = Buffer.alloc(44 + size);
  file.write('RIFF', 0);
  file.writeUInt32LE(36 + size, 4);
  file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16);
  file.writeUInt16LE(1, 20);
  file.writeUInt16LE(1, 22);
  file.writeUInt32LE(rate, 24);
  file.writeUInt32LE(rate * 2, 28);
  file.writeUInt16LE(2, 32);
  file.writeUInt16LE(16, 34);
  file.write('data', 36);
  file.writeUInt32LE(size, 40);
  for (let i = 0; i < rate * seconds; i++)
    file.writeInt16LE(Math.round(9000 * Math.sin(i / 3)), 44 + i * 2);
  return file;
}
