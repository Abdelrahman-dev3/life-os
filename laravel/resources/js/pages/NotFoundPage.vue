<script setup>
import { CircleAlert, House } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
</script>

<template>
    <div class="flex min-h-[60vh] items-center justify-center">
        <div class="mx-4 w-full max-w-lg rounded-xl bg-card p-8 text-center shadow-lg">
            <CircleAlert class="mx-auto mb-6 size-16 text-red-500" />
            <h1 class="mb-2 text-4xl font-bold text-foreground">404</h1>
            <h2 class="mb-4 text-xl font-semibold text-foreground">لم نعثر على هذه الصفحة</h2>
            <p class="mb-8 leading-relaxed text-slate-600 dark:text-slate-300">يبدو أن الرابط الذي فتحته غير متاح أو تم نقله.</p>
            <AppButton to="/"><House :size="16" /> العودة إلى الصفحة الرئيسية</AppButton>
        </div>
    </div>
</template>
