import { onMounted, onUnmounted, ref, watch } from 'vue';
import { user } from '@/lib/auth';
import { coalesce, readQueue, writeQueue } from '@/lib/taskQueue';

/** Keeps task moves made offline on this device and replays them once the connection returns. */
export function useTaskSync({ send, onRecovered }) {
    const queue = ref([]);
    const isSyncing = ref(false);

    const reload = () => { queue.value = user.value ? readQueue(user.value.id) : []; };

    function save(userId, next) {
        writeQueue(userId, next);
        queue.value = next;
    }

    function defer(update) {
        if (user.value) save(user.value.id, coalesce(readQueue(user.value.id), update));
    }

    async function flush() {
        const userId = user.value?.id;
        if (!userId || isSyncing.value || !navigator.onLine) return;
        isSyncing.value = true;
        let synced = 0;
        try {
            for (const update of readQueue(userId)) {
                try {
                    await send(update);
                    synced += 1;
                } catch (error) {
                    // Deleted or invalid tasks are dropped; anything temporary waits for the next attempt.
                    if (![404, 422].includes(error.status)) break;
                }
                save(userId, readQueue(userId).filter(item => item.taskId !== update.taskId || item.status !== update.status));
            }
        } finally {
            isSyncing.value = false;
        }
        if (synced) onRecovered(synced);
    }

    watch(user, () => { reload(); void flush(); }, { immediate: true });
    onMounted(() => window.addEventListener('online', flush));
    onUnmounted(() => window.removeEventListener('online', flush));

    return { queue, isSyncing, defer, flush };
}
