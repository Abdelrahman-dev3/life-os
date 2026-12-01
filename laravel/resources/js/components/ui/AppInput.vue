<script setup>
import { onMounted, ref } from 'vue';

const model = defineModel({ type: [String, Number], default: '' });
const props = defineProps({ focus: Boolean });
const input = ref(null);

onMounted(() => { if (props.focus) input.value.focus(); });
</script>

<template>
    <input ref="input" v-model="model" class="h-9 w-full min-w-0 rounded-md border border-input bg-transparent px-3 py-1 text-base shadow-xs outline-none transition-[color,box-shadow] focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm">
</template>
