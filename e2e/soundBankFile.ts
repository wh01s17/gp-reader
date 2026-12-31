/** Arma un SoundFont 2 propio y mínimo: un tono fijo, el mismo en todas las teclas. */
export function soundBankFile(options: {
  name: string;
  hertz: number;
  /** Programa y banco de cada sonido, con las teclas que cubre. */
  presets: { program: number; bank?: number; keys?: [number, number] }[];
}): Buffer {
  const rate = 44100;
  const u16 = (...values: number[]) => {
    const buffer = Buffer.alloc(values.length * 2);
    for (const [i, value] of values.entries()) buffer.writeUInt16LE(value, i * 2);
    return buffer;
  };
  const u32 = (...values: number[]) => {
    const buffer = Buffer.alloc(values.length * 4);
    for (const [i, value] of values.entries()) buffer.writeUInt32LE(value, i * 4);
    return buffer;
  };
  const label = (text: string) => Buffer.from(text.padEnd(20, '\0').slice(0, 20), 'latin1');
  const chunk = (id: string, ...parts: Buffer[]) => {
    const body = Buffer.concat(parts);
    return Buffer.concat([Buffer.from(id), u32(body.length), body, Buffer.alloc(body.length % 2)]);
  };
  const list = (id: string, ...parts: Buffer[]) => chunk('LIST', Buffer.from(id), ...parts);

  // Un segundo justo: con una frecuencia entera, el final empalma con el principio.
  const samples = Buffer.alloc((rate + 46) * 2);
  for (let i = 0; i < rate; i++)
    samples.writeInt16LE(
      Math.round(12000 * Math.sin((2 * Math.PI * options.hertz * i) / rate)),
      i * 2,
    );

  const { presets } = options;
  const n = presets.length;
  const [KEY_RANGE, INSTRUMENT, SAMPLE, LOOP, KEY_TUNING] = [43, 41, 53, 54, 56];
  const counts = [...presets.keys(), n];
  return chunk(
    'RIFF',
    Buffer.from('sfbk'),
    list('INFO', chunk('ifil', u16(2, 1)), chunk('INAM', Buffer.from(`${options.name}\0`))),
    list('sdta', chunk('smpl', samples)),
    list(
      'pdta',
      chunk(
        'phdr',
        ...presets.flatMap(({ program, bank = 0 }, i) => [
          label(`p${i}`),
          u16(program, bank, i),
          u32(0, 0, 0),
        ]),
        ...[label('EOP'), u16(0, 0, n), u32(0, 0, 0)],
      ),
      chunk('pbag', ...counts.map((i) => u16(i, 0))),
      chunk('pmod', Buffer.alloc(10)),
      chunk('pgen', ...presets.map((_, i) => u16(INSTRUMENT, i)), u16(0, 0)),
      chunk('inst', ...counts.flatMap((i) => [label(`i${i}`), u16(i)])),
      chunk('ibag', ...counts.map((i) => u16(i * 4, 0))),
      chunk('imod', Buffer.alloc(10)),
      chunk(
        'igen',
        ...presets.map(({ keys: [low, high] = [0, 127] }) =>
          u16(KEY_RANGE, low + high * 256, LOOP, 1, KEY_TUNING, 0, SAMPLE, 0),
        ),
        u16(0, 0),
      ),
      chunk(
        'shdr',
        ...[label('tono'), u32(0, rate, 0, rate, rate), Buffer.from([60, 0]), u16(0, 1)],
        ...[label('EOS'), Buffer.alloc(26)],
      ),
    ),
  );
}
