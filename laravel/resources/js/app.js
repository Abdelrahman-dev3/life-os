import '@fontsource/ibm-plex-sans-arabic/arabic-400.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-500.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css';
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css';
import '@fontsource/ibm-plex-sans-arabic/latin-400.css';
import '@fontsource/ibm-plex-sans-arabic/latin-500.css';
import '@fontsource/ibm-plex-sans-arabic/latin-600.css';
import '@fontsource/ibm-plex-sans-arabic/latin-700.css';
import { createApp } from 'vue';
import App from './App.vue';
import { t } from './i18n/locale';
import router, { preloadPages } from './router';

const app = createApp(App);
app.config.globalProperties.$t = t;
app.use(router).mount('#app');
if (import.meta.env.PROD) router.isReady().then(preloadPages);
