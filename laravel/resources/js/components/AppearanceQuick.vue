<script setup>
import { Monitor, Moon, Sun } from '@lucide/vue';
import { fontSize, theme } from '@/lib/appearance';

const sizes = [{ value: 'sm', label: 'صغير' }, { value: 'md', label: 'متوسط' }, { value: 'lg', label: 'كبير' }];
const themes = [{ value: 'light', label: 'فاتح', icon: Sun }, { value: 'dark', label: 'داكن', icon: Moon }, { value: 'system', label: 'تلقائي', icon: Monitor }];
const indexOf = (items, value) => items.findIndex(item => item.value === value);
</script>

<template>
    <div class="appearance-quick">
        <div class="quick-row"><span>حجم الخط</span><div class="quick-segment" role="group" aria-label="حجم الخط" :style="{ '--index': indexOf(sizes, fontSize) }"><button v-for="item in sizes" :key="item.value" type="button" :class="{ active: fontSize === item.value }" :aria-pressed="fontSize === item.value" :aria-label="$t(item.label)" :title="$t(item.label)" @click="fontSize = item.value"><b class="appearance-glyph" :class="item.value">أ</b></button></div></div>
        <div class="quick-row"><span>المظهر</span><div class="quick-segment" role="group" aria-label="المظهر" :style="{ '--index': indexOf(themes, theme) }"><button v-for="item in themes" :key="item.value" type="button" :class="{ active: theme === item.value }" :aria-pressed="theme === item.value" :aria-label="$t(item.label)" :title="$t(item.label)" @click="theme = item.value"><component :is="item.icon" :size="15" /></button></div></div>
    </div>
</template>
