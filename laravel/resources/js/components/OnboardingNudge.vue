<script setup>
import { CircleCheck, Sparkles, X } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { usePreferences } from '@/composables/usePreferences';

const { preferences, update, track } = usePreferences();
function complete() {
    update.mutate({ onboardingCompleted: true });
    void track('onboarding_completed');
}
</script>

<template>
    <section v-if="preferences.data && !preferences.data.onboardingCompletedAt" class="onboarding-nudge">
        <div class="onboarding-icon"><Sparkles :size="18" /></div>
        <div><span>خطوة البداية</span><h2>اجعل LIFE OS مفيدًا لك خلال دقائق</h2><p>ابدأ بمهمة واحدة، ثم أضف هدفًا صغيرًا. تظل سجلاتك الشخصية خاصة بحسابك.</p><div class="onboarding-actions"><AppButton to="/tasks" size="sm">إضافة أول مهمة</AppButton><AppButton to="/plan" size="sm" variant="outline">تحديد هدف أسبوعي</AppButton><button @click="complete">أتممت الإعداد <CircleCheck :size="14" /></button></div></div>
        <button class="onboarding-dismiss" aria-label="إغلاق" @click="complete"><X :size="16" /></button>
    </section>
</template>
