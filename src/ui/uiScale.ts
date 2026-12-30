/** Con este tamaño de letra raíz, en píxeles, se diseñaron las medidas que van en píxeles. */
const DESIGN_REM = 17;

/**
 * Cuánto se achica o agranda lo que no se mide en `rem`: la hoja y los paneles. El tamaño de toda
 * la interfaz se cambia en un solo lugar, el `font-size` de `:root` en theme.css.
 */
export function uiScale(): number {
  const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
  return rem > 0 ? rem / DESIGN_REM : 1;
}
