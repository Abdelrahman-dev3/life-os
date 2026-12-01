<script setup>
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import { ChartColumn, ChevronLeft, CreditCard, House, ListTodo, Search, UserRound, UsersRound } from '@lucide/vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { t } from '@/i18n/locale';
import { LIFE_MODULES } from '@/lib/lifeModules';
import { moduleIcons } from '@/lib/moduleIcons';

const open = defineModel('open', { type: Boolean, default: false });
const router = useRouter();
const query = ref('');

const routes = [
    { path: '/app', label: 'لوحة القيادة', icon: House, keywords: 'dashboard home' },
    { path: '/analytics', label: 'التحليلات', icon: ChartColumn, keywords: 'analytics insights' },
    { path: '/tasks', label: 'مهامي', icon: ListTodo, keywords: 'tasks todo' },
    { path: '/team', label: 'فريقي', icon: UsersRound, keywords: 'team members' },
    { path: '/billing', label: 'الاشتراك والباقات', icon: CreditCard, keywords: 'billing plans subscription' },
    { path: '/profile', label: 'ملفي الشخصي', icon: UserRound, keywords: 'profile account' },
    ...LIFE_MODULES.map(module => ({ path: module.path, label: module.label, icon: moduleIcons[module.key], keywords: module.key })),
];
const matches = computed(() => {
    const needle = query.value.trim().toLowerCase();

    return routes.filter(route => !needle || `${route.label} ${t(route.label)} ${route.keywords}`.toLowerCase().includes(needle));
});

watch(open, () => { query.value = ''; });

function select(path) {
    open.value = false;
    void router.push(path);
}
</script>

<template>
    <AppDialog v-model:open="open" class="life-search-dialog" title="البحث في LIFE OS" description="انتقل مباشرة إلى أي مساحة في LIFE OS">
        <template #icon><Search :size="18" class="text-indigo-600 dark:text-indigo-300" /></template>
        <AppInput v-model="query" focus placeholder="ابحث عن صفحة أو مساحة..." aria-label="البحث في LIFE OS" @keydown.enter="matches[0] && select(matches[0].path)" />
        <div class="life-search-results">
            <section v-if="matches.length"><span class="life-search-group-title">الصفحات والمساحات</span><button v-for="route in matches" :key="route.path" @click="select(route.path)"><component :is="route.icon" :size="16" /><span>{{ $t(route.label) }}</span><ChevronLeft :size="15" /></button></section>
            <p v-else class="life-search-empty">لا توجد نتائج مطابقة</p>
        </div>
    </AppDialog>
</template>
