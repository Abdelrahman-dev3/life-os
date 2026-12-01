<script setup>
import { reactive, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { ShieldCheck } from '@lucide/vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import AppButton from '@/components/ui/AppButton.vue';
import { api } from '@/lib/api';
import { toast } from '@/lib/toast';

const route = useRoute();
const router = useRouter();
const form = reactive({ password: '', confirmation: '' });
const error = ref('');
const isPending = ref(false);

async function submit() {
    error.value = '';
    isPending.value = true;
    try {
        const { message } = await api.post('/auth/reset-password', { token: route.query.token, email: route.query.email, password: form.password, password_confirmation: form.confirmation });
        toast.success(message);
        await router.push('/account');
    } catch (failure) {
        error.value = failure.message;
    } finally {
        isPending.value = false;
    }
}
</script>

<template>
    <div class="account-page"><div class="floating-appearance"><AppearanceMenu /></div>
        <section>
            <span><ShieldCheck :size="23" /></span>
            <h1>كلمة مرور جديدة</h1>
            <form class="auth-form" @submit.prevent="submit">
                <label>كلمة المرور<input v-model="form.password" type="password" dir="ltr" autocomplete="new-password" required minlength="8"></label>
                <label>تأكيد كلمة المرور<input v-model="form.confirmation" type="password" dir="ltr" autocomplete="new-password" required></label>
                <p v-if="error" class="auth-error" role="alert">{{ error }}</p>
                <AppButton class="account-primary" :disabled="isPending">حفظ كلمة المرور</AppButton>
            </form>
        </section>
    </div>
</template>
