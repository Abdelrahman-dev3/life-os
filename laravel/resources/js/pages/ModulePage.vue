<script setup>
import { computed, reactive, ref } from 'vue';
import { Archive, ChevronLeft, Circle, CircleCheck, FileText, Lock, PenLine, Plus, Search, Trash2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import ClearExamplesButton from '@/components/ClearExamplesButton.vue';
import RecordControls from '@/components/RecordControls.vue';
import { formatMoney, t } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { cadenceLabels, entryStatusLabels, priorityLabels } from '@/lib/labels';
import { moduleByKey } from '@/lib/lifeModules';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { defaultRecordFilters, filterAndSortRecords } from '@/lib/recordFilters';
import { toast } from '@/lib/toast';

const props = defineProps({ moduleKey: { type: String, required: true } });
const module = moduleByKey[props.moduleKey];
const isFinance = props.moduleKey === 'finance';
const tabStatuses = { 'المكتملة': 'completed', 'نشطة': 'active', 'جديدة': 'planned' };
const statIcons = [FileText, CircleCheck, Archive];
const blank = { title: '', description: '', progress: 0, status: 'active', priority: 'medium', category: module.categories[0], cadence: module.periods[0], tags: '', isPrivate: false, amount: '' };

const query = useQuery(`/life?module=${props.moduleKey}`, isAuthenticated);
const activeTab = ref(module.tabs[0]);
const activeCategory = ref('all');
const search = ref('');
const filters = ref(defaultRecordFilters);
const isDialogOpen = ref(false);
const editingId = ref(null);
const form = reactive({ ...blank });

const entries = computed(() => query.data ?? []);
const stats = computed(() => {
    const count = entries.value.length;

    return [count, entries.value.filter(entry => entry.status === 'completed').length, `${count ? Math.round(entries.value.reduce((sum, entry) => sum + entry.progress, 0) / count) : 0}%`];
});
const filtered = computed(() => filterAndSortRecords(entries.value.filter(entry => (!tabStatuses[activeTab.value] || entry.status === tabStatuses[activeTab.value]) && (activeCategory.value === 'all' || entry.category === activeCategory.value)), filters.value, search.value));
// An entry may carry a category or cadence outside the module's own list; keep it selectable while editing.
const categories = computed(() => [...new Set([...module.categories, form.category])]);
const cadences = computed(() => [...new Set([...module.periods, form.cadence])]);

const refresh = () => invalidate('/life', '/analytics', '/notifications');
const save = useMutation(values => (editingId.value ? api.patch(`/life/${editingId.value}`, values) : api.post('/life', { module: props.moduleKey, kind: module.recordLabel, ...values })), {
    onSuccess: () => {
        toast.success(editingId.value ? 'تم تحديث السجل' : 'تمت إضافة السجل');
        isDialogOpen.value = false;

        return refresh();
    },
});
const toggle = useMutation(entry => api.patch(`/life/${entry.id}`, entry.status === 'completed' ? { status: 'active' } : { status: 'completed', progress: 100 }), { onSuccess: refresh });
const remove = useMutation(id => api.delete(`/life/${id}`), { onSuccess: refresh });

function openDialog(entry = null) {
    if (!isAuthenticated.value) return startLogin();
    editingId.value = entry?.id ?? null;
    Object.assign(form, blank, entry ? { title: entry.title, description: entry.description ?? '', progress: entry.progress, status: entry.status, priority: entry.priority, category: entry.category, cadence: entry.cadence, tags: (entry.tags ?? []).join('، '), isPrivate: entry.isPrivate, amount: entry.amountCents === null ? '' : entry.amountCents / 100 } : {});
    isDialogOpen.value = true;
}
function submit() {
    if (!form.title.trim()) return;
    const values = { title: form.title, description: form.description, progress: Number(form.progress), status: form.status, priority: form.priority, category: form.category, cadence: form.cadence, isPrivate: form.isPrivate };
    if (isFinance) values.amountCents = form.amount === '' ? null : Math.round(Number(form.amount) * 100);
    else values.tags = form.tags.split(/[,،]/).map(tag => tag.trim()).filter(Boolean);
    save.mutate(values);
}
function confirmRemove(entry) {
    if (window.confirm(t('هل تريد حذف هذا السجل؟'))) remove.mutate(entry.id);
}
function resetFilters() {
    filters.value = defaultRecordFilters;
    activeCategory.value = 'all';
}
</script>

<template>
    <div class="module-page">
        <section class="module-hero" :class="module.accent"><div><span class="module-kicker">LIFE OS / {{ $t(module.label) }}</span><h1>{{ $t(module.title) }}</h1><p>{{ $t(module.description) }}</p></div><div class="module-heading-actions"><ClearExamplesButton :section="moduleKey" /><AppButton class="module-add" @click="openDialog()"><Plus :size="15" /> {{ $t(module.addLabel) }}</AppButton></div></section>
        <section class="module-stats"><div v-for="(label, index) in module.stats" :key="label" class="module-stat"><span class="module-stat-icon"><component :is="statIcons[index]" :size="17" /></span><strong><CountUp :value="stats[index]" /></strong><small>{{ $t(label) }}</small></div></section>
        <div v-if="moduleKey === 'religion'" class="respectful-note"><span class="text-amber-500"><Circle :size="19" /></span><div><strong>متابعة خاصة ومحترمة</strong><span>سجّل ما ترغب به فقط؛ لا يتم إدراج أي ممارسات دينية تلقائيًا.</span></div></div>
        <div v-if="moduleKey === 'legacy'" class="respectful-note"><Lock :size="19" /><div><strong>قائمة تخطيط خاصة</strong><span>أضف بنودك وإرشاداتك العامة فقط. لا تضع معلومات شديدة الحساسية هنا.</span></div></div>
        <section class="module-records">
            <div class="module-records-head"><div><h2>سجلاتي</h2><p>سجلاتك محفوظة ضمن حسابك فقط.</p></div><button class="module-text-action" @click="openDialog()"><Plus :size="15" /> {{ $t(module.addLabel) }}</button></div>
            <div class="module-tools">
                <div class="module-tools-top"><div class="module-tabs"><button v-for="tab in module.tabs" :key="tab" :class="{ active: activeTab === tab }" @click="activeTab = tab">{{ $t(tab) }}</button></div><label class="module-search"><Search :size="15" /><input v-model="search" placeholder="بحث في السجلات..."></label></div>
                <div class="module-category-tabs"><button :class="{ active: activeCategory === 'all' }" @click="activeCategory = 'all'">كل التقسيمات</button><button v-for="item in module.categories" :key="item" :class="{ active: activeCategory === item }" @click="activeCategory = item">{{ $t(item) }}</button></div>
                <RecordControls v-model="filters" :include-amount="isFinance" @reset="resetFilters" />
            </div>
            <SkeletonCards v-if="query.isLoading" label="جارِ تحميل سجلاتك..." />
            <div v-else-if="query.isError" class="module-empty"><h3>تعذر الاتصال</h3><AppButton @click="query.refetch()">إعادة المحاولة</AppButton></div>
            <TransitionGroup v-else-if="filtered.length" name="list" tag="div" class="record-grid">
                <article v-for="entry in filtered" :key="entry.id" class="record-card">
                    <div class="record-card-top"><span class="status-chip" :class="entry.status">{{ $t(entryStatusLabels[entry.status]) }}</span><span v-if="entry.isPrivate" class="record-private"><Lock :size="12" /> خاص</span></div>
                    <h3>{{ entry.title }}</h3><p v-if="entry.description">{{ entry.description }}</p>
                    <div class="record-meta"><span>{{ $t(entry.category || entry.kind) }}</span><span>{{ $t(cadenceLabels[entry.cadence]) }}</span><span class="priority-chip" :class="entry.priority">{{ $t(priorityLabels[entry.priority]) }}</span></div>
                    <div class="record-progress"><div><span>التقدم</span><b>{{ entry.progress }}%</b></div><div class="progress-track"><span :style="{ width: `${entry.progress}%` }" /></div></div>
                    <div v-if="entry.amountCents !== null" class="record-amount">{{ formatMoney(entry.amountCents) }}</div>
                    <footer><button class="record-complete" @click="toggle.mutate(entry)"><CircleCheck :size="14" /> {{ $t(entry.status === 'completed' ? 'إعادة فتح' : 'تم') }}</button><button @click="openDialog(entry)"><PenLine :size="14" /> تعديل</button><button class="danger" @click="confirmRemove(entry)"><Trash2 :size="14" /> حذف</button></footer>
                </article>
            </TransitionGroup>
            <div v-else-if="entries.length" class="module-empty"><h3>لا توجد نتائج مطابقة</h3><p>جرّب تعديل البحث أو الفترة أو الحالة أو أعد ضبط أدوات التصفية.</p></div>
            <div v-else class="module-empty"><span class="empty-orbit"><Plus :size="20" /></span><h3>ابدأ بـ {{ $t(module.recordLabel) }} واحد</h3><p>أضف أول سجل لك لتظهر المؤشرات والتقدم هنا.</p><AppButton class="module-add" @click="openDialog()"><Plus :size="15" /> {{ $t(module.addLabel) }}</AppButton></div>
        </section>
        <AppDialog v-model:open="isDialogOpen" class="entry-dialog" :title="editingId ? `${$t('تعديل')} ${$t(module.recordLabel)}` : $t(module.addLabel)" description="أضف التفاصيل والتقسيم والفترة التي تساعدك على متابعة تقدمك بوضوح.">
            <form class="entry-form" @submit.prevent="submit">
                <label class="form-field"><span>العنوان</span><AppInput v-model="form.title" focus maxlength="255" /></label>
                <label class="form-field"><span>وصف مختصر</span><textarea v-model="form.description" maxlength="5000" placeholder="تفاصيل مفيدة لنفسك..." /></label>
                <div class="form-row"><label class="form-field"><span>التقسيم</span><select v-model="form.category"><option v-for="item in categories" :key="item" :value="item">{{ $t(item) }}</option></select></label><label class="form-field"><span>الفترة</span><select v-model="form.cadence"><option v-for="item in cadences" :key="item" :value="item">{{ $t(cadenceLabels[item]) }}</option></select></label></div>
                <div class="form-row"><label class="form-field"><span>الحالة</span><select v-model="form.status"><option v-for="(label, key) in entryStatusLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label><label class="form-field"><span>الأولوية</span><select v-model="form.priority"><option v-for="(label, key) in priorityLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label></div>
                <div class="form-row"><label class="form-field"><span>التقدم %</span><AppInput v-model="form.progress" type="number" min="0" max="100" /></label><label v-if="isFinance" class="form-field"><span>القيمة (ر.س)</span><AppInput v-model="form.amount" type="number" min="0" step="0.01" /></label><label v-else class="form-field"><span>وسوم</span><AppInput v-model="form.tags" placeholder="مثال: تطوير، عمل" /></label></div>
                <label class="private-toggle"><input v-model="form.isPrivate" type="checkbox"> <Lock :size="14" /> اجعله خاصًا</label>
                <AppButton :disabled="save.isPending" class="entry-submit">{{ $t(save.isPending ? 'جارِ الحفظ...' : editingId ? 'حفظ التعديلات' : 'إضافة السجل') }}<ChevronLeft :size="16" /></AppButton>
            </form>
        </AppDialog>
    </div>
</template>
