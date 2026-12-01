<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { Download, RefreshCw, WifiOff, X } from '@lucide/vue';
import { storage } from '@/lib/storage';

const DISMISSED_KEY = 'life-os-install-dismissed';
const installPrompt = ref(null);
const registration = ref(null);
const isOffline = ref(!navigator.onLine);
const isDismissed = ref(storage.get(DISMISSED_KEY) === '1');
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
const canInstall = computed(() => !isDismissed.value && !isStandalone && (installPrompt.value || isIos));
const canRegister = import.meta.env.PROD && window.isSecureContext && 'serviceWorker' in navigator;
let isUpdating = false;

async function register() {
    const current = await navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' });
    const inspect = () => { if (current.waiting && navigator.serviceWorker.controller) registration.value = current; };
    current.addEventListener('updatefound', () => {
        const worker = current.installing;
        worker?.addEventListener('statechange', () => { if (worker.state === 'installed') inspect(); });
    });
    inspect();
}

const onBeforeInstall = event => { event.preventDefault(); installPrompt.value = event; };
const onInstalled = () => { installPrompt.value = null; };
const onOnline = () => { isOffline.value = false; };
const onOffline = () => { isOffline.value = true; };
// The very first worker also fires controllerchange; reload only for an update the user accepted.
const onControllerChange = () => { if (isUpdating) { isUpdating = false; window.location.reload(); } };

onMounted(() => {
    window.addEventListener('beforeinstallprompt', onBeforeInstall);
    window.addEventListener('appinstalled', onInstalled);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    if (canRegister) {
        navigator.serviceWorker.addEventListener('controllerchange', onControllerChange);
        register().catch(error => console.warn('Service worker registration failed', error));
    } else if (import.meta.env.DEV) {
        navigator.serviceWorker?.getRegistrations().then(items => items.forEach(item => item.unregister()));
    }
});
onUnmounted(() => {
    window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    window.removeEventListener('appinstalled', onInstalled);
    window.removeEventListener('online', onOnline);
    window.removeEventListener('offline', onOffline);
    if (canRegister) navigator.serviceWorker.removeEventListener('controllerchange', onControllerChange);
});

async function install() {
    await installPrompt.value.prompt();
    await installPrompt.value.userChoice;
    installPrompt.value = null;
}
function dismiss() {
    isDismissed.value = true;
    storage.set(DISMISSED_KEY, '1');
}
function update() {
    isUpdating = true;
    registration.value.waiting?.postMessage({ type: 'SKIP_WAITING' });
}
</script>

<template>
    <div v-if="isOffline" class="pwa-banner pwa-offline" role="status"><WifiOff :size="16" /><span>أنت غير متصل. ستبقى الصفحات المخزنة متاحة، وستُزامن تحديثات المهام المؤجلة عند عودة الاتصال.</span></div>
    <div v-else-if="registration" class="pwa-banner" role="status"><RefreshCw :size="16" /><span>يتوفر تحديث جديد لـ LIFE OS.</span><button @click="update">تحديث الآن</button></div>
    <div v-else-if="canInstall" class="pwa-install-card" role="dialog" aria-label="تثبيت LIFE OS كتطبيق">
        <div class="pwa-icon"><span>IO</span></div>
        <div><strong>استخدم LIFE OS كتطبيق</strong><p v-if="installPrompt">ثبّته للوصول السريع وتجربة أكثر تركيزًا.</p><p v-else class="pwa-ios-steps">للتثبيت على iPhone: اضغط مشاركة ثم «إضافة إلى الشاشة الرئيسية».</p></div>
        <button v-if="installPrompt" class="pwa-primary" @click="install"><Download :size="15" /> تثبيت</button>
        <button class="pwa-dismiss" aria-label="إغلاق" @click="dismiss"><X :size="16" /></button>
    </div>
</template>
