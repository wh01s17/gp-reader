import { LoadError } from '../domain/types';

const startsWith = (data: Uint8Array, text: string, offset = 0) =>
  [...text].every((char, i) => data[offset + i] === char.charCodeAt(0));

/** El principio y el final como texto: ahí un ZIP nombra lo que lleva dentro, y un XML dice qué es. */
function edgesOf(data: Uint8Array): string {
  const decoder = new TextDecoder('latin1');
  return decoder.decode(data.subarray(0, 4096)) + decoder.decode(data.subarray(-4096));
}

const isMuseScore = (data: Uint8Array) => startsWith(data, 'PK') && edgesOf(data).includes('.mscx');

/** GP3 a GP5 llevan el nombre del programa tras un byte de longitud; los demás son contenedores o XML. */
function looksLikeSong(data: Uint8Array): boolean {
  return (
    startsWith(data, 'FICHIER GUITAR PRO', 1) ||
    startsWith(data, 'BCFZ') ||
    startsWith(data, 'BCFS') ||
    startsWith(data, 'PK') ||
    /<score-(partwise|timewise)/.test(edgesOf(data))
  );
}

/** TablEdit no tiene firma: alphaTab lo reconoce por la cabecera y explica en inglés qué le impide leerlo. */
function tablEditProblem(cause: unknown): string | null {
  const reason = cause instanceof Error ? cause.message : '';
  if (reason.startsWith('Protected TablEdit'))
    return 'Este archivo de TablEdit está protegido. Pide una copia sin protección.';
  if (reason.startsWith('TablEdit files saved before'))
    return 'Este archivo es de una versión antigua de TablEdit. Ábrelo en TablEdit 3 y guárdalo de nuevo.';
  if (reason.startsWith('TablEdit file format'))
    return 'Este archivo es de una versión de TablEdit más nueva de las que se pueden leer.';
  return null;
}

function explain(data: Uint8Array, cause: unknown): [LoadError['kind'], string] {
  // Antes que TablEdit: alphaTab confunde algunos MIDI con un archivo de TablEdit protegido.
  if (startsWith(data, 'MThd'))
    return [
      'unsupported-format',
      'Los archivos MIDI no se pueden abrir: no dicen en qué cuerda ni en qué traste va cada nota.',
    ];
  if (isMuseScore(data))
    return [
      'unsupported-format',
      'Este archivo es de MuseScore. Expórtalo como MusicXML para abrirlo.',
    ];
  const tablEdit = startsWith(data, '%PDF') ? null : tablEditProblem(cause);
  if (tablEdit) return ['unsupported-format', tablEdit];
  if (looksLikeSong(data))
    return [
      'corrupt-file',
      'El archivo parece estar dañado o incompleto. Prueba con otra copia o vuelve a descargarlo.',
    ];
  return [
    'unsupported-format',
    'Este tipo de archivo no se puede abrir. Sirven los de Guitar Pro, MusicXML, TablEdit y Capella.',
  ];
}

/**
 * alphaTab lanza el mismo error de lectura con un PDF que con un .gp5 cortado.
 * La firma del archivo permite decirle al usuario cuál de los dos casos es.
 */
export function toLoadError(data: Uint8Array, cause: unknown): LoadError {
  const [kind, message] = explain(data, cause);
  return new LoadError(kind, message, { cause });
}
