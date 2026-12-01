<script setup>
import { computed, ref } from 'vue';
import { CalendarDays, ChartColumn, CircleCheck, FileDown, Filter, FolderKanban, ListChecks, Sparkles, Target, Trophy } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import { isAuthenticated } from '@/lib/auth';
import { LIFE_MODULES } from '@/lib/lifeModules';
import { useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const periods = { all: 'كل الفترة', week: 'آخر 7 أيام', month: 'آخر 30 يومًا', quarter: 'آخر 3 أشهر', year: 'آخر سنة' };
const periodDays = { week: 7, month: 30, quarter: 91, year: 365 };
const statuses = { all: 'كل حالات المهام', pending: 'جديد', in_progress: 'قيد التنفيذ', review: 'المراجعة', completed: 'تم الانتهاء' };
const sorts = { progress_desc: 'الأعلى تقدمًا', progress_asc: 'الأقل تقدمًا', count_desc: 'الأكثر سجلات', recent: 'الأحدث تحديثًا' };
// The PDF font has no Arabic glyphs, so the report is written in English.
const reportLabels = { planning: 'Plans', religion: 'Spiritual', health: 'Health', learning: 'Learning', culture: 'Culture', relationships: 'Relationships', projects: 'Projects', finance: 'Finances', volunteer: 'Volunteering', journal: 'Journal', ideas: 'Ideas', articles: 'Articles', achievements: 'Achievements', legacy: 'My will' };
const reportPeriods = { all: 'All time', week: 'Last 7 days', month: 'Last 30 days', quarter: 'Last 3 months', year: 'Last year' };

const period = ref('all');
const taskStatus = ref('all');
const sort = ref('progress_desc');
const selected = ref([]);

const path = computed(() => {
    const params = new URLSearchParams({ sort: sort.value });
    selected.value.forEach(key => params.append('modules[]', key));
    if (taskStatus.value !== 'all') params.append('taskStatuses[]', taskStatus.value);
    if (periodDays[period.value]) {
        const from = new Date();
        from.setHours(0, 0, 0, 0);
        from.setDate(from.getDate() - periodDays[period.value]);
        params.set('from', from.toISOString());
    }

    return `/analytics?${params}`;
});
const analytics = useQuery(path, isAuthenticated);
const cards = computed(() => {
    const stats = new Map((analytics.data?.modules ?? []).map((item, index) => [item.module, { ...item, index }]));

    return LIFE_MODULES.filter(module => !selected.value.length || selected.value.includes(module.key))
        .map(module => ({ key: module.key, label: module.label, progress: 0, count: 0, completed: 0, index: 99, ...stats.get(module.key) }))
        .sort((a, b) => a.index - b.index);
});
const lifeScore = computed(() => (cards.value.length ? Math.round(cards.value.reduce((sum, card) => sum + card.progress, 0) / cards.value.length) : 0));
const tasks = computed(() => analytics.data?.taskMetrics ?? { total: 0, completed: 0, inProgress: 0, review: 0 });
const plans = computed(() => analytics.data?.planMetrics ?? { total: 0, completed: 0 });
const projects = computed(() => analytics.data?.projectMetrics ?? { total: 0, completed: 0 });

function toggleModule(key) {
    selected.value = selected.value.includes(key) ? selected.value.filter(item => item !== key) : [...selected.value, key];
}
function reset() {
    period.value = 'all';
    taskStatus.value = 'all';
    sort.value = 'progress_desc';
    selected.value = [];
}
async function exportPdf() {
    if (!analytics.data) return toast.message(isAuthenticated.value ? 'انتظر حتى تكتمل التحليلات.' : 'سجّل الدخول أولًا لتصدير تحليلاتك الخاصة.');
    const { jsPDF } = await import('jspdf');
    const report = new jsPDF({ unit: 'pt', format: 'a4' });
    let y = 52;
    const line = (text, { size = 9, bold = false, gap = 16 } = {}) => {
        if (y > 780) { report.addPage(); y = 48; }
        report.setFont('helvetica', bold ? 'bold' : 'normal').setFontSize(size).text(text, 42, y);
        y += gap;
    };
    report.setProperties({ title: 'LIFE OS Analytics Report', author: 'LIFE OS' });
    line('LIFE OS Analytics Report', { size: 20, bold: true, gap: 22 });
    line(`Generated: ${new Date().toLocaleString('en-GB')}`);
    line(`Period: ${reportPeriods[period.value]}`);
    line(`Life score: ${lifeScore.value}/100`, { gap: 28 });
    line('Life areas', { size: 12, bold: true, gap: 18 });
    cards.value.forEach(card => line(`${reportLabels[card.key]}  |  Progress: ${card.progress}%  |  Completed: ${card.completed}/${card.count}`));
    y += 10;
    line('Execution summary', { size: 12, bold: true, gap: 18 });
    line(`Tasks: ${tasks.value.completed}/${tasks.value.total} completed, ${tasks.value.inProgress} in progress, ${tasks.value.review} in review`);
    line(`Plans: ${plans.value.total} total, ${plans.value.completed} completed`);
    line(`Projects: ${projects.value.total} total, ${projects.value.completed} completed`);
    report.save(`life-os-analytics-${new Date().toISOString().slice(0, 10)}.pdf`);
    toast.success('تم إنشاء تقرير PDF وتنزيله.');
}
</script>

<template>
    <div class="analytics-page">
        <section class="page-heading analytics-heading"><div><span class="page-kicker"><ChartColumn :size="14" /> تحليلات LIFE OS</span><h1>لوحة التقدم المتكاملة</h1><p>عرض واحد لمؤشرات جميع مجالات حياتك، من بياناتك الشخصية فقط.</p></div><AppButton class="analytics-export" @click="exportPdf"><FileDown :size="15" /> حفظ تقرير PDF</AppButton></section>
        <section class="analytics-filter-panel">
            <div class="analytics-filter-head"><div><Filter :size="16" /><strong>الفلاتر والتحكم</strong><small>تُطبق على السجلات والمهام ضمن حسابك فقط.</small></div><button @click="reset">إعادة ضبط</button></div>
            <div class="analytics-filter-grid">
                <label><span><CalendarDays :size="13" /> الفترة</span><select v-model="period"><option v-for="(label, key) in periods" :key="key" :value="key">{{ $t(label) }}</option></select></label>
                <label><span><ListChecks :size="13" /> حالة المهمة</span><select v-model="taskStatus"><option v-for="(label, key) in statuses" :key="key" :value="key">{{ $t(label) }}</option></select></label>
                <label><span><ChartColumn :size="13" /> الفرز</span><select v-model="sort"><option v-for="(label, key) in sorts" :key="key" :value="key">{{ $t(label) }}</option></select></label>
            </div>
            <div class="analytics-module-filter"><span>المجالات والأقسام</span><div><button v-for="module in LIFE_MODULES" :key="module.key" :class="{ active: selected.includes(module.key) }" @click="toggleModule(module.key)">{{ $t(module.label) }}</button></div></div>
        </section>
        <SkeletonCards v-if="analytics.isLoading" label="جارِ تجهيز تحليلاتك..." />
        <div v-else-if="analytics.isError" class="module-empty"><h3>تعذر تحميل التحليلات</h3><p>تحقق من الاتصال ثم أعد المحاولة.</p><AppButton @click="analytics.refetch()">إعادة المحاولة</AppButton></div>
        <template v-else>
            <section class="analytics-score"><div class="score-orbit"><span><CountUp :value="lifeScore" /></span><small>/ 100</small></div><div><span class="page-kicker"><Sparkles :size="14" /> مؤشر الحياة</span><h2>{{ $t(lifeScore ? 'إيقاعك يتشكل بوضوح' : 'ابدأ بسجل صغير ليظهر إيقاعك') }}</h2><p>مبني على تقدم السجلات المطابقة للفلاتر الحالية: {{ $t(periods[period]) }}.</p></div><Target :size="42" class="analytics-mark" /></section>
            <section class="analytics-area-grid analytics-all-areas"><article v-for="card in cards" :key="card.key" class="analytics-area"><div><span>{{ $t(card.label) }}</span><b><CountUp :value="card.progress" /></b></div><div class="progress-track"><span :style="{ width: `${card.progress}%` }" /></div><small>{{ card.completed }} مكتمل من {{ card.count }} سجلات</small></article></section>
            <section class="analytics-lower analytics-kpis">
                <article class="analytics-panel"><div class="panel-title"><div><span class="page-kicker"><CircleCheck :size="13" /> أداء التنفيذ</span><h2>المهام</h2></div><span class="panel-icon"><Trophy :size="18" /></span></div><div class="task-number"><b><CountUp :value="tasks.completed" /></b><span>من {{ tasks.total }} مهام ضمن الفلاتر</span></div><div class="progress-track large"><span :style="{ width: `${tasks.total ? (tasks.completed / tasks.total) * 100 : 0}%` }" /></div><div class="analytics-kpi-meta"><span>{{ tasks.inProgress }} قيد التنفيذ</span><span>{{ tasks.review }} للمراجعة</span></div></article>
                <article class="analytics-panel"><div class="panel-title"><div><span class="page-kicker"><Target :size="13" /> التخطيط</span><h2>الخطط</h2></div><span class="panel-icon"><Target :size="18" /></span></div><div class="task-number"><b><CountUp :value="plans.total" /></b><span>{{ plans.completed }} خطط مكتملة</span></div><p class="analytics-copy">أنشئ خططًا أسبوعية أو طويلة المدى لتظهر مؤشرات المتابعة هنا.</p></article>
                <article class="analytics-panel"><div class="panel-title"><div><span class="page-kicker"><FolderKanban :size="13" /> المشاريع</span><h2>المشاريع</h2></div><span class="panel-icon"><FolderKanban :size="18" /></span></div><div class="task-number"><b><CountUp :value="projects.total" /></b><span>{{ projects.completed }} مشاريع منتهية</span></div><p class="analytics-copy">تتضمن المتابعة مهام ومعالم المشروع ضمن مساحة العمل الشخصية.</p></article>
            </section>
        </template>
    </div>
</template>
