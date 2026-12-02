<script setup>
import { computed, reactive, ref } from 'vue';
import { Check, CloudOff, GripVertical, PenLine, Plus, Sparkles, Trash2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import ClearExamplesButton from '@/components/ClearExamplesButton.vue';
import RecordControls from '@/components/RecordControls.vue';
import { useTaskSync } from '@/composables/useTaskSync';
import { formatDate, t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { cadenceLabels, priorityLabels, taskAreaLabels } from '@/lib/labels';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { defaultRecordFilters, filterAndSortRecords } from '@/lib/recordFilters';
import { toast } from '@/lib/toast';

const columns = [{ status: 'pending', label: 'جديد', hint: 'خطوات بانتظار البداية', tone: 'violet' }, { status: 'in_progress', label: 'قيد التنفيذ', hint: 'ما تعمل عليه الآن', tone: 'blue' }, { status: 'review', label: 'المراجعة', hint: 'تحقق قبل الإغلاق', tone: 'amber' }, { status: 'completed', label: 'تم الانتهاء', hint: 'إنجازاتك المكتملة', tone: 'green' }];
const statusOptions = columns.map(column => ({ value: column.status, label: column.label }));
const blank = { title: '', description: '', category: 'focus', priority: 'medium', status: 'pending', cadence: 'daily' };

const query = useQuery('/tasks', isAuthenticated);
const filters = ref(defaultRecordFilters);
const category = ref('all');
const search = ref('');
const isDialogOpen = ref(false);
const editingId = ref(null);
const form = reactive({ ...blank });
const celebratingId = ref(null);
const draggingId = ref(null);
const dropStatus = ref(null);
const mobileBoard = ref('pending');

const refresh = () => invalidate('/tasks', '/dashboard', '/notifications');
const sendStatus = ({ taskId, status, boardPosition }) => api.patch(`/tasks/${taskId}`, { status, ...(boardPosition === undefined ? {} : { boardPosition }) });
const { queue, isSyncing, defer, flush } = useTaskSync({
    send: sendStatus,
    onRecovered: synced => {
        void refresh();
        toast.success('تمت مزامنة تحديثاتك المؤجلة', { description: `${t('عدد التحديثات المرسلة')}: ${synced}` });
    },
});

// Moves still waiting to be sent stay visible, also after an offline reload.
const tasks = computed(() => {
    const pending = new Map(queue.value.map(item => [item.taskId, item]));

    return (query.data ?? []).map(task => (pending.has(task.id) ? { ...task, ...pending.get(task.id), completed: pending.get(task.id).status === 'completed' } : task));
});
const filtered = computed(() => filterAndSortRecords(tasks.value.filter(task => category.value === 'all' || task.category === category.value), filters.value, search.value));
const board = computed(() => columns.map(column => ({ ...column, tasks: filtered.value.filter(task => task.status === column.status).sort((a, b) => a.boardPosition - b.boardPosition) })));
const countOf = status => tasks.value.filter(task => task.status === status).length;

const save = useMutation(values => (editingId.value ? api.patch(`/tasks/${editingId.value}`, values) : api.post('/tasks', values)), {
    onSuccess: () => {
        toast.success(editingId.value ? 'تم تحديث المهمة' : 'تمت إضافة المهمة');
        isDialogOpen.value = false;

        return refresh();
    },
});
const remove = useMutation(id => api.delete(`/tasks/${id}`), { onSuccess: refresh });

function openDialog(task = null) {
    if (!isAuthenticated.value) return startLogin();
    editingId.value = task?.id ?? null;
    Object.assign(form, blank, task ? { title: task.title, description: task.description ?? '', category: task.category, priority: task.priority, status: task.status, cadence: task.cadence } : {});
    isDialogOpen.value = true;
}
function confirmRemove(task) {
    if (window.confirm(t('هل تريد حذف المهمة؟'))) remove.mutate(task.id);
}
function moveToStatus(task, event) {
    const status = event.target.value;
    if (status && status !== task.status) void changeStatus(task, status, countOf(status));
}
async function changeStatus(task, status, boardPosition) {
    const update = { taskId: task.id, status, ...(boardPosition === undefined ? {} : { boardPosition }) };
    const keepForLater = () => { defer(update); toast.message('حُفظ التحديث على هذا الجهاز وسيُرسل عند عودة الاتصال.'); };
    // An earlier queued move of any task must not overwrite this one later.
    if (!navigator.onLine || queue.value.length) { defer(update); if (navigator.onLine) return flush(); return toast.message('حُفظ التحديث على هذا الجهاز وسيُرسل عند عودة الاتصال.'); }
    try {
        await sendStatus(update);
    } catch (error) {
        return error.isOffline ? keepForLater() : toast.error(error.message);
    }
    if (status === 'completed') {
        celebratingId.value = task.id;
        setTimeout(() => { celebratingId.value = null; }, 950);
        toast.success('أحسنت! أتممت المهمة');
    } else toast.message('تم نقل المهمة في لوحة التنفيذ');
    await refresh();
}
function drop(status) {
    const task = tasks.value.find(item => item.id === draggingId.value);
    draggingId.value = null;
    dropStatus.value = null;
    if (task && task.status !== status) void changeStatus(task, status, countOf(status));
}
function resetFilters() {
    filters.value = defaultRecordFilters;
    category.value = 'all';
    search.value = '';
}
</script>

<template>
    <div class="tasks-page">
        <section class="page-heading with-action"><div><span class="page-kicker"><Check :size="14" /> تنفيذ موحد</span><h1>لوحة المهام</h1><p>تابع مهامك اليومية والأسبوعية من جميع الأقسام، ثم انقلها بين المراحل بسحبها وإفلاتها.</p></div><div class="module-heading-actions"><ClearExamplesButton section="tasks" /><AppButton class="module-add" @click="openDialog()"><Plus :size="15" /> مهمة جديدة</AppButton></div></section>
        <section class="task-stat-row">
            <div class="task-stat slate"><strong><CountUp :value="tasks.length" /></strong><span>إجمالي المهام</span></div>
            <div class="task-stat blue"><strong><CountUp :value="countOf('in_progress')" /></strong><span>قيد التنفيذ</span></div>
            <div class="task-stat amber"><strong><CountUp :value="countOf('review')" /></strong><span>للمراجعة</span></div>
            <div class="task-stat green"><strong><CountUp :value="countOf('completed')" /></strong><span>تم الانتهاء</span></div>
        </section>
        <div v-if="queue.length" class="task-sync-notice" role="status"><CloudOff :size="15" /><span v-if="isSyncing">جارِ مزامنة تحديثات المهام المؤجلة…</span><span v-else>لديك {{ queue.length }} تحديثات ستُرسل تلقائيًا عند عودة الاتصال.</span><small>خصوصيتك محفوظة</small></div>
        <section class="task-list-section">
            <div class="task-filters"><RecordControls v-model="filters" v-model:search="search" :status-options="statusOptions" @reset="resetFilters"><select v-model="category" aria-label="القسم"><option value="all">كل الأقسام</option><option v-for="(label, key) in taskAreaLabels" :key="key" :value="key">{{ $t(label) }}</option></select></RecordControls></div>
            <SkeletonCards v-if="query.isLoading" :count="4" label="جارِ تحميل لوحة مهامك..." />
            <div v-else-if="query.isError" class="module-empty"><h3>تعذر الاتصال</h3><AppButton @click="query.refetch()">إعادة المحاولة</AppButton></div>
            <div v-else class="task-board" :class="{ 'mobile-board': mobileBoard }" :data-mobile-status="mobileBoard">
                <nav class="mobile-task-stages" aria-label="مراحل المهام"><button v-for="column in columns" :key="column.status" :class="{ active: mobileBoard === column.status }" @click="mobileBoard = column.status">{{ $t(column.label) }} <b>{{ countOf(column.status) }}</b></button></nav>
                <section v-for="column in board" :key="column.status" class="task-board-column" :class="[column.tone, { 'drop-target': dropStatus === column.status }]" :data-status="column.status" @dragover.prevent="dropStatus = draggingId ? column.status : null" @drop="drop(column.status)">
                    <header><div><span class="board-status-dot" /><h2>{{ $t(column.label) }}</h2><small>{{ $t(column.hint) }}</small></div><b>{{ column.tasks.length }}</b></header>
                    <TransitionGroup name="list" tag="div" class="task-board-stack">
                        <article v-for="task in column.tasks" :key="task.id" draggable="true" class="task-board-card" :class="{ dragging: draggingId === task.id, celebrate: celebratingId === task.id }" @dragstart="draggingId = task.id" @dragend="draggingId = dropStatus = null">
                            <div class="task-board-card-head"><button class="task-check" :class="{ checked: task.status === 'completed' }" aria-label="تغيير حالة المهمة" @click="changeStatus(task, task.status === 'completed' ? 'pending' : 'completed')"><Check v-if="task.status === 'completed'" :size="14" /><span v-else /></button><GripVertical class="task-grip" :size="16" /><span class="priority-chip" :class="task.priority">{{ $t(priorityLabels[task.priority]) }}</span></div>
                            <span v-if="celebratingId === task.id" class="task-celebration" aria-hidden="true"><Sparkles :size="22" /><i /><i /><i /></span>
                            <h3>{{ task.title }}</h3><p v-if="task.description">{{ task.description }}</p>
                            <div class="task-board-meta"><span>{{ $t(taskAreaLabels[task.category]) }}</span><span>{{ $t(cadenceLabels[task.cadence]) }}</span><span v-if="task.dueAt">{{ formatDate(task.dueAt) }}</span></div>
                            <footer><label class="task-move-control"><span>{{ $t('نقل إلى') }}</span><select :value="task.status" aria-label="تغيير حالة المهمة" @change="moveToStatus(task, $event)"><option v-for="column in columns" :key="column.status" :value="column.status">{{ $t(column.label) }}</option></select></label><button @click="openDialog(task)"><PenLine :size="13" /> تعديل</button><button class="danger" @click="confirmRemove(task)"><Trash2 :size="13" /> حذف</button></footer>
                        </article>
                        <div v-if="!column.tasks.length" key="empty" class="task-board-empty">اسحب مهمة هنا أو أضف مهمة جديدة.</div>
                    </TransitionGroup>
                </section>
            </div>
        </section>
        <AppDialog v-model:open="isDialogOpen" class="entry-dialog" :title="$t(editingId ? 'تعديل المهمة' : 'مهمة جديدة')" description="تظهر هذه المهمة في اللوحة الموحدة حسب قسمها ومرحلتها.">
            <form class="entry-form" @submit.prevent="form.title.trim() && save.mutate({ ...form })">
                <label class="form-field"><span>عنوان المهمة</span><AppInput v-model="form.title" focus maxlength="255" placeholder="ما الخطوة التالية؟" /></label>
                <label class="form-field"><span>تفاصيل (اختياري)</span><textarea v-model="form.description" maxlength="5000" placeholder="سياق مفيد للمهمة..." /></label>
                <div class="form-row"><label class="form-field"><span>المرحلة</span><select v-model="form.status"><option v-for="column in columns" :key="column.status" :value="column.status">{{ $t(column.label) }}</option></select></label><label class="form-field"><span>التكرار</span><select v-model="form.cadence"><option v-for="(label, key) in cadenceLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label></div>
                <div class="form-row"><label class="form-field"><span>الأولوية</span><select v-model="form.priority"><option v-for="(label, key) in priorityLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label><label class="form-field"><span>القسم</span><select v-model="form.category"><option v-for="(label, key) in taskAreaLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label></div>
                <AppButton :disabled="save.isPending" class="entry-submit">{{ $t(save.isPending ? 'جارِ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة المهمة') }}</AppButton>
            </form>
        </AppDialog>
    </div>
</template>
