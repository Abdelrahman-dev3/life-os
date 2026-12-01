<script setup>
import { Moon, Sun } from '@lucide/vue';
import AppearanceControls from '@/components/AppearanceControls.vue';
import { usePopover } from '@/composables/usePopover';
import { isDark } from '@/lib/appearance';

const { root, isOpen } = usePopover();
</script>

<template>
    <div ref="root" class="appearance-wrap">
        <button type="button" class="life-icon-button" aria-label="المظهر وحجم الخط" title="المظهر وحجم الخط" :aria-expanded="isOpen" @click="isOpen = !isOpen"><component :is="isDark ? Moon : Sun" :size="17" /></button>
        <Transition name="pop"><div v-if="isOpen" class="appearance-menu"><AppearanceControls /></div></Transition>
    </div>
</template>
