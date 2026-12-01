<script setup>
import { ref, watch } from 'vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import { api } from '@/lib/api';
import { user } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';
import { storage } from '@/lib/storage';
import { toast } from '@/lib/toast';

const dismissedKey = `life-os-examples-dismissed:${user.value.id}`;
const isOpen = ref(false);
const status = useQuery('/examples');

watch(() => status.data, data => { if (data && !data.initialized && storage.get(dismissedKey) !== '1') isOpen.value = true; }, { immediate: true });

const initialize = useMutation(() => api.post('/examples'), {
    onSuccess: ({ created }) => {
        isOpen.value = false;
        toast.success(created ? 'أُضيفت أمثلة بداية قابلة للتعديل داخل أقسامك.' : 'تمت تهيئة أمثلة البداية في حسابك مسبقًا.');

        return invalidate('/life', '/tasks', '/plans', '/projects', '/dashboard', '/analytics', '/notifications');
    },
});
function dismiss() {
    isOpen.value = false;
    storage.set(dismissedKey, '1');
}
</script>

<template>
    <AppDialog v-model:open="isOpen" class="entry-dialog" title="ابدأ بأمثلة عملية جاهزة" description="سأضيف سجلات قابلة للتعديل مباشرة داخل أقسامك: مهام، خطط، صحة، دين، مالية ومشاريع. لن يتم إنشاء أي بيانات قبل موافقتك.">
        <div class="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><AppButton variant="outline" @click="dismiss">ليس الآن</AppButton><AppButton :disabled="initialize.isPending" @click="initialize.mutate()">{{ $t(initialize.isPending ? 'جارِ الإضافة...' : 'إضافة الأمثلة إلى حسابي') }}</AppButton></div>
    </AppDialog>
</template>
