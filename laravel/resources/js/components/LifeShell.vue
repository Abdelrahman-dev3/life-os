<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { Brain, Menu, PanelLeftClose, Sparkles, X } from '@lucide/vue';
import AppearanceQuick from '@/components/AppearanceQuick.vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppDialog from '@/components/ui/AppDialog.vue';
import ExamplesInitializer from '@/components/ExamplesInitializer.vue';
import GlobalSearch from '@/components/GlobalSearch.vue';
import LanguageSwitcher from '@/components/LanguageSwitcher.vue';
import LifeAssistantPanel from '@/components/LifeAssistantPanel.vue';
import LifeNav from '@/components/LifeNav.vue';
import NotificationCenter from '@/components/NotificationCenter.vue';
import OnboardingNudge from '@/components/OnboardingNudge.vue';
import { dir } from '@/i18n/locale';
import { authLoading, isAuthenticated, logout, startLogin, user } from '@/lib/auth';
import { toast } from '@/lib/toast';

const isMobileOpen = ref(false);
const isAssistantOpen = ref(false);
const isSearchOpen = ref(false);
const initials = computed(() => user.value?.name?.split(' ').map(part => part[0]).join('').slice(0, 2).toUpperCase() || 'IO');

const onKeydown = event => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') { event.preventDefault(); isSearchOpen.value = true; } };
onMounted(() => window.addEventListener('keydown', onKeydown));
onUnmounted(() => window.removeEventListener('keydown', onKeydown));

const signOut = () => logout().catch(error => toast.error(error.message));
</script>

<template>
    <div class="life-app" :dir="dir">
        <ExamplesInitializer v-if="isAuthenticated" :key="user.id" />
        <aside class="life-sidebar">
            <div class="life-brand"><span class="life-brand-mark"><Sparkles :size="18" /></span><span><strong>LIFE OS</strong><small>نظامك الشخصي</small></span></div>
            <LifeNav />
            <div class="life-sidebar-footer"><AppearanceQuick /><RouterLink to="/profile" class="life-profile-link" active-class="active"><span class="life-avatar">{{ initials }}</span><span><strong>{{ user?.name || $t('مساحتك الخاصة') }}</strong><small>{{ $t(isAuthenticated ? 'بياناتك محفوظة' : 'وضع الاستعراض') }}</small></span></RouterLink></div>
        </aside>

        <Transition name="drawer"><div v-if="isMobileOpen" class="life-mobile-drawer">
            <div class="life-mobile-shade" @click="isMobileOpen = false" />
            <div class="life-mobile-panel">
                <div class="flex items-center justify-between"><div class="life-brand"><span class="life-brand-mark"><Sparkles :size="18" /></span><strong>LIFE OS</strong></div><button class="life-icon-button" aria-label="إغلاق" @click="isMobileOpen = false"><X :size="18" /></button></div>
                <LifeNav @navigate="isMobileOpen = false" />
                <AppearanceQuick />
                <RouterLink to="/profile" class="life-profile-link" @click="isMobileOpen = false"><span class="life-avatar">{{ initials }}</span><span><strong>{{ user?.name || $t('مساحتك الخاصة') }}</strong></span></RouterLink>
            </div>
        </div></Transition>

        <section class="life-main">
            <header class="life-topbar">
                <div class="flex items-center gap-2">
                    <button class="life-menu-button" aria-label="فتح القائمة" @click="isMobileOpen = true"><Menu :size="19" /></button>
                    <button class="life-command" @click="isSearchOpen = true"><span>البحث في LIFE OS</span><kbd>Ctrl K</kbd></button>
                </div>
                <div class="life-topbar-actions">
                    <AppearanceMenu />
                    <NotificationCenter v-if="isAuthenticated" />
                    <LanguageSwitcher />
                    <span v-if="authLoading" class="text-xs text-slate-500 dark:text-slate-400">...</span>
                    <button v-else-if="isAuthenticated" class="life-icon-button" title="تسجيل الخروج" aria-label="تسجيل الخروج" @click="signOut"><PanelLeftClose :size="17" /></button>
                    <AppButton v-else class="life-signin" @click="startLogin">تسجيل الدخول</AppButton>
                </div>
            </header>
            <div class="life-content"><OnboardingNudge v-if="isAuthenticated" /><RouterView v-slot="{ Component, route }"><Transition name="page" mode="out-in"><component :is="Component" :key="route.path" /></Transition></RouterView></div>
        </section>

        <button class="life-ai-button" @click="isAssistantOpen = true"><Brain :size="18" /><span>مساعد LIFE</span></button>
        <GlobalSearch v-model:open="isSearchOpen" />
        <AppDialog v-model:open="isAssistantOpen" class="life-ai-dialog" title="مساعد LIFE"><template #icon><Brain :size="18" class="text-indigo-600 dark:text-indigo-300" /></template><LifeAssistantPanel @close="isAssistantOpen = false" /></AppDialog>
    </div>
</template>
