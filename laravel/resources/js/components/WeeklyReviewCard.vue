<script setup>
import { computed } from 'vue';
import { ArrowLeft, CalendarCheck2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { usePreferences } from '@/composables/usePreferences';

const props = defineProps({ completedTasks: { type: Number, required: true }, totalTasks: { type: Number, required: true } });
const { preferences, update, track } = usePreferences();
const WEEK = 7 * 24 * 60 * 60 * 1000;
const isVisible = computed(() => {
    if (!preferences.data) return false;
    const dismissedAt = preferences.data.weeklyReviewDismissedAt;

    return !dismissedAt || Date.now() - new Date(dismissedAt).getTime() >= WEEK;
});
const nextStep = computed(() => (props.totalTasks > props.completedTasks ? 'اختر مهمة واحدة تنهي بها أسبوعك بهدوء.' : 'اختر هدفًا صغيرًا يمنح الأسبوع القادم اتجاهًا واضحًا.'));
function dismiss() {
    update.mutate({ weeklyReviewDismissed: true });
    void track('weekly_review_completed');
}
</script>

<template>
    <section v-if="isVisible" class="weekly-review">
        <div class="weekly-review-icon"><CalendarCheck2 :size="19" /></div>
        <div><span>مراجعة الأسبوع</span><h2>لحظة قصيرة لرؤية ما تقدّم</h2><p>أنجزت {{ completedTasks }} من {{ totalTasks }} من المهام الحديثة. {{ $t(nextStep) }}</p><div><AppButton to="/tasks" size="sm">مراجعة مهامي <ArrowLeft :size="14" /></AppButton><AppButton to="/plan" size="sm" variant="outline">تحديد خطوة الأسبوع القادم</AppButton></div></div>
        <button aria-label="إنهاء مراجعة الأسبوع" @click="dismiss">تمت المراجعة</button>
    </section>
</template>
