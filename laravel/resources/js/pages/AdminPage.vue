<script setup>
import { computed, ref } from 'vue';
import { Activity, ArrowLeft, ChartColumn, Circle, CircleCheck, ClipboardList, Crown, LayoutDashboard, LifeBuoy, LockKeyhole, LogOut, ScrollText, ShieldAlert, ShieldCheck, Sparkles, Users } from '@lucide/vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import AppButton from '@/components/ui/AppButton.vue';
import CountUp from '@/components/ui/CountUp.vue';
import { dir, formatDate } from '@/i18n/locale';
import { api } from '@/lib/api';
import { authLoading, isAdmin, isAuthenticated, logout, startLogin, user } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const views = [{ key: 'overview', label: 'نظرة عامة', icon: LayoutDashboard }, { key: 'users', label: 'المستخدمون', icon: Users }, { key: 'activity', label: 'نشاط المنصة', icon: ClipboardList }, { key: 'audit', label: 'سجل التغييرات', icon: ScrollText }, { key: 'analytics', label: 'القياس والتشغيل', icon: ChartColumn }];
const copy = {
    overview: ['مؤشرات المنصة، بلا ضوضاء.', 'تابع نمو مجتمع LIFE OS ونشاطه التشغيلي من مساحة مستقلة.'],
    users: ['المستخدمون في صورة واحدة.', 'اعرض أحدث الحسابات والأدوار وسجل الدخول الأخير.'],
    activity: ['نبض المنصة في الوقت المناسب.', 'تابع أحجام المهام والسجلات دون الاطلاع على محتواها الخاص.'],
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
const updateSupport = useMutation(({ id, status }) => api.patch(`/admin/support/${id}`, { status }), { onSuccess: () => { toast.success('تم تحديث حالة طلب الدعم'); return invalidate('/admin/support', '/admin/operations'); } });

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

            <section v-if="view === 'analytics'" class="admin-grid">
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
