import { TUNER_WINDOW } from '../../domain/tuner';

const EVERY_MS = 50;

/**
 * Escucha el micrófono hasta que se aborta. El sonido se analiza aquí mismo y se descarta: no se graba, no
 * se envía ni sale por los parlantes. Rechaza si no hay micrófono o permiso.
 */
export async function listen(
  signal: AbortSignal,
  onSamples: (samples: Float32Array, sampleRate: number) => void,
  onLost: () => void,
): Promise<void> {
  if (!navigator.mediaDevices) throw new DOMException('No microphone access', 'NotFoundError');
  const stream = await navigator.mediaDevices.getUserMedia({
    // Pensados para la voz, estos filtros borran o deforman una nota sostenida.
    audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
  });
  const release = () => {
    for (const track of stream.getTracks()) track.stop();
  };
  // Se cerró mientras el navegador preguntaba.
  if (signal.aborted) return release();

  const context = new AudioContext();
  const analyser = context.createAnalyser();
  analyser.fftSize = TUNER_WINDOW;
  context.createMediaStreamSource(stream).connect(analyser);
  void context.resume();
  const samples = new Float32Array(TUNER_WINDOW);
  const timer = setInterval(() => {
    analyser.getFloatTimeDomainData(samples);
    onSamples(samples, context.sampleRate);
  }, EVERY_MS);
  const stop = () => {
    clearInterval(timer);
    release();
    void context.close();
  };
  signal.addEventListener('abort', stop, { once: true });
  // Lo desconectaron o se quitó el permiso.
  stream.getAudioTracks()[0]?.addEventListener('ended', () => {
    if (!signal.aborted) onLost();
  });
}
