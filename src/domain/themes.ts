import { readableOn } from './color';

export interface Theme {
  name: string;
  light?: boolean;
  /** Fondo de la aplicación, de los botones y de los botones bajo el puntero. */
  ground: string;
  surface: string;
  surfaceHover: string;
  /** Lo hundido: campos y mástil. */
  well: string;
  line: string;
  text: string;
  textDim: string;
  /** Velocidad y lo que suena ahora. */
  speed: string;
  loop: string;
  danger: string;
  /** Una por cuerda, de la más aguda a la más grave. */
  strings: [string, string, string, string, string, string];
}

/** Paletas publicadas por sus autores. Algunos grises se aclararon para que el texto se lea (AA). */
export const THEMES = {
  'tokyo-night': {
    name: 'Tokyo Night',
    ground: '#1a1b26',
    surface: '#292e42',
    surfaceHover: '#3b4261',
    well: '#16161e',
    line: '#737aa2',
    text: '#c0caf5',
    textDim: '#a9b1d6',
    speed: '#ff9e64',
    loop: '#7aa2f7',
    danger: '#f7768e',
    strings: ['#bb9af7', '#7aa2f7', '#7dcfff', '#9ece6a', '#e0af68', '#f7768e'],
  },
  catppuccin: {
    name: 'Catppuccin',
    ground: '#1e1e2e',
    surface: '#313244',
    surfaceHover: '#45475a',
    well: '#11111b',
    line: '#7f849c',
    text: '#cdd6f4',
    textDim: '#bac2de',
    speed: '#fab387',
    loop: '#89b4fa',
    danger: '#f38ba8',
    strings: ['#cba6f7', '#89b4fa', '#89dceb', '#a6e3a1', '#f9e2af', '#f38ba8'],
  },
  dracula: {
    name: 'Dracula',
    ground: '#282a36',
    surface: '#44475a',
    surfaceHover: '#565a75',
    well: '#1e1f29',
    line: '#7c8bbd',
    text: '#f8f8f2',
    textDim: '#cdd0e3',
    speed: '#ffb86c',
    loop: '#8be9fd',
    danger: '#ff5555',
    strings: ['#ff79c6', '#bd93f9', '#8be9fd', '#50fa7b', '#f1fa8c', '#ff5555'],
  },
  gruvbox: {
    name: 'Gruvbox',
    ground: '#282828',
    surface: '#3c3836',
    surfaceHover: '#504945',
    well: '#1d2021',
    line: '#928374',
    text: '#ebdbb2',
    textDim: '#d5c4a1',
    speed: '#fe8019',
    loop: '#83a598',
    danger: '#fb4934',
    strings: ['#d3869b', '#83a598', '#8ec07c', '#b8bb26', '#fabd2f', '#fb4934'],
  },
  nord: {
    name: 'Nord',
    ground: '#2e3440',
    surface: '#3b4252',
    surfaceHover: '#4c566a',
    well: '#242933',
    line: '#7b88a1',
    text: '#eceff4',
    textDim: '#d8dee9',
    speed: '#e09a7f',
    loop: '#88c0d0',
    danger: '#d57780',
    strings: ['#b48ead', '#81a1c1', '#88c0d0', '#a3be8c', '#ebcb8b', '#d57780'],
  },
  'rose-pine': {
    name: 'Rosé Pine',
    ground: '#191724',
    surface: '#26233a',
    surfaceHover: '#403d52',
    well: '#12101b',
    line: '#6e6a86',
    text: '#e0def4',
    textDim: '#aaa6c3',
    speed: '#f6c177',
    loop: '#9ccfd8',
    danger: '#eb6f92',
    strings: ['#c4a7e7', '#3e8fb0', '#9ccfd8', '#ebbcba', '#f6c177', '#eb6f92'],
  },
  'one-dark': {
    name: 'One Dark',
    ground: '#282c34',
    surface: '#353b45',
    surfaceHover: '#4b5263',
    well: '#1e2127',
    line: '#848b98',
    text: '#dcdfe4',
    textDim: '#b6bdca',
    speed: '#d19a66',
    loop: '#61afef',
    danger: '#e06c75',
    strings: ['#c678dd', '#61afef', '#56b6c2', '#98c379', '#e5c07b', '#e06c75'],
  },
  everforest: {
    name: 'Everforest',
    ground: '#2d353b',
    surface: '#3d484d',
    surfaceHover: '#4a5359',
    well: '#232a2e',
    line: '#859289',
    text: '#d3c6aa',
    textDim: '#c3baa2',
    speed: '#e69875',
    loop: '#7fbbb3',
    danger: '#e67e80',
    strings: ['#d699b6', '#7fbbb3', '#83c092', '#a7c080', '#dbbc7f', '#e67e80'],
  },
  monokai: {
    name: 'Monokai',
    ground: '#272822',
    surface: '#3e3d32',
    surfaceHover: '#55544a',
    well: '#1b1c17',
    line: '#90908a',
    text: '#f8f8f2',
    textDim: '#cfcfc2',
    speed: '#fd971f',
    loop: '#66d9ef',
    danger: '#f92672',
    strings: ['#ae81ff', '#66d9ef', '#a1efe4', '#a6e22e', '#e6db74', '#f92672'],
  },
  kanagawa: {
    name: 'Kanagawa',
    ground: '#1f1f28',
    surface: '#2a2a37',
    surfaceHover: '#43435a',
    well: '#16161d',
    line: '#727169',
    text: '#dcd7ba',
    textDim: '#c8c093',
    speed: '#ffa066',
    loop: '#7e9cd8',
    danger: '#e46876',
    strings: ['#957fb8', '#7e9cd8', '#7fb4ca', '#98bb6c', '#e6c384', '#e46876'],
  },
  'tokyo-night-light': {
    name: 'Tokyo Night claro',
    light: true,
    ground: '#e6e7ed',
    surface: '#d0d3e0',
    surfaceHover: '#bfc3d4',
    well: '#f4f4f8',
    line: '#707280',
    text: '#343b58',
    textDim: '#40434f',
    speed: '#965027',
    loop: '#2959aa',
    danger: '#8c4351',
    strings: ['#65359d', '#2959aa', '#006c86', '#385f0d', '#8f5e15', '#8c4351'],
  },
  'github-light': {
    name: 'GitHub claro',
    light: true,
    ground: '#ffffff',
    surface: '#eaeef2',
    surfaceHover: '#d0d7de',
    well: '#f6f8fa',
    line: '#6e7781',
    text: '#1f2328',
    textDim: '#424a53',
    speed: '#bc4c00',
    loop: '#0969da',
    danger: '#cf222e',
    strings: ['#8250df', '#0969da', '#1b7c83', '#1a7f37', '#9a6700', '#cf222e'],
  },
} as const satisfies Record<string, Theme>;

