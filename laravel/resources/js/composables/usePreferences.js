import { api } from '@/lib/api';
import { isAuthenticated } from '@/lib/auth';
import { invalidate, useMutation, useQuery } from '@/lib/query';

export function usePreferences() {
    const preferences = useQuery('/preferences', isAuthenticated);
    const update = useMutation(changes => api.patch('/preferences', changes), { onSuccess: () => invalidate('/preferences') });
    // Usage measurement must never interrupt the user.
    const track = eventType => api.post('/product-events', { eventType }).catch(() => {});

    return { preferences, update, track };
}
