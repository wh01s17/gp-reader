<script setup lang="ts">
import { onBeforeUnmount, useTemplateRef } from 'vue';
import AppDialog from '../../ui/AppDialog.vue';
import AppLogo from '../../ui/AppLogo.vue';
import { VibratingString } from '../../ui/VibratingString';

const REPO = 'https://github.com/wh01s17/gp-reader';
const version = __APP_VERSION__;
const credits = [
  ['Notación y reproducción', 'alphaTab', 'https://alphatab.net/', 'MPL 2.0'],
  [
    'Sonido de los instrumentos',
    'GeneralUser GS',
    'https://schristiancollins.com/generaluser.php',
    'Licencia propia',
  ],
  ['Símbolos musicales', 'Bravura', 'https://github.com/steinbergmedia/bravura', 'OFL 1.1'],
  ['Símbolos musicales', 'Leland', 'https://github.com/MuseScoreFonts/Leland', 'OFL 1.1'],
  ['Símbolos y letra a mano', 'Petaluma', 'https://github.com/steinbergmedia/petaluma', 'OFL 1.1'],
  [
    'Símbolos a mano',
    'MuseJazz',
    'https://github.com/musescore/MuseScore/tree/master/fonts/musejazz',
    'OFL 1.1',
  ],
  ['Letra', 'Sofia Sans', 'https://github.com/lettersoup/Sofia-Sans', 'OFL 1.1'],
  [
    'Colores',
    'Tokyo Night y otras paletas',
    'https://github.com/tokyo-night/tokyo-night-vscode-theme',
    'MIT',
  ],
  ['Animaciones', 'GSAP', 'https://gsap.com/', 'Licencia propia'],
  ['Interfaz', 'Vue', 'https://vuejs.org/', 'MIT'],
] as const;

const dialog = useTemplateRef<InstanceType<typeof AppDialog>>('dialog');
const drawing = useTemplateRef<SVGSVGElement>('drawing');
const line = useTemplateRef<SVGPathElement>('line');
let string: VibratingString | null = null;

function pluck(at: number) {
  if (!line.value) return;
  string ??= new VibratingString([line.value], () => ({
    from: 0,
    to: drawing.value?.clientWidth ?? 0,
    y: 16,
  }));
  string.release(at, 11, 0.07);
}
const onPointer = (event: PointerEvent) => pluck(event.offsetX);
const onShown = () => pluck((drawing.value?.clientWidth ?? 0) * 0.3);

defineExpose({ show: () => dialog.value?.show() });
onBeforeUnmount(() => string?.dispose());
</script>

<template>
  <AppDialog ref="dialog" title="Acerca de GP Reader" width="40rem" @shown="onShown">
    <div class="intro">
    <AppLogo class="mark" />
    <p>
      Practica y escribe tablaturas y partituras en el navegador. Gratis y open source, con licencia MIT.
    </p>
    </div>
    <svg ref="drawing" class="wire" aria-hidden="true" @pointerenter="onPointer" @pointerdown="onPointer">
      <path ref="line" />
    </svg>
    <section>
      <h3 class="topic">Tus archivos</h3>
      <p>
        Se leen y se guardan solo en este navegador. No hay cuentas ni seguimiento. Si borras los datos del sitio, se
        borran también las canciones recientes y lo que hayas escrito: conserva tus originales y descarga tus canciones
        como .gp.
      </p>
    </section>
    <section>
      <h3 class="topic">Hecho con</h3>
      <table class="credits">
        <thead class="hidden">
          <tr><th>Uso</th><th>Proyecto</th><th>Licencia</th></tr>
        </thead>
        <tbody>
          <tr v-for="[use, name, url, license] in credits" :key="name">
            <td class="use">{{ use }}</td>
            <td><a :href="url" target="_blank" rel="noopener">{{ name }}</a></td>
            <td class="license">{{ license }}</td>
          </tr>
        </tbody>
      </table>
    </section>
    <section class="end">
      <p class="links">
        <a :href="REPO" target="_blank" rel="noopener">Código en GitHub</a>
        <a :href="`${REPO}/issues`" target="_blank" rel="noopener">Informar un problema</a>
        <span class="version">Versión {{ version }}</span>
      </p>
      <p class="legal">Este proyecto no tiene relación con Guitar Pro ni con Arobas Music.</p>
    </section>
  </AppDialog>
</template>

<style scoped>
.intro {
  display: flex;
  align-items: center;
  gap: 1rem;
}

.mark {
  flex: none;
  width: 3.25rem;
}

.wire {
  display: block;
  width: 100%;
  height: 2rem;
  margin: 0.75rem 0;
}

.wire path {
  fill: none;
  stroke: var(--line);
  stroke-width: 2;
  pointer-events: none;
}

.topic {
  margin: 0 0 0.25rem;
  font-size: 1rem;
}

section + section {
  margin-top: 1.5rem;
}

.credits {
  width: 100%;
  border-spacing: 0;
}

.credits td {
  padding: 0.2rem 1rem 0.2rem 0;
}

.use,
.license,
.legal,
.version {
  color: var(--text-dim);
}

.credits .license {
  padding-right: 0;
  text-align: right;
}

.hidden {
  position: absolute;
  overflow: hidden;
  width: 1px;
  height: 1px;
  clip-path: inset(50%);
}

.links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 1.5rem;
}

.version {
  margin-left: auto;
}

.legal {
  margin-top: 0.5rem;
  font-size: var(--small);
}

a {
  color: var(--text);
  text-underline-offset: 0.2em;
}
</style>
