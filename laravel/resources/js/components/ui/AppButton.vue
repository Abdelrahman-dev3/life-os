<script setup>
import { computed } from 'vue';

const props = defineProps({ variant: { type: String, default: 'default' }, size: { type: String, default: 'default' }, to: { type: String, default: null } });

const base = "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0";
const variants = { default: 'bg-primary text-primary-foreground hover:bg-primary/90', outline: 'border bg-transparent shadow-xs hover:bg-slate-100 dark:hover:bg-slate-700/50', ghost: 'hover:bg-slate-100 dark:hover:bg-slate-700/50' };
const sizes = { default: 'h-9 px-4 py-2', sm: 'h-8 gap-1.5 px-3' };
const classes = computed(() => [base, variants[props.variant], sizes[props.size]]);
</script>

<template>
    <RouterLink v-if="to" :to="to" :class="classes"><slot /></RouterLink>
    <button v-else :class="classes"><slot /></button>
</template>
