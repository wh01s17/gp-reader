import { type ThemeId, themeOf, themeVariables } from '../domain/themes';

/** Pone los colores del tema en la página y en la barra del navegador. */
export function applyTheme(id: ThemeId): void {
  const theme = themeOf(id);
  const { style } = document.documentElement;
  for (const [name, value] of Object.entries(themeVariables(theme))) style.setProperty(name, value);
  style.colorScheme = theme.light ? 'light' : 'dark';
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.ground);
  try {
    // index.html lo lee antes de cargar nada, para no destellar con otro fondo.
    localStorage.setItem('gp-reader:ground', theme.ground);
  } catch {
    // Sin espacio o en modo privado.
  }
}
