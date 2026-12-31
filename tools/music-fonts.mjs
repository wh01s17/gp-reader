/**
 * Prepara las tipografías musicales de la hoja: comprueba qué símbolos traen y recorta sus métricas a los
 * que usa alphaTab. Repítelo al subir alphaTab o al cambiar una tipografía.
 *
 *   node tools/music-fonts.mjs <carpeta con Leland.json, Petaluma.json y MuseJazz.json>
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
// biome-ignore lint/style/noRestrictedImports: lee qué símbolos usa, no forma parte de la aplicación.
import * as alphaTab from '@coderline/alphatab';

const source = process.argv[2];
if (!source) throw new Error('Falta la carpeta con las métricas');

const { EngravingSettings } = alphaTab;
const bravura = EngravingSettings.bravuraMetadata;
const used = new Set([
  ...Object.keys(bravura.glyphBBoxes),
  ...Object.keys(bravura.glyphsWithAnchors),
]);
/** Un nombre de TypeScript no puede empezar con un número. */
const CLEFS = { '4stringTabClef': 'FourStringTabClef', '6stringTabClef': 'SixStringTabClef' };
const pick = (all) =>
  Object.fromEntries(
    Object.entries(all ?? {})
      .map(([name, value]) => [CLEFS[name] ?? name, value])
      .filter(([name]) => used.has(name)),
  );

for (const name of ['Leland', 'Petaluma', 'MuseJazz']) {
  const { fontName, fontVersion, ...all } = JSON.parse(
    readFileSync(join(source, `${name}.json`), 'utf8'),
  );
  // Lo que no traiga la tipografía se dibuja con Bravura, y se mide igual.
  const engravingDefaults = Object.fromEntries(
    Object.keys(bravura.engravingDefaults).map((key) => [
      key,
      all.engravingDefaults[key] ?? bravura.engravingDefaults[key],
    ]),
  );
  const metadata = {
    fontName,
    fontVersion,
    engravingDefaults,
    glyphBBoxes: pick(all.glyphBBoxes),
    glyphsWithAnchors: pick(all.glyphsWithAnchors),
  };
  const missing = Object.keys(bravura.glyphBBoxes).filter((key) => !metadata.glyphBBoxes[key]);
  const path = `src/engine/fonts/${name.toLowerCase()}.json`;
  writeFileSync(path, `${JSON.stringify(metadata)}\n`);
  console.log(
    name,
    fontVersion,
    `${missing.length} de ${used.size} con Bravura:`,
    missing.join(' '),
  );
}
