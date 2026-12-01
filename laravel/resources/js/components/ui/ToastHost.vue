<script setup>
import { CircleAlert, CircleCheck, Info } from '@lucide/vue';
import { toasts } from '@/lib/toast';

const icons = { success: CircleCheck, error: CircleAlert, message: Info };
</script>

<template>
    <TransitionGroup name="toast" tag="div" class="toast-host" role="status" aria-live="polite">
        <div v-for="item in toasts" :key="item.id" class="toast" :class="item.kind">
            <component :is="icons[item.kind]" :size="16" />
            <div><b>{{ $t(item.title) }}</b><small v-if="item.description">{{ $t(item.description) }}</small></div>
        </div>
    </TransitionGroup>
</template>
