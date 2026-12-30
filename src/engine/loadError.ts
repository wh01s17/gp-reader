import { LoadError } from '../domain/types';

const startsWith = (data: Uint8Array, text: string, offset = 0) =>
  [...text].every((char, i) => data[offset + i] === char.charCodeAt(0));

/** GP3 a GP5 llevan el nombre del programa tras un byte de longitud; GPX y GP7+ son contenedores. */
function looksLikeTab(data: Uint8Array): boolean {
  return (
    startsWith(data, 'FICHIER GUITAR PRO', 1) ||
    startsWith(data, 'BCFZ') ||
    startsWith(data, 'BCFS') ||
    startsWith(data, 'PK')
  );
}

/**
 * alphaTab lanza el mismo error de lectura con un PDF que con un .gp5 cortado.
 * La firma del archivo permite decirle al usuario cuál de los dos casos es.
 */
export function toLoadError(data: Uint8Array, cause: unknown): LoadError {
  return looksLikeTab(data)
    ? new LoadError(
        'corrupt-file',
        'El archivo parece estar dañado o incompleto. Prueba con otra copia o vuelve a descargarlo.',
        { cause },
      )
    : new LoadError(
        'unsupported-format',
        'Este archivo no es de Guitar Pro. Abre uno .gp3, .gp4, .gp5, .gpx o .gp.',
        { cause },
      );
}
