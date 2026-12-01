<script setup>
import { locale, setLocale } from '@/i18n/locale';
</script>

<template>
    <div class="language-switcher compact" role="group" aria-label="Language selection">
        <button v-for="item in ['ar', 'en']" :key="item" type="button" :class="{ active: locale === item }" :aria-pressed="locale === item" @click="setLocale(item)">{{ item.toUpperCase() }}</button>
    </div>
</template>
