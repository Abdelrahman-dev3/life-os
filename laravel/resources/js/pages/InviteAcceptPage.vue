<script setup>
import { useRoute, useRouter } from 'vue-router';
import { CircleCheck, Link2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { api } from '@/lib/api';
import { authLoading, isAuthenticated, startLogin } from '@/lib/auth';
import { invalidate, useMutation } from '@/lib/query';
import { toast } from '@/lib/toast';

const route = useRoute();
const router = useRouter();
const accept = useMutation(() => api.post('/team/invitations/accept', { token: route.params.token }), {
    onSuccess: async () => {
        toast.success('تم الانضمام إلى مساحة الفريق');
        await invalidate('/team', '/workspace', '/subscription');
        await router.push('/team');
    },
});
</script>

<template>
    <div v-if="!authLoading && !isAuthenticated" class="invite-page"><span><Link2 :size="25" /></span><h1>دعوة إلى مساحة LIFE OS</h1><p>سجّل الدخول بالحساب المرتبط بالبريد الذي استلم الدعوة، ثم أكمل الانضمام بأمان.</p><AppButton @click="startLogin">تسجيل الدخول للقبول</AppButton></div>
    <div v-else-if="!authLoading" class="invite-page"><span><CircleCheck :size="25" /></span><h1>انضم إلى الفريق</h1><p>راجع الدعوة ثم أضف هذه المساحة إلى حسابك. ستظل صلاحيتك قابلة للإدارة من مالك المساحة.</p><AppButton :disabled="accept.isPending" @click="accept.mutate()">{{ $t(accept.isPending ? 'جارِ القبول...' : 'قبول الدعوة') }}</AppButton><RouterLink to="/app">العودة إلى مساحتي</RouterLink></div>
</template>
