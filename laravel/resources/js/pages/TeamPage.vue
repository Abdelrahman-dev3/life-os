<script setup>
import { computed, reactive, ref } from 'vue';
import { Activity, ClipboardList, Crown, Link2, LockKeyhole, Mail, Plus, ShieldCheck, UserPlus, UsersRound, X } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import SkeletonCards from '@/components/ui/SkeletonCards.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { formatDate } from '@/i18n/locale';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { planLabels, roleLabels } from '@/lib/labels';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const statusLabels = { planned: 'مخطط', active: 'قيد التنفيذ', completed: 'مكتمل', archived: 'مؤرشف' };
const typeLabels = { task: 'مهمة', goal: 'هدف', project: 'مشروع', note: 'ملاحظة' };
const timeFormat = { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' };

const team = useQuery('/team', isAuthenticated);
const shared = useQuery('/workspace/records', isAuthenticated);
const entitlements = useQuery('/workspace/entitlements', isAuthenticated);
const isInviteOpen = ref(false);
const isRecordOpen = ref(false);
const inviteForm = reactive({ email: '', role: 'editor' });
const recordForm = reactive({ title: '', type: 'task' });

const isOwner = computed(() => team.data?.currentRole === 'owner');
const canManage = computed(() => isOwner.value || team.data?.currentRole === 'manager');
const canInvite = computed(() => canManage.value && entitlements.data?.canInvite);
const canWrite = computed(() => entitlements.data?.canCreateSharedRecords && entitlements.data.role !== 'viewer');
const canEditMember = member => member.role !== 'owner' && (isOwner.value || (canManage.value && member.role !== 'manager'));
const assignableRoles = computed(() => (isOwner.value ? ['manager', 'editor', 'viewer'] : ['editor', 'viewer']));

const refresh = () => invalidate('/team', '/workspace');
const copyLink = async token => {
    try {
        await navigator.clipboard.writeText(`${window.location.origin}/invite/${token}`);

        return true;
    } catch {
        return false;
    }
};
async function copyInvitation(invitation) {
    if (await copyLink(invitation.token)) toast.success('تم نسخ رابط الدعوة');
    else toast.error('تعذر النسخ من هذا المتصفح.');
}
const invite = useMutation(values => api.post('/team/invitations', values), {
    onSuccess: async ({ token }) => {
        isInviteOpen.value = false;
        inviteForm.email = '';
        const copied = await copyLink(token);
        toast.success(copied ? 'تم إنشاء الدعوة ونسخ رابطها' : 'تم إنشاء الدعوة', { description: copied ? 'أرسله للعضو ليقبله بالحساب نفسه.' : 'يمكنك نسخ الرابط من قائمة الدعوات المعلقة.' });
        await refresh();
    },
});
const updateRole = useMutation(({ id, role }) => api.patch(`/team/members/${id}`, { role }), { onSuccess: () => { toast.success('تم تحديث دور العضو'); return refresh(); } });
const revoke = useMutation(id => api.delete(`/team/invitations/${id}`), { onSuccess: () => { toast.success('تم إلغاء الدعوة'); return refresh(); } });
const createRecord = useMutation(values => api.post('/workspace/records', values), { onSuccess: () => { recordForm.title = ''; isRecordOpen.value = false; toast.success('أُضيف سجل العمل المشترك'); return refresh(); } });
const updateRecord = useMutation(({ id, status }) => api.patch(`/workspace/records/${id}`, { status }), { onSuccess: refresh });
</script>

<template>
    <div v-if="!isAuthenticated" class="team-access"><span><ShieldCheck :size="26" /></span><h1>ابنِ مساحتك أولًا</h1><p>أنشئ حسابك أو سجّل الدخول لإدارة فريقك ودعوة الأعضاء بصلاحيات آمنة.</p><AppButton @click="startLogin">إنشاء حساب أو تسجيل الدخول</AppButton></div>
    <div v-else class="team-page">
        <section class="team-hero"><div><span><UsersRound :size="15" /> مساحة التعاون</span><h1>فريقك، على إيقاع واحد.</h1><p>سجل العمل المشترك منفصل عن حياتك الشخصية، ولا يُظهر إلا ما تختار إنشاءه داخل مساحة الفريق.</p></div><AppButton :disabled="!canInvite" @click="isInviteOpen = true"><UserPlus :size="16" /> دعوة عضو</AppButton></section>
        <SkeletonCards v-if="team.isLoading" :count="3" label="جارِ تجهيز فريقك..." />
        <div v-else-if="team.isError" class="module-empty"><h3>تعذر الاتصال</h3><AppButton @click="team.refetch()">إعادة المحاولة</AppButton></div>
        <template v-else-if="team.data">
            <section class="team-summary">
                <article><span class="summary-icon purple"><UsersRound :size="18" /></span><div><small>الأعضاء</small><b>{{ team.data.members.length }}</b><p>الحد: {{ entitlements.data?.maxMembers ?? 1 }}</p></div></article>
                <article><span class="summary-icon blue"><Mail :size="18" /></span><div><small>دعوات معلقة</small><b>{{ team.data.invitations.length }}</b><p>صالحة لسبعة أيام</p></div></article>
                <article><span class="summary-icon gold"><Crown :size="18" /></span><div><small>الباقة الحالية</small><b>{{ $t(planLabels[team.data.workspace.plan]) }}</b><p>دورك: {{ $t(roleLabels[team.data.currentRole]) }}</p></div></article>
            </section>
            <section class="team-panel shared-records">
                <div class="team-panel-head"><div><span>التعاون المشترك</span><h2>أولويات ومشاريع الفريق</h2><p>لا تُنسخ أي مهمة أو يومية شخصية إلى هذه المساحة.</p></div><AppButton v-if="canWrite" @click="isRecordOpen = true"><Plus :size="15" /> سجل مشترك</AppButton></div>
                <div v-if="entitlements.data?.canCreateSharedRecords" class="shared-record-list">
                    <article v-for="record in shared.data?.records ?? []" :key="record.id"><span class="shared-record-type" :class="record.type">{{ $t(typeLabels[record.type]) }}</span><div><b>{{ record.title }}</b><small>أضيف إلى مساحة الفريق · {{ $t(statusLabels[record.status]) }}</small></div><select v-if="canWrite" aria-label="الحالة" :value="record.status" @change="updateRecord.mutate({ id: record.id, status: $event.target.value })"><option v-for="(label, value) in statusLabels" :key="value" :value="value">{{ $t(label) }}</option></select><span v-else class="team-role viewer">{{ $t(statusLabels[record.status]) }}</span></article>
                    <div v-if="!shared.data?.records.length" class="team-empty"><ClipboardList :size="20" /> لا توجد عناصر مشتركة بعد. أضف أول أولوية تخص الفريق فقط.</div>
                </div>
                <div v-else class="team-upgrade-note"><LockKeyhole :size="17" /><div><b>التعاون على السجلات متاح ضمن باقة فريق.</b><p>تبقى مساحة العضوية واضحة، بينما تتطلب العناصر المشتركة باقة فريق مفعّلة.</p></div></div>
            </section>
            <section class="team-panel workspace-activity">
                <div class="team-panel-head"><div><span>نشاط التعاون</span><h2>آخر ما حدث في العناصر المشتركة</h2></div></div>
                <div v-if="shared.data?.activities.length" class="workspace-activity-list"><article v-for="item in shared.data.activities" :key="item.id"><span><Activity :size="14" /></span><div><b>{{ item.actorName || item.actorEmail || $t('عضو في الفريق') }}</b><p>{{ $t(item.action === 'created' ? 'أضاف سجلًا مشتركًا' : 'حدّث حالة سجل مشترك') }} · {{ formatDate(item.createdAt, timeFormat) }}</p></div></article></div>
                <div v-else class="team-empty"><Activity :size="20" /> سيظهر هنا نشاط السجلات المشتركة عند بدء التعاون.</div>
            </section>
            <section class="team-panel">
                <div class="team-panel-head"><div><span>الأعضاء</span><h2>من يملك صلاحية داخل مساحتك</h2></div><AppButton v-if="canInvite" variant="outline" @click="isInviteOpen = true"><UserPlus :size="15" /> دعوة عضو</AppButton></div>
                <div class="team-members"><article v-for="member in team.data.members" :key="member.id"><span class="member-avatar">{{ member.name?.slice(0, 2).toUpperCase() || 'LO' }}</span><div class="member-copy"><b>{{ member.name }}</b><small>{{ member.email }}</small></div><span class="team-role" :class="member.role">{{ $t(roleLabels[member.role]) }}</span><select v-if="canEditMember(member)" aria-label="الدور" :value="member.role" @change="updateRole.mutate({ id: member.id, role: $event.target.value })"><option v-for="role in assignableRoles" :key="role" :value="role">{{ $t(roleLabels[role]) }}</option></select></article></div>
            </section>
            <section class="team-panel pending-invites">
                <div class="team-panel-head"><div><span>الدعوات</span><h2>دعوات بانتظار القبول</h2></div></div>
                <div v-if="team.data.invitations.length" class="team-invites"><article v-for="invitation in team.data.invitations" :key="invitation.id"><div><b>{{ invitation.email }}</b><small>{{ $t(roleLabels[invitation.role]) }} · {{ formatDate(invitation.expiresAt) }}</small></div><div v-if="canManage" class="invite-actions"><button title="نسخ رابط الدعوة" aria-label="نسخ رابط الدعوة" @click="copyInvitation(invitation)"><Link2 :size="15" /></button><button class="danger" title="إلغاء الدعوة" aria-label="إلغاء الدعوة" @click="revoke.mutate(invitation.id)"><X :size="16" /></button></div></article></div>
                <div v-else class="team-empty"><Mail :size="20" /> لا توجد دعوات معلقة حاليًا.</div>
            </section>
        </template>
        <AppDialog v-model:open="isInviteOpen" class="entry-dialog" title="دعوة عضو جديد" description="تتطلب الدعوات باقة فريق، وتظل السجلات الشخصية خاصة حتى ينشئ الأعضاء عنصرًا مشتركًا صراحةً.">
            <form class="entry-form" @submit.prevent="invite.mutate({ ...inviteForm })"><label class="form-field"><span>البريد الإلكتروني</span><AppInput v-model="inviteForm.email" type="email" focus required placeholder="name@example.com" /></label><label class="form-field"><span>الصلاحية</span><select v-model="inviteForm.role"><option v-for="role in assignableRoles" :key="role" :value="role">{{ $t(roleLabels[role]) }}</option></select></label><AppButton :disabled="invite.isPending" class="entry-submit">{{ $t(invite.isPending ? 'جارِ الإنشاء...' : 'إنشاء رابط الدعوة') }}<Link2 :size="15" /></AppButton></form>
        </AppDialog>
        <AppDialog v-model:open="isRecordOpen" class="entry-dialog" title="إضافة سجل عمل مشترك" description="استخدمه لمهمة أو هدف أو مشروع يخص الفريق. لا تضف بيانات صحية أو مالية أو يوميات شخصية.">
            <form class="entry-form" @submit.prevent="recordForm.title.trim() && createRecord.mutate({ ...recordForm })"><label class="form-field"><span>العنوان</span><AppInput v-model="recordForm.title" focus maxlength="255" placeholder="مثال: مراجعة خطة الإطلاق" /></label><label class="form-field"><span>النوع</span><select v-model="recordForm.type"><option v-for="(label, key) in typeLabels" :key="key" :value="key">{{ $t(label) }}</option></select></label><AppButton :disabled="createRecord.isPending" class="entry-submit">{{ $t(createRecord.isPending ? 'جارِ الحفظ...' : 'إضافة إلى مساحة الفريق') }}<Plus :size="15" /></AppButton></form>
        </AppDialog>
    </div>
</template>
