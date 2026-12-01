<script setup>
import { computed, reactive, ref } from 'vue';
import { BriefcaseBusiness, CalendarClock, Flag, PenLine, Plus, Trash2, WalletCards } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import ClearExamplesButton from '@/components/ClearExamplesButton.vue';
import { formatDate, formatMoney, t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const statuses = { new: 'جديد', in_progress: 'قيد التنفيذ', review: 'المراجعة', done: 'منتهٍ' };
const blank = { name: '', code: '', description: '', budget: '', plannedEndAt: '' };

const query = useQuery('/projects', isAuthenticated);
const isDialogOpen = ref(false);
const editingId = ref(null);
const form = reactive({ ...blank });
const milestoneTitles = reactive({});
const projects = computed(() => query.data ?? []);
const countOf = status => projects.value.filter(project => project.status === status).length;
const metrics = computed(() => [
    { value: projects.value.length, label: 'كل المشاريع', tone: 'violet' },
    { value: countOf('in_progress'), label: 'قيد التنفيذ', tone: 'blue' },
    { value: countOf('review'), label: 'للمراجعة', tone: 'amber' },
    { value: countOf('done'), label: 'منتهية', tone: 'green' },
]);

const refresh = () => invalidate('/projects', '/analytics', '/notifications');
const save = useMutation(values => (editingId.value ? api.patch(`/projects/${editingId.value}`, values) : api.post('/projects', values)), {
    onSuccess: () => {
        toast.success(editingId.value ? 'تم تعديل المشروع' : 'تم إنشاء المشروع');
        isDialogOpen.value = false;

        return refresh();
    },
});
const update = useMutation(({ id, ...changes }) => api.patch(`/projects/${id}`, changes), { onSuccess: refresh });
const remove = useMutation(id => api.delete(`/projects/${id}`), { onSuccess: () => { isDialogOpen.value = false; return refresh(); } });
const createMilestone = useMutation(({ projectId, title }) => api.post(`/projects/${projectId}/milestones`, { title }), { onSuccess: (_, { projectId }) => { milestoneTitles[projectId] = ''; toast.success('تمت إضافة المعلم'); return refresh(); } });

function openDialog(project = null) {
    if (!isAuthenticated.value) return startLogin();
    editingId.value = project?.id ?? null;
    Object.assign(form, blank, project ? { name: project.name, code: project.code ?? '', description: project.description ?? '', budget: project.budgetCents === null ? '' : project.budgetCents / 100, plannedEndAt: project.plannedEndAt?.slice(0, 10) ?? '' } : {});
    isDialogOpen.value = true;
}
function submit() {
    if (!form.name.trim()) return;
    save.mutate({ name: form.name, code: form.code, description: form.description, budgetCents: form.budget === '' ? null : Math.round(Number(form.budget) * 100), plannedEndAt: form.plannedEndAt || null });
}
function addMilestone(project) {
    const title = milestoneTitles[project.id]?.trim();
    if (title) createMilestone.mutate({ projectId: project.id, title });
}
function confirmRemove() {
    if (window.confirm(t('هل تريد حذف هذا المشروع؟'))) remove.mutate(editingId.value);
}
</script>

<template>
    <div class="projects-page">
        <section class="page-heading with-action"><div><span class="page-kicker"><BriefcaseBusiness :size="14" /> إدارة مشاريع شخصية</span><h1>مشاريعي</h1><p>نظّم محفظة مشاريعك بمراحل واضحة ومعالم ومؤشرات تقدم وميزانية.</p></div><AppButton class="module-add" @click="openDialog()"><Plus :size="15" /> مشروع جديد</AppButton></section>
        <div class="direct-example-actions"><ClearExamplesButton section="projects" /></div>
        <section class="project-metric-row"><div v-for="item in metrics" :key="item.label" class="project-metric" :class="item.tone"><strong><CountUp :value="item.value" /></strong><span>{{ $t(item.label) }}</span></div></section>
        <SkeletonCards v-if="query.isLoading" :count="4" label="جارِ تحميل المشاريع..." />
        <div v-else-if="query.isError" class="module-empty"><h3>تعذر الاتصال</h3><AppButton @click="query.refetch()">إعادة المحاولة</AppButton></div>
        <section v-else class="project-kanban">
            <article v-for="(label, status) in statuses" :key="status" class="project-column" :class="status">
                <header><span>{{ $t(label) }}</span><b>{{ countOf(status) }}</b></header>
                <div v-for="project in projects.filter(item => item.status === status)" :key="project.id" class="project-card">
                    <div class="project-card-top"><span>{{ project.code || $t('مشروع') }}</span><div class="project-card-tools"><button class="project-edit" @click="openDialog(project)"><PenLine :size="13" /> تعديل</button><select aria-label="الحالة" :value="project.status" @change="update.mutate({ id: project.id, status: $event.target.value })"><option v-for="(text, value) in statuses" :key="value" :value="value">{{ $t(text) }}</option></select></div></div>
                    <h2>{{ project.name }}</h2><p v-if="project.description">{{ project.description }}</p>
                    <div class="record-progress"><div><span>التقدم</span><b>{{ project.progress }}%</b></div><div class="progress-track"><span :style="{ width: `${project.progress}%` }" /></div></div>
                    <input class="project-progress-input" aria-label="التقدم" type="range" min="0" max="100" :value="project.progress" @change="update.mutate({ id: project.id, progress: Number($event.target.value) })">
                    <div class="project-info"><span><CalendarClock :size="12" /> {{ project.plannedEndAt ? formatDate(project.plannedEndAt, { dateStyle: 'medium' }) : $t('دون موعد') }}</span><span><WalletCards :size="12" /> {{ project.budgetCents !== null ? formatMoney(project.budgetCents) : $t('دون ميزانية') }}</span></div>
                    <div class="project-milestones">
                        <div><strong>المعالم</strong><small>{{ project.milestones.length }} · {{ project.tasks.length }} {{ $t('المهام') }}</small></div>
                        <span v-for="milestone in project.milestones" :key="milestone.id" :class="milestone.status"><Flag :size="11" /> {{ milestone.title }}</span>
                        <form @submit.prevent="addMilestone(project)"><AppInput v-model="milestoneTitles[project.id]" maxlength="255" placeholder="معلم جديد" /><button type="submit" aria-label="معلم جديد"><Plus :size="13" /></button></form>
                    </div>
                </div>
                <div v-if="!countOf(status)" class="project-empty">لا توجد مشاريع في هذه المرحلة.</div>
            </article>
        </section>
        <AppDialog v-model:open="isDialogOpen" class="entry-dialog" :title="$t(editingId ? 'تعديل المشروع' : 'إنشاء مشروع')" :description="$t(editingId ? 'عدّل تفاصيل المشروع الخاص بك ثم احفظ التغييرات.' : 'ابدأ بالاسم ثم أضف المعالم والمهام تدريجيًا.')">
            <form class="entry-form" @submit.prevent="submit">
                <label class="form-field"><span>اسم المشروع</span><AppInput v-model="form.name" focus maxlength="255" /></label>
                <div class="form-row"><label class="form-field"><span>رمز المشروع</span><AppInput v-model="form.code" maxlength="48" /></label><label class="form-field"><span>الميزانية (ر.س)</span><AppInput v-model="form.budget" type="number" min="0" step="0.01" /></label></div>
                <label class="form-field"><span>تاريخ الانتهاء</span><AppInput v-model="form.plannedEndAt" type="date" /></label>
                <label class="form-field"><span>وصف مختصر</span><textarea v-model="form.description" maxlength="5000" /></label>
                <AppButton :disabled="save.isPending" class="entry-submit">{{ $t(save.isPending ? 'جارِ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إنشاء مشروع') }}<BriefcaseBusiness :size="15" /></AppButton>
                <AppButton v-if="editingId" type="button" variant="outline" :disabled="remove.isPending" @click="confirmRemove"><Trash2 :size="14" /> حذف</AppButton>
            </form>
        </AppDialog>
    </div>
</template>
