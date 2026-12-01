<script setup>
import { CalendarDays, ListFilter, RotateCcw, Search, SlidersHorizontal } from '@lucide/vue';

const filters = defineModel({ type: Object, required: true });
const search = defineModel('search', { type: String, default: undefined });
defineProps({
    includeAmount: Boolean,
    statusOptions: { type: Array, default: () => [{ value: 'planned', label: 'مخطط' }, { value: 'active', label: 'نشط' }, { value: 'completed', label: 'مكتمل' }, { value: 'archived', label: 'مؤرشف' }] },
});
defineEmits(['reset']);

const set = (key, event) => { filters.value = { ...filters.value, [key]: event.target.value }; };
const periods = { all: 'كل الفترات', today: 'اليوم', week: 'آخر 7 أيام', month: 'هذا الشهر', quarter: 'هذا الربع', year: 'هذه السنة', custom: 'فترة مخصصة' };
const priorities = { all: 'كل الأولويات', high: 'مرتفعة', medium: 'متوسطة', low: 'منخفضة' };
const sorts = { updated_desc: 'الأحدث أولًا', date_asc: 'الأقدم أولًا', progress_desc: 'الأعلى تقدمًا', progress_asc: 'الأقل تقدمًا', priority_desc: 'الأولوية الأعلى', title_asc: 'العنوان أبجديًا' };
const amountSorts = { amount_desc: 'القيمة الأعلى', amount_asc: 'القيمة الأقل' };
</script>

<template>
    <div class="record-controls">
        <div class="record-controls-main">
            <span class="record-controls-label"><ListFilter :size="15" /> تصفية وفرز</span>
            <label v-if="search !== undefined" class="record-control-search"><Search :size="14" /><input v-model="search" placeholder="بحث في السجلات..."></label>
            <select aria-label="الفترة الزمنية" :value="filters.period" @change="set('period', $event)"><option v-for="(label, value) in periods" :key="value" :value="value">{{ $t(label) }}</option></select>
            <select aria-label="الحالة" :value="filters.status" @change="set('status', $event)"><option value="all">كل الحالات</option><option v-for="option in statusOptions" :key="option.value" :value="option.value">{{ $t(option.label) }}</option></select>
            <select aria-label="الأولوية" :value="filters.priority" @change="set('priority', $event)"><option v-for="(label, value) in priorities" :key="value" :value="value">{{ $t(label) }}</option></select>
            <slot />
        </div>
        <div class="record-controls-sort"><span><SlidersHorizontal :size="14" /> فرز</span><select aria-label="ترتيب السجلات" :value="filters.sort" @change="set('sort', $event)"><option v-for="(label, value) in includeAmount ? { ...sorts, ...amountSorts } : sorts" :key="value" :value="value">{{ $t(label) }}</option></select><button class="record-reset" title="إعادة الضبط" @click="$emit('reset')"><RotateCcw :size="14" /><span>إعادة</span></button></div>
        <div v-if="filters.period === 'custom'" class="record-date-range"><CalendarDays :size="15" /><label>من<input type="date" :value="filters.from" @input="set('from', $event)"></label><label>إلى<input type="date" :value="filters.to" @input="set('to', $event)"></label></div>
    </div>
</template>
