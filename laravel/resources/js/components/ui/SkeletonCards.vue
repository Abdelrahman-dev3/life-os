<script setup>
defineProps({ count: { type: Number, default: 6 }, label: { type: String, default: '' } });
</script>

<template>
    <div class="skeleton-grid" role="status" :aria-label="label">
        <div v-for="index in count" :key="index" class="skeleton-card" aria-hidden="true"><i /><i /><i /><i /></div>
    </div>
</template>
