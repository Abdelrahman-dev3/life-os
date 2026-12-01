<script setup>
import { Download, FileWarning, Palette, ShieldCheck, Trash2, UserRound } from '@lucide/vue';
import AppearanceControls from '@/components/AppearanceControls.vue';
import AppButton from '@/components/ui/AppButton.vue';
import SupportPanel from '@/components/SupportPanel.vue';
import { usePreferences } from '@/composables/usePreferences';
import { api } from '@/lib/api';
import { isAdmin, isAuthenticated, logout, startLogin, user } from '@/lib/auth';
import { useMutation } from '@/lib/query';
import { toast } from '@/lib/toast';

const { preferences, update } = usePreferences();
const signOut = () => logout().catch(error => toast.error(error.message));
const requestPrivacy = useMutation(type => api.post('/privacy/requests', { type }), {
    onSuccess: result => toast.success(result.reused ? 'طلبك قيد المراجعة بالفعل' : 'سُجل طلب الخصوصية', { description: 'سيتطلب التنفيذ مراجعة تشغيلية قبل أي حذف نهائي.' }),
});
const download = useMutation(() => api.get('/privacy/export'), {
    onSuccess: data => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        Object.assign(document.createElement('a'), { href: url, download: `life-os-export-${new Date().toISOString().slice(0, 10)}.json` }).click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        toast.success('تم تنزيل نسخة من بياناتك.');
    },
});
</script>

<template>
    <div class="profile-page">
        <section class="page-heading"><span class="page-kicker"><UserRound :size="14" /> حساب LIFE OS</span><h1>ملفي الشخصي</h1><p>تُستخدم الهوية لتخصيص مساحتك وحماية سجلاتك الشخصية. تبقى يومياتك وصحتك ومالك خاصة ما لم تنشئ سجلًا مشتركًا صراحةً في مساحة الفريق.</p></section>
        <article class="profile-card">
            <div class="profile-avatar">{{ user?.name?.slice(0, 2).toUpperCase() || 'IO' }}</div>
            <div class="profile-details"><h2>{{ user?.name || $t('مرحبًا بك في LIFE OS') }}</h2><p>{{ user?.email || $t('سجّل الدخول لإنشاء مساحة LIFE OS الخاصة بك.') }}</p><span><ShieldCheck :size="14" /> كل السجلات الشخصية التي تضيفها تكون مرتبطة بحسابك.</span></div>
            <AppButton v-if="isAdmin" to="/admin" variant="outline">إدارة المنصة</AppButton>
            <AppButton v-if="isAuthenticated" variant="outline" @click="signOut">تسجيل الخروج</AppButton><AppButton v-else class="life-signin" @click="startLogin">تسجيل الدخول</AppButton>
        </article>
        <section class="privacy-panel appearance-panel"><div><Palette :size="18" /><span>التخصيص</span></div><h2>المظهر وحجم الخط</h2><p>يُحفظ اختيارك على هذا الجهاز.</p><AppearanceControls /></section>
        <template v-if="isAuthenticated">
            <section class="privacy-grid">
                <article class="privacy-panel"><div><ShieldCheck :size="18" /><span>التحكم في البيانات</span></div><h2>الموافقات والقياس</h2><p>لا تسجل LIFE OS أحداث استخدام قابلة للقياس إلا بعد موافقتك. بياناتك الشخصية لا تُستخدم للتحليلات التسويقية.</p><label class="privacy-toggle"><input type="checkbox" :checked="preferences.data?.analyticsConsent" @change="update.mutate({ analyticsConsent: $event.target.checked })"><span><b>مشاركة قياس الاستخدام</b><small>يساعدنا على قياس التهيئة والاحتفاظ دون تضمين محتوى سجلاتك.</small></span></label><label class="privacy-toggle"><input type="checkbox" :checked="preferences.data?.productEmailConsent" @change="update.mutate({ productEmailConsent: $event.target.checked })"><span><b>استلام رسائل المنتج</b><small>تحديثات المنتج والمراجعات الدورية عند ربط خدمة الإرسال مستقبلًا.</small></span></label></article>
                <article class="privacy-panel"><div><Download :size="18" /><span>قابلية النقل</span></div><h2>تنزيل نسخة من بياناتي</h2><p>نزّل ملف JSON يتضمن بياناتك الشخصية: المهام والأهداف والخطط والمشاريع والسجلات والمؤشرات وإعداداتك.</p><AppButton variant="outline" :disabled="download.isPending" @click="download.mutate()"><Download :size="15" /> {{ $t(download.isPending ? 'جارِ تجهيز الملف...' : 'تنزيل بياناتي') }}</AppButton></article>
                <article class="privacy-panel danger-zone"><div><FileWarning :size="18" /><span>حذف الحساب</span></div><h2>طلب حذف الحساب</h2><p>يُسجل الطلب للمراجعة التشغيلية أولًا. لا يُحذف أي محتوى فورًا من المتصفح، ويجب إكمال سياسة الاحتفاظ والنسخ الاحتياطي قبل التنفيذ النهائي.</p><AppButton variant="outline" :disabled="requestPrivacy.isPending" @click="requestPrivacy.mutate('deletion')"><Trash2 :size="15" /> طلب حذف الحساب</AppButton></article>
            </section>
            <SupportPanel />
        </template>
    </div>
</template>
