<script setup>
import { computed, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ArrowLeft, BrainCircuit, ChartColumn, ChartLine, Check, ChevronDown, CircleCheckBig, Clock3, Command, Compass, Crown, Menu, MoonStar, Play, ShieldCheck, Sparkles, Target, Users, WandSparkles, X } from '@lucide/vue';
import AppButton from '@/components/ui/AppButton.vue';
import AppearanceMenu from '@/components/AppearanceMenu.vue';
import LanguageSwitcher from '@/components/LanguageSwitcher.vue';
import { dir } from '@/i18n/locale';
import { isAuthenticated } from '@/lib/auth';
import { vReveal } from '@/lib/vReveal';

const features = [
    { icon: Target, title: 'قرار أوضح كل صباح', text: 'حوّل الرؤية الكبيرة إلى أولويات هادئة يمكن تنفيذها اليوم.' },
    { icon: Compass, title: 'كل جانب في مكانه', text: 'العمل والمال والعافية والتعلّم والعلاقات في نظام واحد مترابط.' },
    { icon: BrainCircuit, title: 'ذكاء يساعدك على التركيز', text: 'إشارات ذكية تساعدك على فهم التقدم بدل إغراقك بالتفاصيل.' },
    { icon: ShieldCheck, title: 'مساحتك تبقى لك', text: 'سجلاتك الخاصة منظمة داخل حسابك وبصلاحيات واضحة.' },
];
const workflows = [
    ['01', 'التقط ما يدور في ذهنك', 'مهمة، فكرة، عادة، أو هدف — أضفه بسرعة قبل أن يضيع.'],
    ['02', 'اربطه بما يهمك', 'ضعه داخل المجال المناسب، وحدد تقدمه وأولويته والفترة التي تتابعها.'],
    ['03', 'راجع وتقدم', 'شاهد اتجاهك أسبوعيًا، وعدّل المسار قبل أن تتراكم الضوضاء.'],
];
const stats = [['مؤشر الحياة', '77', 'blue'], ['مهام مكتملة', '2', 'green'], ['سجلات اليوم', '8', 'purple']];
const mockTasks = [['مراجعة مصروفات الأسبوع', false], ['جلسة حركة لمدة 30 دقيقة', false], ['ورد الصباح', true]];
const sections = [['#how', 'كيف يعمل'], ['#features', 'المنصة'], ['#plans', 'الخطط']];
const bars = [34, 52, 43, 76, 63, 92, 81];
const plans = [
    { badge: 'للبداية', title: 'شخصي', text: 'نظام LIFE OS الأساسي لتنظيم حياتك بهدوء.', price: 0, features: ['المهام والأهداف الأساسية', 'مجالات الحياة', 'مراجعة التقدم'], cta: 'ابدأ مجانًا' },
    { badge: 'الأكثر توازنًا', title: 'احترافي', text: 'لمن يريد ملاحظات أعمق وإيقاعًا أكثر تخصيصًا.', price: 49, features: ['كل ما في الشخصي', 'تحليلات وتصفية متقدمة', 'مساعد LIFE ومراجعات دورية'], cta: 'اختر الاحترافي', isHighlighted: true },
    { badge: 'للتعاون', title: 'فريق', text: 'للمساحات التي تحتاج إلى أدوار واضحة وإيقاع مشترك.', price: 149, features: ['كل مزايا الاحترافي', 'دعوات وأدوار فريق', 'إدارة التعاون بوضوح'], cta: 'اختر فريق' },
];

const router = useRouter();
const isMenuOpen = ref(false);
const loginPath = computed(() => (isAuthenticated.value ? '/app' : '/account'));
const start = () => router.push(isAuthenticated.value ? '/app' : { path: '/account', query: { mode: 'register' } });
const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });
</script>

