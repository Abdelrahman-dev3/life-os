<script setup>
import { computed, ref } from 'vue';
import { Activity, ArrowLeft, ChartColumn, Circle, CircleCheck, ClipboardList, CreditCard, Crown, LayoutDashboard, LifeBuoy, LockKeyhole, LogOut, Plus, ScrollText, ShieldAlert, ShieldCheck, Sparkles, Users } from '@lucide/vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import { dir, formatDate } from '@/i18n/locale';
import { api } from '@/lib/api';
import { authLoading, isAdmin, isAuthenticated, logout, startLogin, user } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const views = [{ key: 'overview', label: 'نظرة عامة', icon: LayoutDashboard }, { key: 'users', label: 'المستخدمون', icon: Users }, { key: 'activity', label: 'نشاط المنصة', icon: ClipboardList }, { key: 'plans', label: 'الباقات', icon: CreditCard }, { key: 'audit', label: 'سجل التغييرات', icon: ScrollText }, { key: 'analytics', label: 'القياس والتشغيل', icon: ChartColumn }];
const copy = {
    overview: ['مؤشرات المنصة، بلا ضوضاء.', 'تابع نمو مجتمع LIFE OS ونشاطه التشغيلي من مساحة مستقلة.'],
    users: ['المستخدمون في صورة واحدة.', 'اعرض أحدث الحسابات والأدوار وسجل الدخول الأخير.'],
    activity: ['نبض المنصة في الوقت المناسب.', 'تابع أحجام المهام والسجلات دون الاطلاع على محتواها الخاص.'],
    plans: ['باقات واضحة يديرها الأدمن.', 'أنشئ باقة أو حدّث السعر والمدة والمزايا وحدود الفريق من هنا.'],
    audit: ['كل تغيير موثّق بوضوح.', 'راجع تحولات الباقات والدعوات وصلاحيات الفريق داخل سجل تدقيق محمي.'],
    analytics: ['قياس موافق عليه وتشغيل واضح.', 'تعرض هذه المساحة إشارات استخدام غير محتوية على بيانات شخصية، وطلبات الخصوصية المفتوحة.'],
};
const supportLabels = { open: 'مفتوح', in_progress: 'قيد المعالجة', resolved: 'تم الحل' };
const auditLabels = { subscription_plan_changed: 'تغيير باقة الاشتراك', invitation_created: 'إنشاء دعوة فريق', invitation_revoked: 'إلغاء دعوة فريق', invitation_accepted: 'قبول دعوة فريق', member_role_changed: 'تغيير صلاحية عضو' };
const timeFormat = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };

const view = ref('overview');
const overview = useQuery('/admin/overview', isAdmin);
const audit = useQuery('/admin/audit', isAdmin);
const operations = useQuery('/admin/operations', isAdmin);
const support = useQuery('/admin/support', isAdmin);
const plans = useQuery('/admin/plans', isAdmin);
const updateSupport = useMutation(({ id, status }) => api.patch(`/admin/support/${id}`, { status }), { onSuccess: () => { toast.success('تم تحديث حالة طلب الدعم'); return invalidate('/admin/support', '/admin/operations'); } });

const blankPlan = () => ({ key: '', name: '', description: '', price: '0', currency: 'SAR', periodMonths: 1, features: '', maxMembers: 1, maxSharedRecords: 0, active: true, sortOrder: 10 });
const planForm = ref(blankPlan());
const editingPlan = ref(null);
const savePlan = useMutation(data => editingPlan.value ? api.patch(`/admin/plans/${editingPlan.value}`, data) : api.post('/admin/plans', data), {
    onSuccess: async () => {
        toast.success(editingPlan.value ? 'تم تحديث الباقة' : 'تم إنشاء الباقة');
        editingPlan.value = null;
        planForm.value = blankPlan();
        await invalidate('/admin/plans', '/subscription');
    },
});

