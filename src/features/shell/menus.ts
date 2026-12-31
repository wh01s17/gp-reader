import { computed } from 'vue';
import { useSession } from '../../app/session';
import { MAX_ZOOM, MIN_ZOOM, stepZoom } from '../../domain/view';
import type { MenuItem } from '../../ui/MenuList.vue';
import { useSheetView } from '../view/useSheetView';

const COPY = 'M9 8h11v12H9zM15 8V4H4v12h5';
const PASTE = 'M8 5H5v16h14V5h-3M8 3h8v4H8z';
const ZOOM = 'M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13zM15.5 15.5 21 21M7.5 10.5h6';
const BARS = 'M2 6v12M22 6v12M2 6h4M2 12h4M2 18h4M18 6h4M18 12h4M18 18h4M8.5 12h7';

/** Los menús de la barra clásica. Repiten lo que ya está en otros botones: nada vive solo aquí. */
export function useMenus(emit: { help: () => void; about: () => void }) {
  const session = useSession();
  const { store } = session;
  const view = useSheetView();
  const set = session.setPreferences;
  /** Al editar, las letras y los signos escriben música. */
  const plain = (key: string) => (store.editing ? undefined : key);
  const speedKey = (key: string) => (store.editing ? `Alt + ${key}` : key);
  const zoom = (direction: 1 | -1) => session.setZoom(stepZoom(store.sheetZoom, direction));

  const edition = computed<(MenuItem | null)[]>(() => {
    const { edit } = store;
    const off = !edit;
    const title = off ? 'Primero entra a editar' : undefined;
    const bars = store.info?.barCount ?? 0;
    return [
      {
        label: 'Editar la canción',
        icon: 'm4 20 1-5L16 4l4 4L9 19zM13 7l4 4',
        keys: 'Mayús + E',
        checked: store.editing,
        disabled: !store.songId,
        title: store.songId ? undefined : 'Los fragmentos no se editan: abre la canción completa',
        run: () => void session.setEditing(!store.editing),
      },
      null,
      {
        label: 'Deshacer',
        icon: 'M8 4 3 9l5 5M3 9h11a6 6 0 0 1 0 12H8',
        keys: 'Ctrl + Z',
        disabled: !edit?.undoLabel,
        title: edit?.undoLabel ?? title,
        run: () => session.edit((e) => e.undo()),
      },
      {
        label: 'Rehacer',
        icon: 'm16 4 5 5-5 5M21 9H10a6 6 0 0 0 0 12h6',
        keys: 'Ctrl + Y',
        disabled: !edit?.redoLabel,
        title: edit?.redoLabel ?? title,
        run: () => session.edit((e) => e.redo()),
      },
      null,
      {
        label: 'Cortar',
        icon: 'M6 20.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5zM18 20.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5zM7.5 15.5 17 3M16.5 15.5 7 3',
        keys: 'Ctrl + X',
        disabled: off,
        title,
        run: () => session.copyBars({ cut: true }),
      },
      {
        label: 'Copiar',
        icon: COPY,
        keys: 'Ctrl + C',
        disabled: off,
        title,
        run: () => session.copyBars(),
      },
      {
        label: 'Pegar encima',
        icon: `${PASTE}M12 10.5v7m-3-3 3 3 3-3`,
        keys: 'Ctrl + V',
        disabled: !edit?.clip?.fits,
        title: title ?? (edit?.clip ? `Copiado: ${edit.clip.text}` : 'Nada copiado'),
        run: () => session.pasteBars(false),
      },
      {
        label: 'Pegar en compases nuevos',
        icon: `${PASTE}M12 10.5v7M8.5 14h7`,
        disabled: !edit?.clip?.fits,
        title: title ?? (edit?.clip ? `Copiado: ${edit.clip.text}` : 'Nada copiado'),
        run: () => session.pasteBars(true),
      },
      {
        label: 'Elegir todo el instrumento',
        icon: 'M4 7V4h3M10.5 4h3M17 4h3v3M20 10.5v3M20 17v3h-3M13.5 20h-3M7 20H4v-3M4 13.5v-3',
        keys: 'Ctrl + A',
        disabled: off,
        title,
        run: () => session.edit((e) => e.chooseAll()),
      },
      null,
      {
        label: 'Insertar compás',
        icon: `${BARS}M12 8.5v7`,
        keys: 'Ctrl + Insert',
        disabled: off,
        title,
        run: () => session.edit((e) => e.insertBar()),
      },
      {
        label: 'Agregar compás al final',
        icon: 'M2 6h10M2 12h10M2 18h10M12 6v12M18.5 8.5v7M15 12h7',
        disabled: off,
        title,
        run: () => session.edit((e) => e.addBar()),
      },
      {
        label: 'Borrar compás',
        icon: 'M2 6v12M22 6v12M2 6h20M2 18h20M9 9l6 6m0-6-6 6',
        disabled: off || bars < 2,
        title,
        run: () => session.edit((e) => e.deleteBar()),
      },
    ];
  });

  const sheet = computed<(MenuItem | null)[]>(() => [
    {
      label: 'Tablatura',
      icon: 'M2 4h20M2 9.5h20M2 15h20M2 20.5h20',
      checked: view.tab.value,
      disabled: !view.stringed.value,
      run: () => view.toggle('tab'),
    },
    {
      label: 'Partitura',
      icon: 'M9 18V5l11-2v13M9 9l11-2M9 18a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0zM20 16a3 2.5 0 1 1-6 0 3 2.5 0 0 1 6 0z',
      keys: plain('P'),
      checked: view.score.value,
      disabled: !view.stringed.value,
      run: () => view.toggle('score'),
    },
    {
      label: 'Orquesta',
      icon: 'M6 3c-2 0-2.5.5-2.5 2v14c0 1.5.5 2 2.5 2M8 5h13M8 9h13M8 15h13M8 19h13M8 5v14',
      keys: 'Mayús + O',
      checked: store.orchestra,
      disabled: store.tracks.length < 2 && !store.orchestra,
      run: () => session.setOrchestra(!store.orchestra),
    },
    null,
    {
      label: 'Mástil',
      icon: 'M2 5h20v14H2zM8 5v14M16 5v14M2 9.5h20M2 14.5h20',
      keys: plain('F'),
      checked: store.neck,
      run: () => view.toggleBoard('neck'),
    },
    {
      label: 'Teclado',
      icon: 'M3 5h18v14H3zM9 5v14M15 5v14M7.5 5v7h3V5M13.5 5v7h3V5',
      keys: plain('K'),
      checked: store.keyboard,
      run: () => view.toggleBoard('keyboard'),
    },
    {
      label: 'Acorde que suena',
      icon: 'M4 4h16M4 4v17M12 4v17M20 4v17M4 12.5h16',
      keys: plain('A'),
      checked: store.chord,
      run: () => session.toggleChord(),
    },
    null,
    {
      label: 'Panel de pistas y sonido',
      icon: 'M2 4h20v16H2zM9 4v16',
      checked: store.sidebar,
      run: () => set({ sidebar: !store.sidebar }),
    },
    {
      label: 'Mapa de la canción',
      icon: 'M3 6h6M12 6h9M3 12h10M17 12h4M3 18h4M10 18h8',
      keys: plain('G'),
      checked: store.map,
      run: () => set({ map: !store.map }),
    },
    {
      label: 'Todo en una línea',
      icon: 'M2 12h20M18 8l4 4-4 4',
      checked: store.singleLine,
      run: () => set({ singleLine: !store.singleLine }),
    },
    {
      label: 'Signos de repetir compases',
      icon: 'M18 4 6 20M7 8h.01M17 16h.01',
      checked: store.repeatSigns,
      run: () => set({ repeatSigns: !store.repeatSigns }),
    },
    null,
    {
      label: 'Acercar la hoja',
      icon: `${ZOOM}M10.5 7.5v6`,
      disabled: store.sheetZoom >= MAX_ZOOM,
      run: () => zoom(1),
    },
    {
      label: 'Alejar la hoja',
      icon: ZOOM,
      disabled: store.sheetZoom <= MIN_ZOOM,
      run: () => zoom(-1),
    },
    {
      label: 'Pantalla completa',
      icon: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
      keys: 'Mayús + F',
      checked: store.fullScreen,
      run: () => void session.setFullScreen(!store.fullScreen),
    },
  ]);

  const playback = computed<(MenuItem | null)[]>(() => {
    const disabled = !store.ready;
    const sections = store.info?.sections.length ?? 0;
    const noSections = {
      disabled: disabled || !sections,
      title: sections ? undefined : 'Esta canción no tiene secciones',
    };
    return [
      {
        label: store.playing ? 'Pausar' : 'Reproducir',
        icon: store.playing ? 'M8 5v14M16 5v14' : 'M7 4.5v15l12-7.5z',
        keys: 'Espacio',
        disabled,
        run: () => session.togglePlay(),
      },
      {
        label: 'Reproducir desde el inicio',
        icon: 'M5 5v14M9 5.5v13l10.5-6.5z',
        keys: 'Mayús + Espacio',
        disabled,
        run: () => session.playFromStart(),
      },
      {
        label: 'Detener',
        icon: 'M6 6h12v12H6z',
        disabled,
        run: () => session.stopPlayback(),
      },
      null,
      {
        label: 'Compás anterior',
        icon: 'M19 6v12l-8-6zM11 6v12l-8-6z',
        keys: 'Ctrl + ←',
        disabled,
        run: () => session.step(-1, true),
      },
      {
        label: 'Compás siguiente',
        icon: 'M5 6v12l8-6zM13 6v12l8-6z',
        keys: 'Ctrl + →',
        disabled,
        run: () => session.step(1, true),
      },
      {
        label: 'Sección anterior',
        icon: 'M14 5l-7 7 7 7M20 5v14',
        keys: 'Alt + Mayús + ←',
        ...noSections,
        run: () => session.stepSection(-1),
      },
      {
        label: 'Sección siguiente',
        icon: 'm10 5 7 7-7 7M4 5v14',
        keys: 'Alt + Mayús + →',
        ...noSections,
        run: () => session.stepSection(1),
      },
      null,
      {
        label: 'Bucle',
        icon: 'M3 11V9a4 4 0 0 1 4-4h12m-3-3 3 3-3 3M21 13v2a4 4 0 0 1-4 4H5m3 3-3-3 3-3',
        keys: plain('L'),
        checked: store.loopOn,
        run: () => session.toggleLoop(),
      },
      {
        label: 'Más rápido',
        icon: 'M12 5v14M5 12h14',
        keys: speedKey('+'),
        run: () => session.nudgeSpeed(1),
      },
      {
        label: 'Más lento',
        icon: 'M5 12h14',
        keys: speedKey('−'),
        run: () => session.nudgeSpeed(-1),
      },
      {
        label: 'Velocidad original',
        icon: 'M4 4v5h5M4.5 9A8 8 0 1 1 4 13',
        keys: speedKey('0'),
        disabled: store.speed === 1,
        run: () => session.setSpeed(1),
      },
    ];
  });

  const tools = computed<(MenuItem | null)[]>(() => [
    {
      label: 'Afinador',
      icon: 'M8 3v7a4 4 0 0 0 8 0V3M12 14v7',
      keys: plain('T'),
      run: () => session.openTuner(),
    },
    {
      label: 'Escalas y buscador',
      icon: 'M2 20h5v-5h5v-5h5V5h5',
      keys: plain('E'),
      // El panel es el de su botón, y se abre bajo él.
      run: () => document.querySelector<HTMLElement>('[data-shortcut=scale]')?.click(),
    },
    null,
    {
      label: 'Metrónomo',
      icon: 'M8.5 3h7L19 21H5zM6 16h12M12 16l5-10',
      keys: plain('N'),
      checked: store.metronome,
      run: () => set({ metronome: !store.metronome }),
    },
    {
      label: 'Cuenta previa',
      icon: 'M4 12h.01M9 12h.01M14 12h7m-3-3 3 3-3 3',
      keys: plain('C'),
      checked: store.countIn,
      disabled: store.recording !== null,
      title: store.recording ? 'Con una grabación no hay cuenta' : undefined,
      run: () => set({ countIn: !store.countIn }),
    },
    {
      label: 'Entrenador de velocidad',
      icon: 'm3 17 6-6 4 4 8-8M15 7h6v6',
      keys: 'Mayús + L',
      checked: store.trainerOn,
      run: () => session.toggleTrainer(),
    },
  ]);

  const help: (MenuItem | null)[] = [
    {
      label: 'Atajos de teclado',
      icon: 'M2 6h20v12H2zM6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10',
      keys: '?',
      run: emit.help,
    },
    {
      label: 'Acerca de GP Reader',
      icon: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
      run: emit.about,
    },
  ];

  return { edition, sheet, playback, tools, help };
}