<template>
    <main id="top" class="marketing-page" :dir="dir">
        <div class="marketing-noise" aria-hidden="true" />
        <header class="marketing-nav">
            <RouterLink to="/" class="marketing-brand"><span><Sparkles :size="18" /></span><b>LIFE OS</b><small>نظامك الشخصي</small></RouterLink>
            <nav><a v-for="[href, label] in sections" :key="href" :href="href">{{ $t(label) }}</a></nav>
            <div class="marketing-nav-actions"><AppearanceMenu /><LanguageSwitcher /><RouterLink :to="loginPath" class="marketing-login">{{ $t(isAuthenticated ? 'مساحتي' : 'تسجيل الدخول') }}</RouterLink><AppButton class="marketing-nav-cta" @click="start">ابدأ مجانًا</AppButton><button class="marketing-menu" aria-label="فتح القائمة" @click="isMenuOpen = !isMenuOpen"><X v-if="isMenuOpen" /><Menu v-else /></button></div>
            <div v-if="isMenuOpen" class="marketing-mobile-nav"><a v-for="[href, label] in sections" :key="href" :href="href" @click="isMenuOpen = false">{{ $t(label) }}</a><RouterLink :to="loginPath">{{ $t(isAuthenticated ? 'مساحتي' : 'تسجيل الدخول') }}</RouterLink><AppButton @click="start">ابدأ مجانًا</AppButton></div>
        </header>

        <section class="marketing-hero">
            <div class="hero-orb hero-orb-one" /><div class="hero-orb hero-orb-two" />
            <div class="hero-copy"><div class="hero-pill"><span class="hero-pulse" /> مساحة عمل واحدة لحياتك كلها</div><h1>رتّب حياتك<br><em>بطريقة تشبهك.</em></h1><p>منصة SaaS شخصية تجمع التخطيط، التنفيذ، والتقدم في تجربة واحدة هادئة — لتعرف ما الذي يستحق انتباهك الآن.</p><div class="hero-actions"><AppButton class="hero-primary" @click="start">ابدأ مساحتك مجانًا <ArrowLeft :size="17" /></AppButton><a href="#product" class="hero-secondary"><span><Play :size="13" fill="currentColor" /></span> اكتشف التجربة</a></div><div class="hero-note"><CircleCheckBig :size="15" /> بدون بطاقة ائتمانية <i /> إعداد في دقائق <i /> خصوصية واضحة</div></div>
            <div id="product" class="hero-product">
                <div class="product-glow" />
                <div class="product-window">
                    <div class="product-top"><span class="window-brand"><WandSparkles :size="15" /> LIFE OS</span><div class="window-dots"><i /><i /><i /></div></div>
                    <div class="product-body">
                        <aside><span class="active"><Command :size="14" /> اليوم</span><span><Target :size="14" /> خطتي</span><span><ChartLine :size="14" /> التحليلات</span><small>مساحاتي</small><span><MoonStar :size="14" /> ديني</span><span><ChartColumn :size="14" /> مالي</span></aside>
                        <section><div class="product-greeting"><div><small>الأربعاء، 24 أغسطس</small><b>صباح واضح يبدأ بخطوة.</b></div><span class="product-avatar">C</span></div><div class="product-stat-grid"><div v-for="[label, value, color] in stats" :key="label" class="mini-stat" :class="color"><small>{{ $t(label) }}</small><b>{{ value }}</b></div></div><div class="product-priorities"><div class="product-section-label"><b>أولويات اليوم</b><span>3 متبقية</span></div><div v-for="[text, done] in mockTasks" :key="text" class="mock-task" :class="{ done }"><span><Check v-if="done" :size="10" /></span><p>{{ $t(text) }}</p><i v-if="!done" /></div></div></section>
                    </div>
                </div>
                <div class="hero-float-card hero-float-score"><Sparkles :size="15" /><span>تقدمك هذا الأسبوع</span><b>+18%</b></div><div class="hero-float-card hero-float-focus"><Clock3 :size="15" /><span>وقت التركيز</span><b>4س 20د</b></div>
            </div>
        </section>

        <section class="marketing-trust"><span>صُمم لمن يريد</span><b>وضوحًا بدل ازدحام الأدوات</b><i /><span>وإيقاعًا بدل شعور دائم بالتأخر</span></section>

        <section id="features" class="marketing-section feature-section"><div v-reveal class="section-heading"><span>منصة واحدة، حياة متصلة</span><h2>كل ما تحتاجه لتعيش<br>بوضوح أكثر.</h2><p>LIFE OS لا يضيف تطبيقًا آخر إلى يومك. بل يجمع ما تستخدمه فعلًا في إيقاع واحد قابل للمراجعة.</p></div><div class="feature-grid"><article v-for="(feature, index) in features" :key="feature.title" v-reveal="index * 0.08" class="marketing-feature-card"><span><component :is="feature.icon" :size="20" /></span><h3>{{ $t(feature.title) }}</h3><p>{{ $t(feature.text) }}</p><i>0{{ index + 1 }}</i></article></div></section>

        <section id="how" class="marketing-section workflow-section"><div class="workflow-visual"><div class="workflow-ring ring-one" /><div class="workflow-ring ring-two" /><div class="workflow-center"><span><Crown :size="22" /></span><b>مساحتك</b><small>تتحرك معك</small></div><div class="workflow-node node-one"><Target /> هدفك</div><div class="workflow-node node-two"><Check /> أفعالك</div><div class="workflow-node node-three"><ChartLine /> تقدمك</div></div><div class="workflow-copy"><span class="section-eyebrow">إيقاع بسيط. نتائج محسوسة.</span><h2>لا تحتاج إلى نظام معقد كي تتقدم.</h2><p>اعمل بالطريقة التي تناسب يومك، ثم دع LIFE OS يجعل الصورة الكبيرة مرئية في الوقت الصحيح.</p><div class="workflow-list"><article v-for="[number, title, text] in workflows" :key="number"><b>{{ number }}</b><div><h3>{{ $t(title) }}</h3><p>{{ $t(text) }}</p></div></article></div></div></section>

        <section class="marketing-section operator-section"><div><span class="section-eyebrow">لوحة إدارة متكاملة</span><h2>منصة تبقى واضحة<br>مع نمو المجتمع.</h2><p>إلى جانب مساحة المستخدم، يحصل فريق الإدارة على لوحة مستقلة لمتابعة المستخدمين، النشاط، والسجلات التشغيلية مع صلاحيات محكمة.</p><ul><li><Check :size="15" /> نظرة عامة على نشاط المنصة</li><li><Check :size="15" /> متابعة المستخدمين والأدوار</li><li><Check :size="15" /> مؤشرات تشغيلية في مكان واحد</li></ul></div><div class="operator-console" aria-hidden="true"><div class="console-header"><span><Users :size="16" /> إدارة LIFE OS</span><i>تشغيل مباشر</i></div><div class="console-metrics"><div><b>1,240</b><span>مستخدمون</span></div><div><b>8,930</b><span>سجلات</span></div><div><b>73%</b><span>تفاعل</span></div></div><div class="console-chart"><span v-for="height in bars" :key="height" :style="{ height: `${height}%` }" /></div></div></section>

        <section id="plans" class="marketing-section pricing-section"><div class="section-heading centered"><span>ابدأ ببساطة، وتوسع وقتما تحتاج</span><h2>خطط واضحة بلا تعقيد.</h2></div><div class="pricing-grid pricing-grid-three"><article v-for="plan in plans" :key="plan.title" :class="{ 'pricing-highlight': plan.isHighlighted }"><span class="pricing-badge">{{ $t(plan.badge) }}</span><h3>{{ $t(plan.title) }}</h3><p>{{ $t(plan.text) }}</p><strong><small>ر.س</small>{{ plan.price }} <em>/ شهريًا</em></strong><ul><li v-for="feature in plan.features" :key="feature"><Check :size="14" /> {{ $t(feature) }}</li></ul><AppButton :variant="plan.isHighlighted ? 'default' : 'outline'" @click="start">{{ $t(plan.cta) }}</AppButton></article></div><div v-if="isAuthenticated" class="pricing-footnote"><RouterLink to="/billing">إدارة اشتراكك <ArrowLeft :size="13" /></RouterLink></div></section>

        <section class="marketing-final"><div><span><Sparkles :size="17" /> LIFE OS</span><h2>يومك ليس قائمة مهام.<br>إنه اتجاه كامل.</h2><p>ابدأ الآن، واصنع نظامًا يساعدك على عيش ما تقصده فعلًا.</p><AppButton @click="start">ابدأ مجانًا <ArrowLeft :size="17" /></AppButton></div></section>
        <footer class="marketing-footer"><RouterLink to="/" class="marketing-brand"><span><Sparkles :size="16" /></span><b>LIFE OS</b></RouterLink><p>نظام تشغيل شخصي للحياة الواضحة.</p><a href="#top" @click.prevent="scrollToTop">العودة للأعلى <ChevronDown :size="15" /></a></footer>
    </main>
</template>