export type ThemeId = keyof typeof THEMES;
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
export const themeOf = (id: ThemeId): Theme => THEMES[id];

/** Variables CSS de un tema, con los colores que se leen encima de cada acento. */
export function themeVariables(theme: Theme): Record<string, string> {
  // En un tema claro el texto es oscuro y las teclas blancas no pueden salir de él.
  const [white, black] = theme.light ? [theme.well, theme.text] : [theme.textDim, theme.well];
  const variables: Record<string, string> = {
    '--ground': theme.ground,
    '--surface': theme.surface,
    '--surface-hover': theme.surfaceHover,
    '--well': theme.well,
    '--line': theme.line,
    '--text': theme.text,
    '--text-dim': theme.textDim,
    '--speed': theme.speed,
    '--loop': theme.loop,
    '--danger': theme.danger,
    '--on-text': readableOn(theme.text, theme.well),
    '--on-speed': readableOn(theme.speed, theme.well),
    '--on-loop': readableOn(theme.loop, theme.well),
    '--on-danger': readableOn(theme.danger, theme.well),
    '--key-white': white,
    '--key-black': black,
    '--key-edge': theme.light ? theme.line : theme.surfaceHover,
    // Sobre un fondo claro las teclas blancas necesitan borde.
    '--key-line': theme.light ? theme.line : 'transparent',
  };
  theme.strings.forEach((color, i) => {
    variables[`--string-${i + 1}`] = color;
    variables[`--on-string-${i + 1}`] = readableOn(color, theme.well);
  });
  return variables;
}
