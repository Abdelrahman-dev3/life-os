import { onMounted, onUnmounted, ref } from 'vue';

/** Open state for a small menu that closes on Escape or a press outside its root element. */
export function usePopover() {
    const root = ref(null);
    const isOpen = ref(false);

    const onPointerDown = event => { if (!root.value?.contains(event.target)) isOpen.value = false; };
    const onKeydown = event => { if (event.key === 'Escape') isOpen.value = false; };

    onMounted(() => {
        document.addEventListener('pointerdown', onPointerDown);
        document.addEventListener('keydown', onKeydown);
    });
    onUnmounted(() => {
        document.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('keydown', onKeydown);
    });

    return { root, isOpen };
}
