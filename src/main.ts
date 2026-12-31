import { createPinia } from 'pinia';
import { createApp } from 'vue';
import App from './app/App.vue';
import './app/theme.css';
import './ui/sheetFonts.css';

createApp(App).use(createPinia()).mount('#app');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Después de cargar, para no competir con la aplicación. Si falla, solo no funciona sin conexión.
  addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {});
  });
}
