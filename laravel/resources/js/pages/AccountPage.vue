<script setup>
import { computed, reactive, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ArrowLeft, ShieldCheck, Sparkles } from '@lucide/vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { api } from '@/lib/api';
import { isAuthenticated, login, register } from '@/lib/auth';

const route = useRoute();
const router = useRouter();
const mode = ref(route.query.mode === 'register' ? 'register' : 'login');
const form = reactive({ name: '', email: '', password: '', passwordConfirmation: '', remember: true });
const error = ref('');
const notice = ref('');
const isPending = ref(false);
const isSigningIn = ref(false);

const titles = { login: 'مرحبًا بعودتك.', register: 'أنشئ مساحة', forgot: 'استعادة كلمة المرور' };
const submitLabels = { login: 'تسجيل الدخول', register: 'إنشاء الحساب', forgot: 'إرسال رابط الاستعادة' };
const submitLabel = computed(() => (isPending.value ? 'جارِ التحقق...' : submitLabels[mode.value]));

watch(mode, () => { error.value = ''; notice.value = ''; });

const actions = {
    login: () => login({ email: form.email, password: form.password, remember: form.remember }),
    register: () => register({ name: form.name, email: form.email.trim().toLowerCase(), password: form.password, password_confirmation: form.passwordConfirmation }),
    forgot: async () => { notice.value = (await api.post('/auth/forgot-password', { email: form.email })).message; },
};
async function submit() {
    error.value = '';
    isPending.value = true;
    isSigningIn.value = mode.value !== 'forgot';
    try {
        await actions[mode.value]();
        if (mode.value === 'forgot') return;
        const redirect = String(route.query.redirect ?? '');
        await router.push(/^\/(?![/\\])/.test(redirect) ? redirect : '/app');
    } catch (failure) {
        error.value = failure.message;
        isSigningIn.value = false;
    } finally {
        isPending.value = false;
    }
}
</script>

<template>
    <div v-if="isAuthenticated && !isSigningIn" class="account-page"><div class="floating-appearance"><AppearanceMenu /></div><section><span><Sparkles :size="23" /></span><h1>أنت داخل LIFE OS بالفعل.</h1><p>يمكنك العودة إلى مساحتك الشخصية ومتابعة إيقاعك من حيث توقفت.</p><RouterLink to="/app" class="account-primary">فتح مساحتي <ArrowLeft :size="16" /></RouterLink></section></div>
    <div v-else class="account-page"><div class="floating-appearance"><AppearanceMenu /></div>
        <section>
            <span><ShieldCheck :size="23" /></span>
            <p class="account-kicker">وصول آمن إلى LIFE OS</p>
            <h1>{{ $t(titles[mode]) }}<template v-if="mode === 'register'"><br>تتحرك معك.</template></h1>
            <form class="auth-form" @submit.prevent="submit">
                <label v-if="mode === 'register'">الاسم<input v-model="form.name" autocomplete="name" required maxlength="120"></label>
                <label>البريد الإلكتروني<input v-model="form.email" type="email" dir="ltr" autocomplete="email" required maxlength="255"></label>
                <label v-if="mode !== 'forgot'">كلمة المرور<input v-model="form.password" type="password" dir="ltr" :autocomplete="mode === 'login' ? 'current-password' : 'new-password'" required :minlength="mode === 'register' ? 8 : undefined"></label>
                <label v-if="mode === 'register'">تأكيد كلمة المرور<input v-model="form.passwordConfirmation" type="password" dir="ltr" autocomplete="new-password" required></label>
                <label v-if="mode === 'login'" class="auth-remember"><input v-model="form.remember" type="checkbox"> تذكرني على هذا الجهاز</label>
                <p v-if="error" class="auth-error" role="alert">{{ error }}</p>
                <p v-if="notice" class="auth-notice" role="status">{{ notice }}</p>
                <AppButton class="account-primary" :disabled="isPending">{{ $t(submitLabel) }}</AppButton>
            </form>
            <nav class="auth-links">
                <button v-if="mode !== 'register'" type="button" @click="mode = 'register'">إنشاء حساب مجانًا</button>
                <button v-if="mode !== 'login'" type="button" @click="mode = 'login'">لديك حساب؟ سجّل الدخول</button>
                <button v-if="mode === 'login'" type="button" @click="mode = 'forgot'">نسيت كلمة المرور؟</button>
                <RouterLink to="/">العودة إلى الصفحة الرئيسية</RouterLink>
            </nav>
            <small>تبقى سجلاتك مرتبطة بحسابك فقط.</small>
        </section>
    </div>
</template>
