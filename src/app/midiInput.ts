import { readKey } from '../domain/midiInput';
import type { usePracticeStore } from '../store/practice';

/** Linux ofrece siempre este puerto, que no es ningún teclado. */
const isKeyboard = (input: MIDIInput) =>
  input.state === 'connected' && !input.name?.startsWith('Midi Through');

/** Un teclado MIDI conectado al equipo. */
export function createMidiInput(
  store: ReturnType<typeof usePracticeStore>,
  onPress: (midi: number) => void,
  /** Se soltaron todas las teclas. */
  onRelease: () => void,
) {
  let access: MIDIAccess | null = null;
  const down = new Set<number>();

  function onMessage({ data }: MIDIMessageEvent): void {
    const key = readKey(data);
    if (!key) return;
    if (key.down) {
      down.add(key.midi);
      onPress(key.midi);
    } else if (down.delete(key.midi) && !down.size) onRelease();
  }

  /** También al enchufar o desenchufar uno. */
  function refresh(): void {
    const inputs = [...(access?.inputs.values() ?? [])].filter(isKeyboard);
    for (const input of inputs) input.onmidimessage = onMessage;
    store.midiKeyboards = access && inputs.map((input) => input.name || 'Teclado MIDI');
    // Desenchufado con una tecla apretada, nunca avisa que se soltó.
    if (!inputs.length) down.clear();
  }

  async function connect(): Promise<boolean> {
    store.midiMessage = null;
    if (!navigator.requestMIDIAccess) {
      store.midiMessage =
        'Este navegador no acepta teclados MIDI. Prueba con Chrome, Edge o Firefox.';
      return false;
    }
    try {
      access = await navigator.requestMIDIAccess();
    } catch {
      store.midiMessage =
        'El navegador tiene bloqueados los teclados MIDI para este sitio. Permítelos desde el icono junto a la dirección.';
      return false;
    }
    access.onstatechange = refresh;
    refresh();
    return true;
  }

  function disconnect(): void {
    if (!access) return;
    access.onstatechange = null;
    for (const input of access.inputs.values()) {
      input.onmidimessage = null;
      void input.close();
    }
    access = null;
    down.clear();
    refresh();
  }

  /** El de la última visita, si el navegador no tiene que volver a preguntar. */
  async function restore(): Promise<void> {
    const permission = await navigator.permissions
      ?.query({ name: 'midi' as PermissionName })
      .catch(() => null);
    if (permission?.state === 'granted') await connect();
  }

  return { connect, disconnect, restore };
}
