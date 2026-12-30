/** Los 128 instrumentos de General MIDI, en su orden. */
const NAMES =
  `Piano de cola,Piano brillante,Piano eléctrico de cola,Piano honky-tonk,Piano eléctrico 1,Piano eléctrico 2,Clavecín,Clavinet,Celesta,Glockenspiel,Caja de música,Vibráfono,Marimba,Xilófono,Campanas tubulares,Salterio,Órgano Hammond,Órgano percusivo,Órgano rock,Órgano de iglesia,Armonio,Acordeón,Armónica,Bandoneón,Guitarra de nailon,Guitarra acústica,Guitarra de jazz,Guitarra limpia,Guitarra apagada,Guitarra saturada,Guitarra distorsionada,Armónicos de guitarra,Contrabajo,Bajo con dedos,Bajo con púa,Bajo sin trastes,Bajo slap 1,Bajo slap 2,Bajo sintetizado 1,Bajo sintetizado 2,Violín,Viola,Violonchelo,Contrabajo con arco,Cuerdas en trémolo,Cuerdas en pizzicato,Arpa,Timbales,Cuerdas 1,Cuerdas 2,Cuerdas sintetizadas 1,Cuerdas sintetizadas 2,Coro,Voces,Voz sintetizada,Golpe de orquesta,Trompeta,Trombón,Tuba,Trompeta con sordina,Trompa,Sección de metales,Metales sintetizados 1,Metales sintetizados 2,Saxo soprano,Saxo alto,Saxo tenor,Saxo barítono,Oboe,Corno inglés,Fagot,Clarinete,Flautín,Flauta,Flauta dulce,Flauta de pan,Botella soplada,Shakuhachi,Silbido,Ocarina,Onda cuadrada,Diente de sierra,Calíope,Soplido,Charang,Voz solista,Quintas,Bajo y solista,Fondo new age,Fondo cálido,Polisintetizador,Fondo de coro,Fondo de arco,Fondo metálico,Fondo de halo,Fondo de barrido,Lluvia,Banda sonora,Cristal,Atmósfera,Brillo,Duendes,Ecos,Ciencia ficción,Sitar,Banjo,Shamisen,Koto,Kalimba,Gaita,Fiddle,Shanai,Campanilla,Agogó,Tambores metálicos,Caja china,Taiko,Tom melódico,Tambor sintetizado,Platillo invertido,Ruido de trastes,Respiración,Mar,Pájaros,Teléfono,Helicóptero,Aplausos,Disparo`.split(
    ',',
  );

export function instrumentName(program: number): string {
  return NAMES[program] ?? 'Instrumento desconocido';
}

const FAMILIES = [
  'Pianos',
  'Láminas y campanas',
  'Órganos',
  'Guitarras',
  'Bajos',
  'Cuerdas',
  'Conjuntos y voces',
  'Metales',
  'Cañas',
  'Flautas',
  'Sintetizadores',
  'Fondos',
  'Efectos',
  'Del mundo',
  'Percusión',
  'Sonidos',
];
const FAMILY_SIZE = 8;

export interface InstrumentFamily {
  name: string;
  instruments: { program: number; name: string }[];
}

const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Los instrumentos por familia. Con texto, los que lo contienen en su nombre o en el de su familia. */
export function findInstruments(query = ''): InstrumentFamily[] {
  const words = plain(query).split(/\s+/).filter(Boolean);
  return FAMILIES.map((name, family) => ({
    name,
    instruments: NAMES.slice(family * FAMILY_SIZE, (family + 1) * FAMILY_SIZE)
      .map((instrument, i) => ({ program: family * FAMILY_SIZE + i, name: instrument }))
      .filter((item) => words.every((word) => plain(`${item.name} ${name}`).includes(word))),
  })).filter((family) => family.instruments.length);
}

export type InstrumentIcon = 'keys' | 'guitar' | 'strings' | 'voice' | 'wind' | 'synth' | 'drum';

const ICONS: InstrumentIcon[] = [
  ...(['keys', 'drum', 'keys', 'guitar', 'guitar', 'strings', 'voice', 'wind'] as const),
  ...(['wind', 'wind', 'synth', 'synth', 'synth', 'guitar', 'drum', 'synth'] as const),
];
/** Los conjuntos de cuerdas están en la familia de las voces. */
const isStringSection = (program: number) => program >= 48 && program <= 51;
export const instrumentIcon = (program: number): InstrumentIcon =>
  isStringSection(program) ? 'strings' : (ICONS[Math.floor(program / FAMILY_SIZE)] ?? 'synth');
