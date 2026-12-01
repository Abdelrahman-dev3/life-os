<script setup>
import { computed, reactive, ref } from 'vue';
import { CalendarRange, CircleCheck, Flag, PenLine, Plus, Target, Trash2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import ClearExamplesButton from '@/components/ClearExamplesButton.vue';
import { t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const horizons = { weekly: 'أسبوعية', monthly: 'شهرية', yearly: 'سنوية', three_year: '3 سنوات', five_year: '5 سنوات', ten_year: '10 سنوات' };
const statusLabels = { active: 'نشطة', paused: 'متوقفة', completed: 'مكتملة', archived: 'مؤرشف' };
const blank = { title: '', description: '', horizon: 'weekly' };

const query = useQuery('/plans', isAuthenticated);
const isDialogOpen = ref(false);
const editingId = ref(null);
const form = reactive({ ...blank });
const goalTitles = reactive({});
const plans = computed(() => query.data ?? []);
const report = computed(() => [
    { value: plans.value.filter(plan => plan.status === 'active').length, label: 'نشطة', tone: 'violet' },
    { value: plans.value.reduce((sum, plan) => sum + plan.goals.length, 0), label: 'أهداف مرتبطة', tone: 'blue' },
    { value: `${plans.value.length ? Math.round(plans.value.reduce((sum, plan) => sum + plan.progress, 0) / plans.value.length) : 0}%`, label: 'متوسط التقدم', tone: 'amber' },
    { value: plans.value.filter(plan => plan.status === 'completed').length, label: 'منتهية', tone: 'green' },
]);
const groups = computed(() => Object.entries(horizons).map(([value, label]) => ({ value, label, plans: plans.value.filter(plan => plan.horizon === value) })));

const refresh = () => invalidate('/plans', '/analytics', '/notifications');
const save = useMutation(values => (editingId.value ? api.patch(`/plans/${editingId.value}`, { title: values.title, description: values.description }) : api.post('/plans', values)), {
    onSuccess: () => {
        toast.success(editingId.value ? 'تم تعديل الخطة' : 'تم إنشاء الخطة');
        isDialogOpen.value = false;

        return refresh();
    },
});
const update = useMutation(({ id, ...changes }) => api.patch(`/plans/${id}`, changes), { onSuccess: () => { toast.success('تم تحديث الخطة'); return refresh(); } });
const remove = useMutation(id => api.delete(`/plans/${id}`), { onSuccess: () => { toast.success('تم حذف الخطة'); return refresh(); } });
const createGoal = useMutation(({ planId, title }) => api.post(`/plans/${planId}/goals`, { title }), { onSuccess: (_, { planId }) => { goalTitles[planId] = ''; toast.success('تمت إضافة هدف للخطة'); return refresh(); } });
const updateGoal = useMutation(({ id, progress }) => api.patch(`/plan-goals/${id}`, { progress }), { onSuccess: refresh });

function openDialog(plan = null) {
    if (!isAuthenticated.value) return startLogin();
    editingId.value = plan?.id ?? null;
    Object.assign(form, blank, plan ? { title: plan.title, description: plan.description ?? '', horizon: plan.horizon } : {});
    isDialogOpen.value = true;
}
function addGoal(plan) {
    const title = goalTitles[plan.id]?.trim();
    if (title) createGoal.mutate({ planId: plan.id, title });
}
function confirmRemove(plan) {
    if (window.confirm(t('هل تريد حذف هذه الخطة؟'))) remove.mutate(plan.id);
}
const toggle = plan => update.mutate(plan.status === 'completed' ? { id: plan.id, status: 'active' } : { id: plan.id, status: 'completed', progress: 100 });
</script>

<template>
    <div class="planning-page">
        <section class="page-heading with-action"><div><span class="page-kicker"><CalendarRange :size="14" /> تخطيط متدرج</span><h1>خططي وأهدافي</h1><p>اربط خططك الأسبوعية والشهرية وطويلة الأجل بأهداف قابلة للقياس ومتابعة واضحة.</p></div><AppButton class="module-add" @click="openDialog()"><Plus :size="15" /> خطة جديدة</AppButton></section>
        <div class="direct-example-actions"><ClearExamplesButton section="planning" /></div>
        <section class="plan-report-row"><div v-for="item in report" :key="item.label" class="plan-report-card" :class="item.tone"><strong><CountUp :value="item.value" /></strong><span>{{ $t(item.label) }}</span></div></section>
        <SkeletonCards v-if="query.isLoading" label="جارِ تحميل الخطط..." />
        <div v-else-if="query.isError" class="module-empty"><h3>تعذر الاتصال</h3><AppButton @click="query.refetch()">إعادة المحاولة</AppButton></div>
        <div v-else class="planning-horizons">
            <section v-for="group in groups" :key="group.value" class="planning-horizon">
                <header><div><span><Target :size="15" /></span><h2>{{ $t(group.label) }}</h2></div><b>{{ group.plans.length }}</b></header>
                <TransitionGroup v-if="group.plans.length" name="list" tag="div" class="plan-card-list">
                    <article v-for="plan in group.plans" :key="plan.id" class="plan-card">
                        <div class="plan-card-head"><div><span class="plan-status" :class="plan.status">{{ $t(statusLabels[plan.status]) }}</span><h3>{{ plan.title }}</h3><p v-if="plan.description">{{ plan.description }}</p></div><div class="plan-card-actions"><button class="plan-edit" @click="openDialog(plan)"><PenLine :size="14" /> تعديل</button><button class="plan-edit plan-delete" @click="confirmRemove(plan)"><Trash2 :size="14" /> حذف</button><button class="plan-complete" @click="toggle(plan)"><CircleCheck :size="16" />{{ $t(plan.status === 'completed' ? 'إعادة تفعيل' : 'إنهاء') }}</button></div></div>
                        <div class="record-progress"><div><span>تقدم الخطة</span><b>{{ plan.progress }}%</b></div><div class="progress-track"><span :style="{ width: `${plan.progress}%` }" /></div></div>
                        <input class="plan-progress-input" aria-label="تقدم الخطة" type="range" min="0" max="100" :value="plan.progress" @change="update.mutate({ id: plan.id, progress: Number($event.target.value) })">
                        <div class="plan-goals">
                            <div><strong>الأهداف التابعة</strong><small>{{ plan.goals.length }}</small></div>
                            <div v-for="goal in plan.goals" :key="goal.id" class="plan-goal"><span>{{ goal.title }}<small>{{ goal.area }}</small></span><label><input type="number" min="0" max="100" :value="goal.progress" @change="updateGoal.mutate({ id: goal.id, progress: Number($event.target.value) })">%</label></div>
                            <form @submit.prevent="addGoal(plan)"><AppInput v-model="goalTitles[plan.id]" maxlength="255" placeholder="هدف جديد لهذه الخطة" /><button type="submit" aria-label="هدف جديد لهذه الخطة"><Plus :size="14" /></button></form>
                        </div>
                    </article>
                </TransitionGroup>
                <div v-else class="planning-empty">لا توجد خطط</div>
            </section>
        </div>
        <AppDialog v-model:open="isDialogOpen" class="entry-dialog" :title="$t(editingId ? 'تعديل الخطة' : 'إنشاء خطة جديدة')" :description="$t(editingId ? 'عدّل تفاصيل الخطة الخاصة بك ثم احفظ التغييرات.' : 'اختر المدى الزمني ثم أضف الأهداف داخل الخطة.')">
            <form class="entry-form" @submit.prevent="form.title.trim() && save.mutate({ ...form })">
                <label class="form-field"><span>العنوان</span><AppInput v-model="form.title" focus maxlength="255" /></label>
                <label class="form-field"><span>وصف مختصر</span><textarea v-model="form.description" maxlength="5000" /></label>
                <label v-if="!editingId" class="form-field"><span>المدى الزمني</span><select v-model="form.horizon"><option v-for="(label, key) in horizons" :key="key" :value="key">{{ $t(label) }}</option></select></label>
                <AppButton :disabled="save.isPending" class="entry-submit">{{ $t(save.isPending ? 'جارِ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إنشاء الخطة') }}<Flag :size="15" /></AppButton>
            </form>
        </AppDialog>
    </div>
</template>
