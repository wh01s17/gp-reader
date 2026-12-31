import { expect, test } from 'vitest';
import { readKey } from './midiInput';

test('only keys count, on any channel, and no force means released', () => {
  expect(readKey([0x90, 60, 100])).toEqual({ midi: 60, down: true });
  expect(readKey([0x93, 60, 1])).toEqual({ midi: 60, down: true });
  expect(readKey([0x90, 60, 0])).toEqual({ midi: 60, down: false });
  expect(readKey([0x81, 60, 64])).toEqual({ midi: 60, down: false });
  for (const other of [[0xb0, 64, 127], [0xf8], [0xe0, 0, 64], [], null])
    expect(readKey(other)).toBeNull();
});
