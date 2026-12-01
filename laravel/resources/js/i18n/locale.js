import { computed, ref, watchEffect } from 'vue';
import { translations } from './translations';
import { extraTranslations } from './extra';
import { storage } from '@/lib/storage';

const STORAGE_KEY = 'life-os-locale';
const dictionary = { ...translations, ...extraTranslations };

export const locale = ref(storage.get(STORAGE_KEY) === 'en' ? 'en' : 'ar');
export const dir = computed(() => (locale.value === 'ar' ? 'rtl' : 'ltr'));

export function setLocale(next) {
    storage.set(STORAGE_KEY, next);
    locale.value = next;
}

/** Arabic is the source language; surrounding whitespace is kept. */
export function t(text) {
    if (locale.value === 'ar' || typeof text !== 'string') return text;
    const key = text.trim();
    const found = dictionary[key];

    return found ? text.replace(key, () => found) : text;
}

const tag = () => (locale.value === 'ar' ? 'ar-SA' : 'en-US');

export const formatDate = (value, options = { month: 'short', day: 'numeric' }) => (value ? new Intl.DateTimeFormat(tag(), options).format(new Date(value)) : '—');
export const formatMoney = cents => new Intl.NumberFormat(tag(), { style: 'currency', currency: 'SAR' }).format(cents / 100);

watchEffect(() => {
    document.documentElement.lang = locale.value;
    document.documentElement.dir = dir.value;
    document.body.dataset.locale = locale.value;
    document.title = locale.value === 'ar' ? 'LIFE OS — مساحة الحياة الشخصية' : 'LIFE OS — Personal Workspace';
});
