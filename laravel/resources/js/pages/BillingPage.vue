<script setup>
import { computed, onMounted, ref } from 'vue';
import { Check, CreditCard, Crown, Sparkles, UsersRound } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { planLabels } from '@/lib/labels';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const subscription = useQuery('/subscription', isAuthenticated);
const plans = computed(() => subscription.data?.plans ?? []);
const blockedPlan = ref(null);
const currentPlan = computed(() => subscription.data?.plan ?? 'free');
const currentPlanName = computed(() => plans.value.find(plan => plan.key === currentPlan.value)?.name ?? t(planLabels[currentPlan.value] ?? currentPlan.value));
const isDemo = computed(() => subscription.data?.mode === 'demo');

onMounted(() => {
    const payment = new URLSearchParams(window.location.search).get('payment');
    if (payment === 'success') {
        toast.success('تم تأكيد الدفع وتفعيل الباقة لمدة شهر.');
        void invalidate('/subscription', '/team', '/workspace');
        window.history.replaceState({}, '', window.location.pathname);
    } else if (payment === 'failed' || payment === 'invalid') {
        toast.error('لم يتم تأكيد عملية الدفع. لم تتغير الباقة.');
        window.history.replaceState({}, '', window.location.pathname);
    }
});

const checkout = useMutation(plan => api.post('/subscription/checkout', { plan }), { onSuccess: result => { if (result.ready && result.redirectUrl) window.location.assign(result.redirectUrl); else { blockedPlan.value = true; toast.message(result.message); } } });
const setDemoPlan = useMutation(plan => api.put('/subscription/demo', { plan }), {
    onSuccess: result => {
        blockedPlan.value = null;
        toast.success('تم تغيير الباقة التجريبية', { description: `${t(planLabels[result.plan] ?? result.plan)} — ${t('دون أي رسوم أو عملية دفع.')}` });

        return invalidate('/subscription', '/team', '/workspace');
    },
});
const isPending = computed(() => checkout.isPending || setDemoPlan.isPending);
function choose(plan) {
    if (plan.key === currentPlan.value) return toast.message('هذه هي باقتك الحالية');
    if (isDemo.value) return setDemoPlan.mutate(plan.key);
    if (plan.priceMinor < 1) return toast.message('تواصل مع الدعم للعودة إلى الباقة المجانية');
    checkout.mutate(plan.key);
}
</script>

<template>
    <div v-if="!isAuthenticated" class="billing-access"><CreditCard :size="26" /><h1>اختر ما يناسب إيقاعك</h1><p>أنشئ حسابًا أو سجّل الدخول لرؤية حالة الاشتراك وإدارة الباقة.</p><AppButton @click="startLogin">إنشاء حساب أو تسجيل الدخول</AppButton></div>
    <div v-else class="billing-page">
        <section class="billing-hero"><span><CreditCard :size="15" /> الاشتراك والباقات</span><h1>باقة تناسب طريقتك في التقدم.</h1><p>ابدأ مجانًا، ثم اختر مستوى الدعم والتعاون الذي تحتاجه عندما يكبر إيقاعك.</p><div class="billing-status"><i /> الباقة الحالية: <b>{{ currentPlanName }}</b><em v-if="isDemo">وضع تجريبي</em></div></section>
        <section v-if="isDemo" class="billing-demo" role="status"><span><Sparkles :size="18" /></span><div><b>وضع تجريبي — لا توجد مدفوعات</b><p>يمكنك تغيير الباقات لاختبار الصلاحيات. لن يتم سحب أي مبلغ.</p></div></section>
        <section v-if="blockedPlan" class="billing-blocked" role="status"><span><CreditCard :size="18" /></span><div><b>لم تتغير باقتك بعد</b><p>لم يتم تأكيد الدفع، لذلك لم تتغير باقتك.</p></div></section>
        <section class="billing-plans"><article v-for="plan in plans" :key="plan.id" class="billing-plan" :class="{ featured: plan.key === 'pro' }"><span class="plan-icon"><component :is="plan.key === 'team' ? UsersRound : plan.key === 'pro' ? Crown : Sparkles" :size="19" /></span><em v-if="plan.key === 'pro'">الأكثر توازنًا</em><h2>{{ plan.name }}</h2><p>{{ plan.description }}</p><strong><small>{{ plan.currency === 'SAR' ? 'ر.س' : plan.currency }}</small>{{ (plan.priceMinor / 100).toFixed(2) }}<i>/ {{ plan.periodMonths }} شهر</i></strong><ul><li v-for="feature in plan.features ?? []" :key="feature"><Check :size="14" /> {{ feature }}</li></ul><AppButton :variant="plan.key === currentPlan ? 'outline' : 'default'" :disabled="isPending" @click="choose(plan)">{{ plan.key === currentPlan ? $t('الباقة الحالية') : isPending ? $t('جارِ التحديث...') : $t(isDemo ? 'تجربة الباقة' : 'اختيار الباقة') }}</AppButton></article></section>
    </div>
</template>
