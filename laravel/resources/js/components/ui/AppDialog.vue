<script setup>
import { nextTick, onUnmounted, ref, useId, watch } from 'vue';
import { X } from '@lucide/vue';
import { dir } from '@/i18n/locale';

defineOptions({ inheritAttrs: false });

const open = defineModel('open', { type: Boolean, default: false });
defineProps({ title: { type: String, required: true }, description: { type: String, default: '' } });

const panel = ref(null);
const id = useId();
let opener = null;

const focusable = () => [...(panel.value?.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea') ?? [])];

function onKeydown(event) {
    if (event.key === 'Escape' && !event.isComposing) {
        open.value = false;
    } else if (event.key === 'Tab') {
        const items = focusable();
        const edge = event.shiftKey ? items[0] : items.at(-1);
        if (!panel.value.contains(document.activeElement) || document.activeElement === edge || document.activeElement === panel.value) {
            event.preventDefault();
            (event.shiftKey ? items.at(-1) : items[0])?.focus();
        }
    }
}

function release() {
    document.body.style.overflow = '';
    opener?.focus?.();
    opener = null;
}

watch(open, async isOpen => {
    if (!isOpen) return release();
    opener = document.activeElement;
    document.body.style.overflow = 'hidden';
    await nextTick();
    if (panel.value && !panel.value.contains(document.activeElement)) panel.value.focus();
}, { immediate: true });
onUnmounted(() => { if (open.value) release(); });
</script>

<template>
    <Teleport to="body">
        <Transition name="dialog"><div v-if="open" class="fixed inset-0 z-[70] grid place-items-center overflow-y-auto bg-black/50 p-4" @mousedown.self="open = false" @keydown="onKeydown">
            <div ref="panel" v-bind="$attrs" :dir="dir" role="dialog" aria-modal="true" :aria-labelledby="`${id}-title`" tabindex="-1" class="relative grid w-full gap-4 rounded-lg border bg-background p-6 shadow-lg outline-none sm:max-w-lg">
                <div class="flex flex-col gap-2 text-start">
                    <h2 :id="`${id}-title`" class="flex items-center gap-2 pe-8 text-lg leading-none font-semibold"><slot name="icon" />{{ title }}</h2>
                    <p v-if="description" class="text-sm text-slate-500 dark:text-slate-400">{{ description }}</p>
                </div>
                <slot />
                <button type="button" class="absolute end-4 top-4 cursor-pointer opacity-70 hover:opacity-100" aria-label="إغلاق" @click="open = false"><X :size="16" /></button>
            </div>
        </div></Transition>
    </Teleport>
</template>
