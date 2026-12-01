<script setup>
import { LoaderCircle, Trash2 } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import { invalidate, useMutation } from '@/lib/query';
import { t } from '@/i18n/locale';
import { toast } from '@/lib/toast';

const props = defineProps({ section: { type: String, required: true } });

const clear = useMutation(() => api.delete(`/examples/${props.section}`), {
    onSuccess: ({ deleted }) => {
        toast.success(deleted ? 'حُذفت أمثلة هذا القسم، وبقيت سجلاتك الأصلية.' : 'لا توجد أمثلة جاهزة لحذفها في هذا القسم.');

        return invalidate('/life', '/tasks', '/plans', '/projects', '/dashboard');
    },
});
function confirmClear() {
    if (window.confirm(t('سيُحذف فقط ما أُضيف من أمثلة جاهزة داخل هذا القسم. لن تُحذف سجلاتك الأصلية. هل تريد المتابعة؟'))) clear.mutate();
}
</script>

<template>
    <AppButton v-if="isAuthenticated" type="button" size="sm" variant="outline" class="clear-examples-button" :disabled="clear.isPending" @click="confirmClear"><LoaderCircle v-if="clear.isPending" class="animate-spin" :size="14" /><Trash2 v-else :size="14" /> حذف أمثلة هذا القسم</AppButton>
</template>
