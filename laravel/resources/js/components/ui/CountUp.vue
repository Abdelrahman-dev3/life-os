<script setup>
import { computed, onUnmounted, ref, watch } from 'vue';
import { prefersReducedMotion } from '@/lib/motion';

const props = defineProps({ value: { type: [Number, String], required: true } });
const DURATION = 800;

const parts = computed(() => {
    const [, number = '0', suffix = ''] = String(props.value).match(/^(-?\d+)(.*)$/) ?? [];

    return { number: Number(number), suffix };
});
const shown = ref(0);
let frame = 0;

watch(() => parts.value.number, target => {
    cancelAnimationFrame(frame);
    const from = shown.value;
    if (prefersReducedMotion() || document.hidden || from === target) { shown.value = target; return; }
    const startedAt = performance.now();
    const step = now => {
        const progress = Math.min(1, Math.max(0, (now - startedAt) / DURATION));
        shown.value = Math.round(from + (target - from) * (1 - (1 - progress) ** 4));
        if (progress < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
}, { immediate: true });
onUnmounted(() => cancelAnimationFrame(frame));
</script>

<!-- Text only: a wrapper element would pick up the parent card's label styles. -->
<template>{{ shown }}{{ parts.suffix }}</template>
