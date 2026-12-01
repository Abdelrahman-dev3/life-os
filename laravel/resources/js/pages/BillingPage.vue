<script setup>
import { computed, ref } from 'vue';
import { Check, CreditCard, Crown, Sparkles, UsersRound } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { planLabels } from '@/lib/labels';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const plans = [
    { key: 'free', price: '0', icon: Sparkles, detail: 'للبداية الهادئة', features: ['مهام وأهداف شخصية', 'مجالات الحياة الأساسية', 'تصفية وفرز متقدم'] },
    { key: 'pro', price: '49', icon: Crown, detail: 'لإيقاع أكثر تخصيصًا', features: ['كل مزايا الشخصي', 'مراجعات وتحليلات أعمق', 'أدوات مساعد LIFE المتقدمة'] },
    { key: 'team', price: '149', icon: UsersRound, detail: 'للمساحات المشتركة', features: ['كل مزايا الاحترافي', 'دعوات وأدوار فريق', 'مساحة إدارة وتعاون أوضح'] },
];
const subscription = useQuery('/subscription', isAuthenticated);
const blockedPlan = ref(null);
const currentPlan = computed(() => subscription.data?.plan ?? 'free');
const isDemo = computed(() => subscription.data?.mode === 'demo');

const checkout = useMutation(plan => api.post('/subscription/checkout', { plan }), { onSuccess: result => { blockedPlan.value = result.plan; toast.message(result.message); } });
const setDemoPlan = useMutation(plan => api.put('/subscription/demo', { plan }), {
    onSuccess: result => {
        blockedPlan.value = null;
        toast.success('تم تغيير الباقة التجريبية', { description: `${t(planLabels[result.plan])} — ${t('دون أي رسوم أو عملية دفع.')}` });

        return invalidate('/subscription', '/team', '/workspace');
    },
});
const isPending = computed(() => checkout.isPending || setDemoPlan.isPending);
function choose(plan) {
    if (plan === currentPlan.value) return toast.message('هذه هي باقتك الحالية');
    if (isDemo.value) return setDemoPlan.mutate(plan);
    if (plan === 'free') return toast.message('تواصل مع الدعم للعودة إلى الباقة المجانية');
    checkout.mutate(plan);
}
</script>

<template>
    <div v-if="!isAuthenticated" class="billing-access"><CreditCard :size="26" /><h1>اختر ما يناسب إيقاعك</h1><p>أنشئ حسابًا أو سجّل الدخول لرؤية حالة الاشتراك وإدارة الباقة.</p><AppButton @click="startLogin">إنشاء حساب أو تسجيل الدخول</AppButton></div>
    <div v-else class="billing-page">
        <section class="billing-hero"><span><CreditCard :size="15" /> الاشتراك والباقات</span><h1>باقة تناسب طريقتك في التقدم.</h1><p>ابدأ مجانًا، ثم اختر مستوى الدعم والتعاون الذي تحتاجه عندما يكبر إيقاعك.</p><div class="billing-status"><i /> الباقة الحالية: <b>{{ $t(planLabels[currentPlan]) }}</b><em v-if="isDemo">وضع تجريبي</em></div></section>
        <section v-if="isDemo" class="billing-demo" role="status"><span><Sparkles :size="18" /></span><div><b>وضع تجريبي — لا توجد مدفوعات</b><p>يمكنك تغيير الباقات لاختبار الصلاحيات. لن يتم سحب أي مبلغ.</p></div></section>
        <section v-if="blockedPlan" class="billing-blocked" role="status"><span><CreditCard :size="18" /></span><div><b>لم تتغير باقتك بعد</b><p>بوابة الدفع غير مهيأة، لذلك لم يكتمل الاشتراك في هذه الباقة.</p></div></section>
        <section class="billing-plans"><article v-for="plan in plans" :key="plan.key" class="billing-plan" :class="{ featured: plan.key === 'pro' }"><span class="plan-icon"><component :is="plan.icon" :size="19" /></span><em v-if="plan.key === 'pro'">الأكثر توازنًا</em><h2>{{ $t(planLabels[plan.key]) }}</h2><p>{{ $t(plan.detail) }}</p><strong><small>ر.س</small>{{ plan.price }}<i>/ شهريًا</i></strong><ul><li v-for="feature in plan.features" :key="feature"><Check :size="14" /> {{ $t(feature) }}</li></ul><AppButton :variant="plan.key === currentPlan ? 'outline' : 'default'" :disabled="isPending" @click="choose(plan.key)">{{ plan.key === currentPlan ? $t('الباقة الحالية') : isPending ? $t('جارِ التحديث...') : $t(isDemo ? 'تجربة الباقة' : 'اختيار الباقة') }}</AppButton></article></section>
    </div>
</template>
