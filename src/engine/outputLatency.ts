/** Lo que tarda en oírse el sonido: entre 31 y 43 ms medidos en Firefox con parlantes de un portátil. */
const USUAL_SECONDS = 0.035;

/**
 * Firefox congela la página para siempre al consultar `outputLatency`, sobre todo si la página
 * anterior se fue con el audio sonando (visto en la 162). alphaTab lo consulta con cada mensaje, así
 * que en Firefox recibe un valor fijo. Medirlo en otro contexto también la congela.
 * Debe llamarse antes de que alphaTab cree su contexto.
 */
export function fixOutputLatency(): void {
  if (typeof AudioContext === 'undefined' || !navigator.userAgent.includes('Firefox/')) return;
  Object.defineProperty(AudioContext.prototype, 'outputLatency', {
    configurable: true,
    get: () => USUAL_SECONDS,
  });
}