function editPlan(plan) {
    editingPlan.value = plan.id;
    planForm.value = { key: plan.key, name: plan.name, description: plan.description ?? '', price: (plan.priceMinor / 100).toFixed(2), currency: plan.currency, periodMonths: plan.periodMonths, features: (plan.features ?? []).join(String.fromCharCode(10)), maxMembers: plan.maxMembers, maxSharedRecords: plan.maxSharedRecords, active: plan.active, sortOrder: plan.sortOrder };
    window.scrollTo({ top: 0, behavior: 'smooth' });
}

function submitPlan() {
    const form = planForm.value;
    savePlan.mutate({
        ...(editingPlan.value ? {} : { key: form.key.trim().toLowerCase() }),
        name: form.name.trim(), description: form.description.trim(), priceMinor: Math.round(Number(form.price) * 100), currency: form.currency.trim().toUpperCase(), periodMonths: Number(form.periodMonths),
        features: form.features.split(String.fromCharCode(10)).map(feature => feature.trim()).filter(Boolean), maxMembers: Number(form.maxMembers), maxSharedRecords: Number(form.maxSharedRecords), active: Boolean(form.active), sortOrder: Number(form.sortOrder),
    });
}

function togglePlan(plan) {
    editingPlan.value = plan.id;
    savePlan.mutate({ name: plan.name, description: plan.description ?? '', priceMinor: plan.priceMinor, currency: plan.currency, periodMonths: plan.periodMonths, features: plan.features ?? [], maxMembers: plan.maxMembers, maxSharedRecords: plan.maxSharedRecords, active: !plan.active, sortOrder: plan.sortOrder });
}

function cancelPlanEdit() {
    editingPlan.value = null;
    planForm.value = blankPlan();
}

const completedRate = computed(() => {
    const metrics = overview.data?.metrics;

    return metrics?.tasks ? Math.round((metrics.completedTasks / metrics.tasks) * 100) : 0;
});
const metrics = computed(() => [
    { icon: Users, label: 'إجمالي المستخدمين', value: overview.data?.metrics.users ?? 0, detail: 'حسابات مسجلة', tone: 'violet' },
    { icon: ClipboardList, label: 'المهام المسجلة', value: overview.data?.metrics.tasks ?? 0, detail: 'عبر المنصة', tone: 'blue' },
    { icon: Activity, label: 'السجلات الشخصية', value: overview.data?.metrics.records ?? 0, detail: 'بيانات منظمة', tone: 'pink' },
    { icon: CircleCheck, label: 'إنجاز المهام', value: `${completedRate.value}%`, detail: 'مهام مكتملة', tone: 'green' },
]);
const signals = computed(() => [['طلبات خصوصية معلقة', operations.data?.pendingPrivacyRequests], ['طلبات دعم مفتوحة', operations.data?.openSupportRequests], ['أحداث قياس بموافقة', operations.data?.consentedProductEvents]]);
const signOut = () => logout().catch(error => toast.error(error.message));

function auditDetail(metadata) {
    const { fromPlan, toPlan, fromRole, toRole, email, role } = metadata ?? {};
    if (fromPlan || toPlan) return `${fromPlan ?? '—'} ← ${toPlan ?? '—'}`;
    if (fromRole || toRole) return `${fromRole ?? '—'} ← ${toRole ?? '—'}`;

    return email ?? role ?? '';
}
</script>

