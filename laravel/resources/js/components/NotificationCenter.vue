<script setup>
import { computed } from 'vue';
import { useRouter } from 'vue-router';
import { Bell, CheckCheck, Circle, ExternalLink } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import { usePopover } from '@/composables/usePopover';
import { api } from '@/lib/api';
import { formatDate } from '@/i18n/locale';
import { invalidate, useMutation, useQuery } from '@/lib/query';

const router = useRouter();
const { root, isOpen } = usePopover();
const notifications = useQuery('/notifications');
const refresh = () => invalidate('/notifications');
const markRead = useMutation(id => api.post(`/notifications/${id}/read`), { onSuccess: refresh });
const markAll = useMutation(() => api.post('/notifications/read-all'), { onSuccess: refresh });
const items = computed(() => notifications.data ?? []);
const unread = computed(() => items.value.filter(item => !item.readAt).length);

function toggle() {
    isOpen.value = !isOpen.value;
    if (isOpen.value) notifications.refetch();
}
function openItem(item) {
    if (!item.readAt) markRead.mutate(item.id);
    isOpen.value = false;
    if (item.route) void router.push(item.route);
}
</script>

<template>
    <div ref="root" class="notification-wrap">
        <button class="life-icon-button notification-trigger" aria-label="التنبيهات" :aria-expanded="isOpen" @click="toggle"><Bell :size="17" /><span v-if="unread" class="notification-count">{{ unread > 9 ? '9+' : unread }}</span></button>
        <Transition name="pop"><div v-if="isOpen" class="notification-menu">
            <div class="notification-menu-head"><div><b>التنبيهات</b><small>{{ unread ? `${unread} ${$t('تحتاج انتباهك')}` : $t('كل شيء تحت السيطرة') }}</small></div><AppButton variant="ghost" size="sm" :disabled="!unread || markAll.isPending" @click="markAll.mutate()"><CheckCheck :size="15" /> قراءة الكل</AppButton></div>
            <div class="notification-list">
                <div v-if="notifications.isLoading" class="notification-empty"><Circle class="animate-spin" :size="16" /> جارِ التحميل...</div>
                <div v-else-if="notifications.isError" class="notification-empty"><span>تعذر تحميل التنبيهات.</span><button @click="notifications.refetch()">إعادة المحاولة</button></div>
                <div v-else-if="!items.length" class="notification-empty"><Bell :size="19" /> لا توجد تنبيهات حتى الآن.</div>
                <button v-for="item in items" :key="item.id" class="notification-item" :class="item.readAt ? 'read' : 'unread'" @click="openItem(item)"><span class="notification-type" :class="item.type"><Bell :size="14" /></span><span><b>{{ item.title }}</b><small>{{ item.message }}</small><time>{{ formatDate(item.createdAt) }}</time></span><ExternalLink v-if="item.route" :size="13" /></button>
            </div>
        </div></Transition>
    </div>
</template>
