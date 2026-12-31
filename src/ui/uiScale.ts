import { shallowRef } from 'vue';

/** Con este tamaño de letra raíz, en píxeles, se diseñaron las medidas que van en píxeles. */
const DESIGN_REM = 17;

const scale = shallowRef(1);
function measure(): void {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  scale.value = rem > 0 ? rem / DESIGN_REM : 1;
}
// Con poco espacio, theme.css limita cuánto crece: depende de la ventana.
globalThis.addEventListener?.('resize', measure);

/** El tamaño elegido en Ajustes. Cómo se aplica está en el `font-size` de `:root`, en theme.css. */
export function setUiSize(size: number): void {
  document.documentElement.style.setProperty('--ui-size', String(size));
  measure();
}

/** Cuánto se achica o agranda lo que no se mide en `rem`: la hoja y los paneles. Es reactivo. */
export const uiScale = (): number => scale.value;
