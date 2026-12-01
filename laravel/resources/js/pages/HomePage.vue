<script setup>
import { computed } from 'vue';
import { ChevronLeft, Flame, ListTodo, Moon, PenLine, Sparkles, SquareCheck, Trophy } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import WeeklyReviewCard from '@/components/WeeklyReviewCard.vue';
import { t } from '@/i18n/locale';
import { isAuthenticated, startLogin, user } from '@/lib/auth';
import { LIFE_MODULES } from '@/lib/lifeModules';
import { moduleIcons } from '@/lib/moduleIcons';
import { useQuery } from '@/lib/query';

const summary = useQuery('/life/summary', isAuthenticated);
const dashboard = useQuery('/dashboard', isAuthenticated);
const tasks = computed(() => dashboard.data?.tasks ?? []);
const doneCount = computed(() => tasks.value.filter(task => task.completed).length);
const taskProgress = computed(() => (tasks.value.length ? Math.round((doneCount.value / tasks.value.length) * 100) : 0));
const totals = computed(() => Object.values(summary.data ?? {}).reduce((sum, item) => ({ count: sum.count + item.count, completed: sum.completed + item.completed, progress: sum.progress + item.totalProgress }), { count: 0, completed: 0, progress: 0 }));
const lifeScore = computed(() => (totals.value.count ? Math.round(totals.value.progress / totals.value.count) : 0));
const stats = computed(() => [
    { icon: Sparkles, value: lifeScore.value, label: 'مؤشر الحياة', detail: 'تقدمك الكلي', tone: 'blue' },
    { icon: SquareCheck, value: doneCount.value, label: 'مهام مكتملة', detail: `${t('من')} ${tasks.value.length} ${t('مهام حديثة')}`, tone: 'green' },
    { icon: Flame, value: totals.value.count, label: 'سجلات شخصية', detail: 'ضمن كل مساحاتك', tone: 'amber' },
    { icon: Trophy, value: totals.value.completed, label: 'إنجازات مسجلة', detail: 'محطات مكتملة', tone: 'purple' },
]);
const modules = computed(() => LIFE_MODULES.map(module => {
    const item = summary.data?.[module.key];

    return { ...module, progress: item?.count ? Math.round(item.totalProgress / item.count) : 0 };
}));
</script>

<template>
    <div class="home-page">
        <section class="welcome"><span class="page-kicker"><Sparkles :size="14" /> نظام إدارة حياة ذكي</span><h1>مرحبًا بك في <span>LIFE OS</span></h1><p v-if="user">{{ user.name }}، هذه مساحتك لتدير تفاصيل يومك وأهدافك الكبيرة.</p><p v-else>نظامك الشخصي لإدارة كل جانب من حياتك — من المهام اليومية إلى الأهداف الكبيرة.</p><AppButton v-if="!isAuthenticated" class="welcome-cta" @click="startLogin">أنشئ مساحتك الخاصة <ChevronLeft :size="15" /></AppButton></section>
        <section class="hero-stats"><article v-for="stat in stats" :key="stat.label" class="hero-stat" :class="stat.tone"><span><component :is="stat.icon" :size="17" /></span><div><small>{{ $t(stat.label) }}</small><strong><CountUp :value="stat.value" /></strong><p>{{ $t(stat.detail) }}</p></div></article></section>
        <WeeklyReviewCard v-if="isAuthenticated && dashboard.data" :completed-tasks="doneCount" :total-tasks="tasks.length" />
        <section class="home-section-head"><div><h2>مساحاتي</h2><p>اختر المساحة التي تريد إدارتها اليوم.</p></div><span>{{ LIFE_MODULES.length + 1 }} مساحة</span></section>
        <section class="modules-grid">
            <RouterLink to="/tasks" class="module-tile tasks"><span class="tile-icon"><ListTodo :size="21" /></span><h3>مهامي</h3><p>إدارة الأفعال اليومية</p><div><span>التقدم</span><b>{{ taskProgress }}%</b></div><div class="progress-track"><span :style="{ width: `${taskProgress}%` }" /></div></RouterLink>
            <RouterLink v-for="module in modules" :key="module.key" :to="module.path" class="module-tile" :class="module.accent"><span class="tile-icon"><component :is="moduleIcons[module.key]" :size="21" /></span><h3>{{ $t(module.label) }}</h3><p>{{ $t(module.description) }}</p><div><span>التقدم</span><b><CountUp :value="`${module.progress}%`" /></b></div><div class="progress-track"><span :style="{ width: `${module.progress}%` }" /></div></RouterLink>
        </section>
        <section class="quick-section">
            <div class="home-section-head"><div><h2>إجراءات سريعة</h2><p>ابدأ يومك بخطوة واحدة واضحة.</p></div></div>
            <div class="quick-grid">
                <RouterLink to="/tasks"><span class="quick-icon"><ListTodo :size="19" /></span><div><strong>مهام اليوم</strong><small v-if="tasks.length">{{ tasks.length - doneCount }} مهام تحتاج انتباهك</small><small v-else>أضف أول أولوية لليوم</small></div><ChevronLeft :size="16" /></RouterLink>
                <RouterLink to="/religion"><span class="quick-icon amber"><Moon :size="19" /></span><div><strong>متابعة روحية</strong><small>سجّل ما ترغب به بخصوصية</small></div><ChevronLeft :size="16" /></RouterLink>
                <RouterLink to="/journal"><span class="quick-icon pink"><PenLine :size="19" /></span><div><strong>اكتب يومياتك</strong><small>دوّن فكرة أو لحظة امتنان</small></div><ChevronLeft :size="16" /></RouterLink>
            </div>
        </section>
        <section class="home-quote"><span>“</span><blockquote>النجاح هو مجموع الجهود الصغيرة المتكررة يومًا بعد يوم.</blockquote><p>— روبرت كولير</p></section>
    </div>
</template>
