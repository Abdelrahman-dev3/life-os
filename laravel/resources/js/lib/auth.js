import { computed, reactive } from 'vue';
import router from '@/router';
import { api, configureApi } from './api';
import { clearOfflineData } from './offlineData';
import { clearQueries } from './query';

const state = reactive({ user: null, loading: true });

export const user = computed(() => state.user);
export const authLoading = computed(() => state.loading);
export const isAuthenticated = computed(() => Boolean(state.user));
export const isAdmin = computed(() => state.user?.role === 'admin');

configureApi({
    accountId: () => state.user?.id ?? '',
    onUnauthorized: () => {
        if (!state.user) return;
        state.user = null;
        clearQueries();
        void clearOfflineData();
    },
});

export async function loadUser() {
    try {
        state.user = (await api.get('/auth/me')).user;
    } catch {
        state.user = null;
    } finally {
        state.loading = false;
    }
}

async function signIn(path, credentials) {
    const result = await api.post(path, credentials);
    clearQueries();
    await clearOfflineData();
    state.user = result.user;
    // Stores the signed-in identity so the app also opens offline.
    void api.get('/auth/me').catch(() => {});
}

export const login = credentials => signIn('/auth/login', credentials);
export const register = details => signIn('/auth/register', details);

export async function logout() {
    try {
        await api.post('/auth/logout');
    } catch (error) {
        if (error.status !== 401) throw error;
    }
    state.user = null;
    clearQueries();
    await clearOfflineData();
    await router.push('/');
}

export function startLogin() {
    const { fullPath, path } = router.currentRoute.value;
    void router.push({ path: '/account', query: path === '/' || path === '/account' ? {} : { redirect: fullPath } });
}
