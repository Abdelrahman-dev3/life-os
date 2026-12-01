<script setup>
import { onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { CircleCheck, LoaderCircle, Mic, MicOff, Send, ShieldCheck, Sparkles } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppInput from '@/components/ui/AppInput.vue';
import { api } from '@/lib/api';
import { isAuthenticated, startLogin } from '@/lib/auth';
import { locale } from '@/i18n/locale';
import { invalidate, useMutation } from '@/lib/query';
import { toast } from '@/lib/toast';

const emit = defineEmits(['close']);
const router = useRouter();
const command = ref('');
const plan = ref(null);
const isListening = ref(false);
let recognition = null;

const actionLabels = { create_task: 'إضافة مهمة', change_task_status: 'تغيير حالة مهمة', create_goal: 'إضافة هدف', create_life_entry: 'إضافة سجل', create_plan: 'إنشاء خطة', create_project: 'إنشاء مشروع', open_analytics_export: 'فتح التصدير', none: 'طلب توضيح' };
const examples = [['أضف مهمة يومية للمشي لمدة 20 دقيقة', 'أضف مهمة يومية للمشي'], ['أنشئ خطة شهرية لتطوير القراءة', 'أنشئ خطة شهرية'], ['أضف نشاطًا في صحتي بعنوان نوم مبكر', 'أضف نشاطًا صحيًا']];

const interpret = useMutation(text => api.post('/assistant/plan', { command: text }), { onSuccess: data => { plan.value = data; } });
const execute = useMutation(confirmed => api.post('/assistant/execute', confirmed), {
    onSuccess: result => {
        toast.success(result.message);
        plan.value = null;
        command.value = '';
        void invalidate('/tasks', '/life', '/plans', '/projects', '/dashboard', '/notifications');
        if (result.route) void router.push(result.route);
        emit('close');
    },
});

function requestPlan() {
    if (!isAuthenticated.value) { emit('close'); return startLogin(); }
    if (!command.value.trim()) return toast.message('اكتب أو انطق الأمر أولًا.');
    plan.value = null;
    interpret.mutate(command.value.trim());
}
function toggleListening() {
    if (!isAuthenticated.value) { emit('close'); return startLogin(); }
    if (isListening.value) return recognition?.stop();
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) return toast.message('الإدخال الصوتي غير مدعوم في هذا المتصفح. يمكنك كتابة الأمر مباشرةً.');
    recognition = Object.assign(new Recognition(), {
        lang: locale.value === 'en' ? 'en-US' : 'ar-SA',
        interimResults: false,
        continuous: false,
        onresult: event => { command.value = Array.from(event.results).map(result => result[0]?.transcript ?? '').join(' ').trim(); },
        onerror: event => { isListening.value = false; toast.error(event.error === 'not-allowed' ? 'لم يُمنح المتصفح إذن الميكروفون.' : 'تعذر التقاط الأمر الصوتي. حاول مرة أخرى أو اكتبه.'); },
        onend: () => { isListening.value = false; },
    });
    isListening.value = true;
    recognition.start();
}
onUnmounted(() => recognition?.stop());
</script>

<template>
    <div class="life-assistant-panel">
        <div class="assistant-intro"><span><Sparkles :size="16" /></span><div><h3>مساعد LIFE الذكي</h3><p>اطلب إجراءً واحدًا، ثم راجع الخطة وأكّد التنفيذ بنفسك.</p></div></div>
        <form class="assistant-command-row" @submit.prevent="requestPlan">
            <AppInput v-model="command" focus placeholder="مثال: أضف مهمة يومية للمشي لمدة 20 دقيقة" :disabled="interpret.isPending || execute.isPending" />
            <button type="button" class="assistant-mic" :class="{ listening: isListening }" :aria-label="$t(isListening ? 'إيقاف الاستماع' : 'بدء الإدخال الصوتي')" @click="toggleListening"><component :is="isListening ? MicOff : Mic" :size="17" /></button>
            <AppButton size="sm" aria-label="إرسال" :disabled="interpret.isPending || execute.isPending"><LoaderCircle v-if="interpret.isPending" class="animate-spin" :size="16" /><Send v-else :size="16" /></AppButton>
        </form>
        <div class="assistant-examples"><button v-for="[text, label] in examples" :key="text" type="button" @click="command = text">{{ $t(label) }}</button></div>
        <p class="assistant-privacy"><ShieldCheck :size="14" /> لا يحفظ LIFE OS تسجيلات صوتية. التحويل الصوتي يتم في متصفحك؛ لا يُرسل إلى النظام إلا النص الذي تؤكده.</p>
        <div v-if="plan" class="assistant-plan" :class="{ 'needs-clarification': plan.action === 'none' }">
            <div><span class="assistant-plan-badge">{{ $t(actionLabels[plan.action] ?? 'إجراء') }}</span><h4>{{ plan.title || $t('يحتاج المساعد إلى توضيح') }}</h4><p>{{ plan.reply }}</p><small v-if="plan.description">{{ plan.description }}</small></div>
            <AppButton v-if="plan.action !== 'none'" class="assistant-confirm" :disabled="execute.isPending" @click="execute.mutate(plan)"><LoaderCircle v-if="execute.isPending" class="animate-spin" :size="16" /><CircleCheck v-else :size="16" /> تأكيد التنفيذ</AppButton>
            <AppButton v-else variant="outline" @click="plan = null">تعديل الأمر</AppButton>
        </div>
    </div>
</template>
