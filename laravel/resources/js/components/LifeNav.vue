<script setup>
import { nextTick, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { useRoute } from 'vue-router';
import { ChartColumn, CreditCard, House, ListTodo, UserPlus } from '@lucide/vue';
import { LIFE_MODULES } from '@/lib/lifeModules';
import { moduleIcons } from '@/lib/moduleIcons';

defineEmits(['navigate']);

const groups = [
    { items: [{ path: '/app', label: 'لوحة القيادة', icon: House }, { path: '/analytics', label: 'التحليلات', icon: ChartColumn }] },
    { heading: 'مساحتي', items: [{ path: '/tasks', label: 'مهامي', icon: ListTodo }, ...LIFE_MODULES.map(module => ({ path: module.path, label: module.label, icon: moduleIcons[module.key] }))] },
    { heading: 'التعاون والاشتراك', items: [{ path: '/team', label: 'فريقي', icon: UserPlus }, { path: '/billing', label: 'الاشتراك والباقات', icon: CreditCard }] },
];

/** One highlight glides between links: it follows the hovered or focused link and rests on the current page. */
const route = useRoute();
const nav = ref(null);
const pill = reactive({ top: 0, height: 0, isVisible: false, isHover: false });
let observer = null;

function moveTo(link, isHover) {
    if (!link) { pill.isVisible = false; return; }
    Object.assign(pill, { top: link.offsetTop, height: link.offsetHeight, isVisible: true, isHover });
}
const rest = () => moveTo(nav.value?.querySelector('.life-nav-link.active'), false);
function follow(event) {
    const link = event.target.closest('.life-nav-link');
    if (link) moveTo(link, !link.classList.contains('active'));
}

watch(() => route.path, () => nextTick(rest));
onMounted(() => {
    observer = new ResizeObserver(rest);
    observer.observe(nav.value);
});
onUnmounted(() => observer?.disconnect());
</script>

<template>
    <nav ref="nav" class="life-nav" aria-label="التنقل الرئيسي" @mouseover="follow" @mouseleave="rest" @focusin="follow" @focusout="rest">
        <span class="life-nav-pill" :class="{ visible: pill.isVisible, hover: pill.isHover }" :style="{ transform: `translateY(${pill.top}px)`, height: `${pill.height}px` }" aria-hidden="true" />
        <template v-for="(group, index) in groups" :key="index">
            <div v-if="group.heading" class="life-nav-heading">{{ $t(group.heading) }}</div>
            <RouterLink v-for="item in group.items" :key="item.path" :to="item.path" class="life-nav-link" active-class="active" @click="$emit('navigate')"><component :is="item.icon" :size="17" /> {{ $t(item.label) }}</RouterLink>
        </template>
    </nav>
</template>