<template>
    <div v-if="authLoading" class="admin-loading"><Circle class="animate-spin" :size="20" /> جارِ تجهيز مساحة الإدارة...</div>
    <div v-else-if="!isAuthenticated" class="admin-access"><span><ShieldCheck :size="28" /></span><h1>سجّل الدخول أولًا</h1><p>لوحة الإدارة محمية، ويتطلب الوصول إليها حسابًا مخولًا.</p><AppButton @click="startLogin">تسجيل الدخول</AppButton></div>
    <div v-else-if="!isAdmin" class="admin-access"><span><ShieldAlert :size="28" /></span><h1>هذه المساحة مخصصة للإدارة</h1><p>مساحة LIFE OS الخاصة بك متاحة دائمًا، أما هذه اللوحة فتتطلب صلاحية مدير.</p><RouterLink to="/app" class="admin-access-action">العودة إلى مساحة LIFE OS <ArrowLeft :size="16" /></RouterLink></div>
    <div v-else class="admin-page" :dir="dir">
        <aside class="admin-sidebar">
            <RouterLink to="/" class="admin-brand"><span><Sparkles :size="18" /></span><div><b>LIFE OS</b><small>إدارة المنصة</small></div></RouterLink>
            <nav><button v-for="item in views" :key="item.key" :class="{ active: view === item.key }" @click="view = item.key"><component :is="item.icon" :size="17" /> {{ $t(item.label) }}</button></nav>
            <div class="admin-sidebar-bottom"><RouterLink to="/app"><ArrowLeft :size="16" /> فتح مساحة المستخدم</RouterLink><button @click="signOut"><LogOut :size="16" /> تسجيل الخروج</button></div>
        </aside>
        <main class="admin-main">
            <header class="admin-header"><div><span>إدارة المنصة</span><h1>{{ user.name }}</h1></div><div class="admin-header-status"><AppearanceMenu /><i /><span>المنصة تعمل</span><div class="admin-avatar">{{ user.name.slice(0, 2).toUpperCase() }}</div></div></header>
            <section class="admin-overview-copy"><div><h2>{{ $t(copy[view][0]) }}</h2><p>{{ $t(copy[view][1]) }}</p></div><AppButton @click="view = view === 'audit' ? 'overview' : 'audit'"><ScrollText :size="15" /> {{ $t(view === 'audit' ? 'نظرة عامة' : 'سجل التغييرات') }}</AppButton></section>
            <section class="admin-metrics"><div v-if="overview.isLoading" class="admin-loading-card"><Circle class="animate-spin" :size="19" /> جارِ تحميل مؤشرات المنصة...</div><template v-else><article v-for="metric in metrics" :key="metric.label" class="admin-metric" :class="metric.tone"><span><component :is="metric.icon" :size="19" /></span><div><small>{{ $t(metric.label) }}</small><b><CountUp :value="metric.value" /></b><p>{{ $t(metric.detail) }}</p></div></article></template></section>

            <section v-if="view === 'plans'" class="admin-plan-manager">
                <div class="admin-plan-manager-head"><div><span>باقات الاشتراك</span><h2>أنشئ الباقات وحدد مزاياها وأسعارها</h2><p>السعر بالريال، وحدود الفريق تطبق تلقائيًا عند الاشتراك.</p></div><AppButton v-if="editingPlan" variant="outline" @click="cancelPlanEdit">إلغاء التعديل</AppButton></div>
                <form class="admin-plan-form" @submit.prevent="submitPlan">
                    <label><span>اسم الباقة</span><input v-model="planForm.name" required maxlength="64" placeholder="مثال: احترافي" /></label>
                    <label><span>معرّف الباقة</span><input v-model="planForm.key" :disabled="Boolean(editingPlan)" required minlength="2" maxlength="16" pattern="[a-z][a-z0-9_-]*" placeholder="pro_plus" /></label>
                    <label class="wide"><span>وصف مختصر</span><input v-model="planForm.description" maxlength="255" placeholder="لمن تناسب هذه الباقة؟" /></label>
                    <label><span>السعر بالريال</span><input v-model="planForm.price" type="number" min="0" step="0.01" required /></label>
                    <label><span>العملة</span><input v-model="planForm.currency" required maxlength="3" /></label>
                    <label><span>مدة الاشتراك بالأشهر</span><input v-model="planForm.periodMonths" type="number" min="1" max="24" required /></label>
                    <label><span>الحد الأقصى للأعضاء (يشمل المالك)</span><input v-model="planForm.maxMembers" type="number" min="1" max="250" required /></label>
                    <label><span>السجلات المشتركة</span><input v-model="planForm.maxSharedRecords" type="number" min="0" max="100000" required /></label>
                    <label><span>ترتيب العرض</span><input v-model="planForm.sortOrder" type="number" min="0" required /></label>
                    <label class="wide"><span>المزايا (ميزة واحدة في كل سطر)</span><textarea v-model="planForm.features" rows="4" maxlength="1200" placeholder="مزايا الباقة التي ستظهر للمستخدم" /></label>
                    <label class="admin-plan-active"><input v-model="planForm.active" type="checkbox" /><span>إظهار الباقة للمستخدمين والسماح بالاشتراك بها</span></label>
                    <div class="admin-plan-form-actions"><AppButton type="submit" :disabled="savePlan.isPending"><Plus :size="15" /> {{ savePlan.isPending ? 'جارِ الحفظ...' : editingPlan ? 'حفظ التعديلات' : 'إنشاء الباقة' }}</AppButton></div>
                </form>
                <div class="admin-plan-list"><div v-if="plans.isLoading" class="admin-empty">جارِ تحميل الباقات...</div><div v-else-if="plans.isError" class="support-error"><p>تعذر تحميل الباقات.</p><AppButton variant="outline" size="sm" @click="plans.refetch()">إعادة المحاولة</AppButton></div><article v-for="plan in plans.data ?? []" :key="plan.id" class="admin-plan-card">
                    <div class="admin-plan-card-head"><div><span class="admin-plan-key">{{ plan.key }}</span><h3>{{ plan.name }} <small>{{ plan.active ? 'منشورة' : 'مخفية' }}</small></h3><p>{{ plan.description }}</p></div><strong>{{ (plan.priceMinor / 100).toFixed(2) }} {{ plan.currency }} <small>/ {{ plan.periodMonths }} شهر</small></strong></div>
                    <ul><li v-for="feature in plan.features ?? []" :key="feature">{{ feature }}</li></ul>
                    <div class="admin-plan-card-foot"><span>الأعضاء: {{ plan.maxMembers }} · السجلات المشتركة: {{ plan.maxSharedRecords }}</span><div class="support-admin-actions"><button @click="editPlan(plan)">تعديل</button><button v-if="plan.key !== 'free'" :disabled="savePlan.isPending" @click="togglePlan(plan)">{{ plan.active ? 'إخفاء' : 'نشر' }}</button></div></div>
                </article></div>
            </section>
            <section v-else-if="view === 'analytics'" class="admin-grid">
                <article class="admin-panel health-panel"><div class="admin-panel-title"><div><span>خصوصية وتشغيل</span><h3>إشارات تحتاج متابعة</h3></div><LockKeyhole :size="18" /></div><div class="health-list"><span v-if="operations.isLoading"><Circle class="animate-spin" :size="16" /> جارِ التحميل...</span><span v-for="[label, value] in signals" v-else :key="label"><i class="success" /> {{ $t(label) }} <b>{{ value ?? '—' }}</b></span></div></article>
                <article class="admin-panel user-panel"><div class="admin-panel-title"><div><span>طلبات الدعم</span><h3>معالجة داخلية</h3></div><LifeBuoy :size="18" /></div><div class="audit-list"><div v-if="support.isLoading" class="admin-empty"><Circle class="animate-spin" :size="17" /> جارِ التحميل...</div><div v-else-if="support.isError" class="support-error"><p>تعذر تحميل طلبات الدعم. لا تعتبر القائمة الفارغة نتيجة صحيحة حتى تعاد المحاولة.</p><AppButton variant="outline" size="sm" @click="support.refetch()">إعادة المحاولة</AppButton></div><div v-else-if="!support.data?.length" class="admin-empty"><LifeBuoy :size="19" /> لا توجد طلبات دعم حاليًا.</div><article v-for="request in support.data ?? []" :key="request.id"><span class="audit-icon"><LifeBuoy :size="15" /></span><div><b>{{ request.subject }}</b><p>{{ request.userName || request.userEmail }}<small>{{ request.message }}</small></p><div class="support-admin-actions"><button v-for="(label, status) in supportLabels" :key="status" :disabled="updateSupport.isPending" :class="{ active: request.status === status }" @click="updateSupport.mutate({ id: request.id, status })">{{ $t(label) }}</button></div></div></article></div></article>
                <article class="admin-panel user-panel"><div class="admin-panel-title"><div><span>نشاط استخدام مجمّع</span><h3>آخر أحداث لا تتضمن محتوى المستخدم</h3></div></div><div class="audit-list"><article v-for="(event, index) in operations.data?.latestEvents ?? []" :key="index"><span class="audit-icon"><Activity :size="15" /></span><div><b>{{ event.eventType }}</b><p><small>{{ formatDate(event.createdAt, timeFormat) }}</small></p></div></article><div v-if="!operations.data?.latestEvents.length" class="admin-empty"><Activity :size="19" /> لا توجد أحداث موافق عليها بعد.</div></div></article>
            </section>

            <section v-else-if="view === 'audit'" class="admin-panel audit-panel">
                <div class="admin-panel-title"><div><span>سجل تدقيق محمي</span><h3>تغييرات الباقات والصلاحيات</h3></div><span class="audit-count">{{ audit.data?.length ?? 0 }}</span></div>
                <div v-if="audit.isLoading" class="admin-empty"><Circle class="animate-spin" :size="17" /> جارِ التحميل...</div>
                <div v-else-if="audit.isError" class="support-error"><p>تعذر الاتصال</p><AppButton variant="outline" size="sm" @click="audit.refetch()">إعادة المحاولة</AppButton></div>
                <div v-else-if="audit.data?.length" class="audit-list"><article v-for="event in audit.data" :key="event.id"><span class="audit-icon" :class="event.eventType"><ScrollText :size="15" /></span><div><b>{{ $t(auditLabels[event.eventType] ?? 'تغيير إداري') }}</b><p>{{ event.actor?.name || event.actor?.email }}<template v-if="event.target"> ← {{ event.target.name || event.target.email }}</template><small>{{ auditDetail(event.metadata) }}</small></p></div><time>{{ formatDate(event.createdAt, timeFormat) }}</time></article></div>
                <div v-else class="admin-empty"><ScrollText :size="19" /> لا توجد تغييرات موثقة بعد.</div>
            </section>

            <section v-else class="admin-grid">
                <article class="admin-panel user-panel"><div class="admin-panel-title"><div><span>{{ $t(view === 'activity' ? 'سجل النشاط' : 'المستخدمون') }}</span><h3>آخر نشاط للحسابات</h3></div><RouterLink to="/app">فتح مساحة المستخدم <ArrowLeft :size="14" /></RouterLink></div><div class="admin-user-table"><div class="admin-table-head"><span>المستخدم</span><span>الدور</span><span>آخر دخول</span></div><div v-for="account in overview.data?.users ?? []" :key="account.id" class="admin-table-row"><div><span class="table-avatar">{{ account.name.slice(0, 2).toUpperCase() }}</span><span><b>{{ account.name }}</b><small>{{ account.email }}</small></span></div><span class="role-chip" :class="account.role">{{ $t(account.role === 'admin' ? 'مدير' : 'مستخدم') }}</span><time>{{ formatDate(account.lastSignedInAt) }}</time></div><div v-if="!overview.data?.users.length" class="admin-empty">لا توجد حسابات لعرضها حاليًا.</div></div></article>
                <article class="admin-panel health-panel"><div class="admin-panel-title"><div><span>سلامة التشغيل</span><h3>ملخص المنصة</h3></div><Crown :size="18" /></div><div class="health-score"><div class="health-score-ring"><b>{{ completedRate }}</b><small>%</small></div><div><b>تفاعل منظّم</b><p>نسبة المهام المكتملة من إجمالي المهام دون قراءة محتواها.</p></div></div><div class="health-list"><span><i class="success" /> قاعدة البيانات <b>{{ $t(overview.data ? 'متصلة' : '—') }}</b></span><span><i class="success" /> الصلاحيات <b>مفعّلة</b></span></div></article>
            </section>
        </main>
    </div>
</template>
