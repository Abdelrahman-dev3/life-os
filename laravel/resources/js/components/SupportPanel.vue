<script setup>
import { ref } from 'vue';
import { LifeBuoy, Send } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { api } from '@/lib/api';
import { formatDate } from '@/i18n/locale';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { toast } from '@/lib/toast';

const labels = { open: 'مفتوح', in_progress: 'قيد المعالجة', resolved: 'تم الحل' };
const requests = useQuery('/support');
const subject = ref('');
const message = ref('');
const create = useMutation(body => api.post('/support', body), {
    onSuccess: () => {
        subject.value = '';
        message.value = '';
        toast.success('تم إرسال طلب الدعم', { description: 'سيظهر تحديثه داخل حسابك.' });

        return invalidate('/support');
    },
});
function submit() {
    if (subject.value.trim().length < 3 || message.value.trim().length < 10) return toast.error('اكتب عنوانًا واضحًا ووصفًا لا يقل عن 10 أحرف.');
    create.mutate({ subject: subject.value, message: message.value });
}
</script>

<template>
    <section class="support-panel">
        <div class="support-panel-head"><div><span><LifeBuoy :size="16" /> الدعم</span><h2>هل تحتاج مساعدة؟</h2><p>أرسل طلبًا من حسابك. لا تشارك كلمات مرور أو مفاتيح أو معلومات مالية حساسة في الرسالة.</p></div></div>
        <form class="support-form" @submit.prevent="submit"><AppInput v-model="subject" maxlength="180" placeholder="عنوان الطلب" /><textarea v-model="message" maxlength="5000" placeholder="اشرح ما حدث، وما الذي تتوقعه، وأي خطوات تساعدنا على التحقق." /><AppButton type="submit" :disabled="create.isPending"><Send :size="15" /> {{ $t(create.isPending ? 'جارِ الإرسال...' : 'إرسال طلب الدعم') }}</AppButton></form>
        <div class="support-request-list">
            <p v-if="requests.isLoading">جارِ تحميل طلباتك...</p>
            <div v-else-if="requests.isError" class="support-error"><p>تعذر تحميل طلبات الدعم الخاصة بك. لا يعني ذلك أن طلباتك غير موجودة.</p><AppButton type="button" variant="outline" size="sm" @click="requests.refetch()">إعادة المحاولة</AppButton></div>
            <p v-else-if="!requests.data?.length">لا توجد طلبات دعم سابقة في هذا الحساب.</p>
            <article v-for="request in requests.data ?? []" :key="request.id"><div><b>{{ request.subject }}</b><small>{{ formatDate(request.updatedAt) }}</small></div><span class="support-status" :class="request.status">{{ $t(labels[request.status]) }}</span></article>
        </div>
    </section>
</template>
