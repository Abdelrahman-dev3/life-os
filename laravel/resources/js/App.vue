<script setup>
import PwaControls from '@/components/PwaControls.vue';
import RouteProgress from '@/components/RouteProgress.vue';
import ToastHost from '@/components/ui/ToastHost.vue';
import '@/lib/appearance';
import { loadUser } from '@/lib/auth';
import { startPointerFx } from '@/lib/pointerFx';

loadUser();
startPointerFx();
</script>

<template>
    <RouteProgress />
    <RouterView v-slot="{ Component }"><Transition name="page" mode="out-in"><component :is="Component" /></Transition></RouterView>
    <PwaControls />
    <ToastHost />
</template>
