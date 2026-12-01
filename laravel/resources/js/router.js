import { createRouter, createWebHistory } from 'vue-router';
import LifeShell from '@/components/LifeShell.vue';
import MarketingPage from '@/pages/MarketingPage.vue';
import { LIFE_MODULES } from '@/lib/lifeModules';

const modulePages = LIFE_MODULES.filter(module => !['planning', 'projects'].includes(module.key));

const PAGE_LEAVE_MS = 150;

const router = createRouter({
    history: createWebHistory(),
    scrollBehavior(to, from, saved) {
        if (to.hash) return { el: to.hash, behavior: 'smooth' };

        // Jump only once the old page has faded out.
        return new Promise(resolve => { setTimeout(() => resolve({ ...(saved ?? { top: 0 }), behavior: 'instant' }), PAGE_LEAVE_MS); });
    },
    routes: [
        { path: '/', component: MarketingPage },
        { path: '/account', component: () => import('@/pages/AccountPage.vue') },
        { path: '/reset-password', component: () => import('@/pages/ResetPasswordPage.vue') },
        { path: '/invite/:token', component: () => import('@/pages/InviteAcceptPage.vue') },
        { path: '/admin', component: () => import('@/pages/AdminPage.vue') },
        {
            path: '/',
            component: LifeShell,
            children: [
                { path: 'app', component: () => import('@/pages/HomePage.vue') },
                { path: 'analytics', component: () => import('@/pages/AnalyticsPage.vue') },
                { path: 'tasks', component: () => import('@/pages/TasksPage.vue') },
                { path: 'profile', component: () => import('@/pages/ProfilePage.vue') },
                { path: 'team', component: () => import('@/pages/TeamPage.vue') },
                { path: 'billing', component: () => import('@/pages/BillingPage.vue') },
                { path: 'plan', component: () => import('@/pages/PlanningPage.vue') },
                { path: 'projects', component: () => import('@/pages/ProjectsPage.vue') },
                ...modulePages.map(module => ({ path: module.path.slice(1), component: () => import('@/pages/ModulePage.vue'), props: { moduleKey: module.key } })),
                { path: ':pathMatch(.*)*', component: () => import('@/pages/NotFoundPage.vue') },
            ],
        },
    ],
});

/** Fetches the remaining page chunks while the browser is idle, so later navigation is instant. */
export function preloadPages() {
    const load = () => router.getRoutes().forEach(route => {
        const page = route.components?.default;
        if (typeof page === 'function') page().catch(() => {});
    });
    if ('requestIdleCallback' in window) requestIdleCallback(load, { timeout: 4000 });
    else setTimeout(load, 2000);
}

export default router;
