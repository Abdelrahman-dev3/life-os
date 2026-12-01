<script setup>
import { onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';

const router = useRouter();
const isLoading = ref(false);
let timer = 0;

const stopBefore = router.beforeEach((to, from) => {
    clearTimeout(timer);
    // Instant navigations never flash the bar.
    if (to.path !== from.path) timer = setTimeout(() => { isLoading.value = true; }, 140);
});
const finish = () => { clearTimeout(timer); isLoading.value = false; };
const stopAfter = router.afterEach(finish);
const stopError = router.onError(finish);
onUnmounted(() => { stopBefore(); stopAfter(); stopError(); clearTimeout(timer); });
</script>

<template>
    <Transition name="fade"><div v-if="isLoading" class="route-progress" aria-hidden="true"><span /></div></Transition>
</template>
