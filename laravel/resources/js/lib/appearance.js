import { computed, ref, watch } from 'vue';
import { smoothly } from './motion';
import { storage } from './storage';

const THEME_KEY = 'life-os-theme';
const SIZE_KEY = 'life-os-font-size';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');

const pick = (value, allowed, fallback) => (allowed.includes(value) ? value : fallback);

export const theme = ref(pick(storage.get(THEME_KEY), ['light', 'dark', 'system'], 'system'));
export const fontSize = ref(pick(storage.get(SIZE_KEY), ['sm', 'md', 'lg'], 'md'));

const prefersDark = ref(systemDark.matches);
systemDark.addEventListener('change', event => { prefersDark.value = event.matches; });

export const isDark = computed(() => theme.value === 'dark' || (theme.value === 'system' && prefersDark.value));

function apply() {
    document.documentElement.classList.toggle('dark', isDark.value);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', isDark.value ? '#101726' : '#5b45e8');
}

watch(isDark, () => smoothly(apply));
watch(theme, value => storage.set(THEME_KEY, value));
watch(fontSize, value => {
    storage.set(SIZE_KEY, value);
    smoothly(() => { document.documentElement.dataset.fontSize = value; });
});
// Other open tabs follow the same choice.
window.addEventListener('storage', event => {
    if (event.key === THEME_KEY) theme.value = pick(event.newValue, ['light', 'dark', 'system'], 'system');
    if (event.key === SIZE_KEY) fontSize.value = pick(event.newValue, ['sm', 'md', 'lg'], 'md');
});
apply();
document.documentElement.dataset.fontSize = fontSize.value;
