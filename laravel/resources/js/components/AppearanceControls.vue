<script setup>
import { Monitor, Moon, Sun } from '@lucide/vue';
import { fontSize, theme } from '@/lib/appearance';

const themes = [{ value: 'light', label: 'فاتح', icon: Sun }, { value: 'dark', label: 'داكن', icon: Moon }, { value: 'system', label: 'تلقائي', icon: Monitor }];
const sizes = [{ value: 'sm', label: 'صغير' }, { value: 'md', label: 'متوسط' }, { value: 'lg', label: 'كبير' }];
</script>

<template>
    <div class="appearance-controls">
        <div role="group" aria-label="المظهر"><span class="appearance-label">المظهر</span><div class="appearance-segment"><button v-for="item in themes" :key="item.value" type="button" :class="{ active: theme === item.value }" :aria-pressed="theme === item.value" @click="theme = item.value"><component :is="item.icon" :size="16" /><span>{{ $t(item.label) }}</span></button></div></div>
        <div role="group" aria-label="حجم الخط"><span class="appearance-label">حجم الخط</span><div class="appearance-segment"><button v-for="item in sizes" :key="item.value" type="button" :class="{ active: fontSize === item.value }" :aria-pressed="fontSize === item.value" @click="fontSize = item.value"><b class="appearance-glyph" :class="item.value" aria-hidden="true">أ</b><span>{{ $t(item.label) }}</span></button></div></div>
    </div>
</template>
