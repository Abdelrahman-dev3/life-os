export type ExampleModule = "tasks" | "planning" | "religion" | "health" | "learning" | "culture" | "relationships" | "projects" | "finance" | "volunteer" | "journal" | "ideas" | "articles" | "achievements" | "legacy";
export type ExampleEntity = "task" | "life_entry" | "plan" | "project";
export type LifeExample = { id: string; module: ExampleModule; category: string; entity: ExampleEntity; title: string; description: string; cadence: "daily" | "weekly" | "monthly" | "custom"; priority: "low" | "medium" | "high"; progress: number; amountCents?: number };

type Seed = { module: ExampleModule; category: string; cadence: LifeExample["cadence"]; entity?: ExampleEntity; examples: [string, string, string]; amounts?: [number, number, number]; taskCategories?: [string, string, string] };

const workday = "يناسب موظفًا بدوام 9:00–17:00 وبراتب شهري قدره 2,000 دولار؛ انسخه ثم عدّل الوقت أو القيمة بما يلائمك.";
const seeds: Seed[] = [
  { module: "tasks", category: "health", cadence: "daily", entity: "task", taskCategories: ["health", "finance", "planning"], examples: ["مشي سريع 20 دقيقة بعد الدوام", "مراجعة مصروفات الأسبوع مساء الخميس", "تحديد ثلاث أولويات لدوام الغد"] },
  { module: "planning", category: "أهدافي", cadence: "weekly", entity: "plan", examples: ["خطة أسبوعية لتنظيم صباحات العمل", "خطة شهرية لرفع كفاءة العمل", "خطة سنوية لبناء احتياطي مالي"] },
  { module: "planning", category: "مراجعاتي", cadence: "weekly", entity: "plan", examples: ["مراجعة الجمعة: المهام والطاقة", "مراجعة نهاية الشهر للراتب والمصروفات", "مراجعة ربع سنوية لمسار الأهداف"] },
  { module: "planning", category: "خطواتي", cadence: "daily", entity: "plan", examples: ["خطة 3 أولويات قبل بدء الدوام", "خطة أسبوعية لوجبات وتمارين العمل", "خطة 90 يومًا لتطوير مهارة مهنية"] },
  { module: "religion", category: "صلواتي", cadence: "daily", examples: ["المحافظة على صلاة الفجر في وقتها", "صلاة الظهر خلال استراحة العمل", "مراجعة الصلوات الخمس قبل النوم"] },
  { module: "religion", category: "أذكاري", cadence: "daily", examples: ["أذكار الصباح قبل الخروج للعمل", "أذكار المساء بعد العودة للمنزل", "ذكر قصير أثناء التنقل أو الانتظار"] },
  { module: "religion", category: "قرآني", cadence: "daily", examples: ["قراءة صفحتين بعد الفجر", "مراجعة آية للحفظ بعد العمل", "قراءة ورد الجمعة الأسبوعي"] },
  { module: "religion", category: "رمضاني", cadence: "daily", examples: ["تخطيط إفطار متوازن دون إسراف", "ورد قرآن يومي في رمضان", "صدقة صغيرة يوم الجمعة"] },
  { module: "religion", category: "زكاتي", cadence: "monthly", examples: ["تسجيل ادخار الزكاة الشهري", "مراجعة رصيد الزكاة كل ربع", "إعداد تذكير سنوي لحساب الزكاة"] },
  { module: "health", category: "رياضتي", cadence: "weekly", examples: ["مشي سريع 20 دقيقة بعد الدوام", "تمرين قوة 35 دقيقة ثلاث مرات أسبوعيًا", "تمدد 10 دقائق صباح السبت"] },
  { module: "health", category: "نومي", cadence: "daily", examples: ["إغلاق الشاشات 22:30 للنوم قبل 23:00", "تثبيت سبع ساعات نوم في أيام العمل", "مراجعة جودة النوم صباح الأحد"] },
  { module: "health", category: "أكلي", cadence: "weekly", examples: ["تجهيز غداء العمل لثلاثة أيام", "إحضار وجبة خفيفة صحية للمكتب", "شرب ثمانية أكواب ماء يوميًا"] },
  { module: "learning", category: "دوراتي", cadence: "weekly", examples: ["درس مهني لمدة 45 دقيقة مساء الثلاثاء", "حل تمرين من دورة Excel يوم الخميس", "مراجعة ملخص الدورة مساء الأحد"] },
  { module: "learning", category: "كتبي", cadence: "daily", examples: ["قراءة 10 صفحات قبل النوم", "تلخيص فكرة واحدة من كتاب أسبوعيًا", "اختيار كتاب تطوير مهني للشهر"] },
  { module: "learning", category: "مهاراتي", cadence: "weekly", examples: ["تطوير مهارة العرض التقديمي", "تطبيق اختصار جديد في Excel", "طلب ملاحظة بناءة من زميل"] },
  { module: "culture", category: "أفلامي", cadence: "weekly", examples: ["مشاهدة فيلم وثائقي مساء الجمعة", "تسجيل فكرة ثقافية من الفيلم", "اختيار فيلم عائلي نهاية الأسبوع"] },
  { module: "culture", category: "موسيقاي", cadence: "weekly", examples: ["استماع لألبوم هادئ أثناء المشي", "اكتشاف فنان جديد مرة بالشهر", "إنشاء قائمة تركيز للعمل العميق"] },
  { module: "culture", category: "فعالياتي", cadence: "monthly", examples: ["زيارة معرض أو متحف مرة بالشهر", "حضور فعالية محلية مساء السبت", "تخصيص ميزانية ثقافية شهرية"] },
  { module: "relationships", category: "عائلتي", cadence: "weekly", examples: ["اتصال بوالديّ مساء الأربعاء", "وجبة عائلية هادئة في نهاية الأسبوع", "تسجيل مناسبة عائلية مهمة للشهر"] },
  { module: "relationships", category: "أصدقائي", cadence: "weekly", examples: ["رسالة متابعة لصديق كل أسبوع", "قهوة قصيرة مع صديق بعد الدوام", "ترتيب لقاء شهري دون تكلفة عالية"] },
  { module: "relationships", category: "مهنيتي", cadence: "monthly", examples: ["شكر زميل على تعاون مفيد", "تحديث ملفي المهني نهاية الشهر", "التواصل مع مرشد مهني مرة شهريًا"] },
  { module: "projects", category: "مشاريعي الشخصية", cadence: "weekly", entity: "project", examples: ["مشروع تنظيم المنزل خلال 4 أسابيع", "مشروع بناء سيرة ذاتية احترافية", "مشروع تعلم الطهي الصحي"] },
  { module: "projects", category: "مشاريعي المهنية", cadence: "weekly", entity: "project", examples: ["مشروع تحسين تقرير العمل الأسبوعي", "مشروع أتمتة مهمة Excel متكررة", "مشروع تجهيز عرض للترقية القادمة"] },
  { module: "projects", category: "معالمي", cadence: "monthly", entity: "project", examples: ["معلم: إنهاء نطاق المشروع", "معلم: مراجعة منتصف المشروع", "معلم: تسليم النسخة الأولى"] },
  { module: "finance", category: "دخلي", cadence: "monthly", examples: ["تأكيد راتب الشهر الصافي", "دخل جانبي من عمل حر بسيط", "مراجعة مكافأة أو استرداد نقدي"], amounts: [200000, 15000, 5000] },
  { module: "finance", category: "مصروفاتي", cadence: "weekly", examples: ["ميزانية السكن والفواتير", "ميزانية البقالة للأسبوع", "ميزانية التنقل إلى العمل"], amounts: [75000, 25000, 12000] },
  { module: "finance", category: "ادخاري", cadence: "monthly", examples: ["تحويل تلقائي لصندوق الطوارئ", "ادخار لهدف جهاز أو دورة", "مراجعة نسبة الادخار من الراتب"], amounts: [30000, 10000, 0] },
  { module: "finance", category: "استثماري", cadence: "monthly", examples: ["مراجعة مساهمة استثمارية منخفضة التكلفة", "قراءة 20 دقيقة عن أساسيات الاستثمار", "تحديث هدف الاستثمار السنوي"], amounts: [10000, 0, 0] },
  { module: "volunteer", category: "مبادراتي", cadence: "monthly", examples: ["التبرع بساعتين لمبادرة محلية", "اقتراح مهارة أستطيع مشاركتها", "تخصيص 20 دولارًا لدعم مبادرة"], amounts: [0, 0, 2000] },
  { module: "volunteer", category: "فعالياتي", cadence: "monthly", examples: ["التسجيل في فعالية تطوعية السبت", "دعوة صديق للمشاركة", "تقييم الأثر بعد الفعالية"] },
  { module: "volunteer", category: "أثري", cadence: "monthly", examples: ["تسجيل الساعات التطوعية للشهر", "تسجيل شخص تم دعمه", "كتابة درس مستفاد من الخدمة"] },
  { module: "journal", category: "تأملاتي", cadence: "daily", examples: ["تدوين ما سار جيدًا بعد العمل", "تأمل لخمس دقائق قبل النوم", "مراجعة ضغط العمل بنهاية الأسبوع"] },
  { module: "journal", category: "امتناني", cadence: "daily", examples: ["ثلاثة أشياء أشكرها اليوم", "تقدير موقف لطيف من زميل", "امتنان للصحة والوقت مساء الجمعة"] },
  { module: "journal", category: "مشاعري", cadence: "weekly", examples: ["تسمية الشعور بعد يوم عمل صعب", "تسجيل سبب التوتر وخطوة صغيرة", "مراجعة المزاج الأسبوعية"] },
  { module: "ideas", category: "أفكار جديدة", cadence: "weekly", examples: ["فكرة لتقليل مصروف الغداء", "فكرة لتحسين سير العمل اليومي", "فكرة لنشاط عائلي منخفض التكلفة"] },
  { module: "ideas", category: "قيد التطوير", cadence: "weekly", examples: ["تطوير فكرة دخل جانبي بساعة أسبوعية", "تطوير عادة قراءة قصيرة", "تطوير قالب لمتابعة المصروفات"] },
  { module: "ideas", category: "قابلة للتنفيذ", cadence: "monthly", examples: ["تنفيذ اشتراك ادخار تلقائي", "تنفيذ قائمة مشتريات أسبوعية", "تنفيذ رسالة تواصل لصديق"] },
  { module: "articles", category: "مسوداتي", cadence: "weekly", examples: ["مسودة عن تنظيم وقت الموظف", "مسودة عن ميزانية راتب 2,000 دولار", "مسودة عن الاستمرار بعادات صغيرة"] },
  { module: "articles", category: "مقالاتي المنشورة", cadence: "monthly", examples: ["مقال تجربة تحسين جدول العمل", "مقال عن التعلم بعد الدوام", "مقال عن بناء صندوق طوارئ"] },
  { module: "articles", category: "أفكار للكتابة", cadence: "weekly", examples: ["فكرة: ثلاث أولويات يومية", "فكرة: غداء عمل اقتصادي", "فكرة: مراجعة أسبوعية هادئة"] },
  { module: "achievements", category: "إنجازاتي الشخصية", cadence: "monthly", examples: ["إتمام 12 تمرينًا خلال شهر", "الالتزام بالنوم المبكر لأسبوعين", "قراءة كتاب كامل هذا الشهر"] },
  { module: "achievements", category: "إنجازاتي المهنية", cadence: "monthly", examples: ["تحسين تقرير عمل متكرر", "إتمام درس مهني مفيد", "تلقي ملاحظة إيجابية من المدير"] },
  { module: "achievements", category: "شاراتي", cadence: "monthly", examples: ["شارة أسبوع منضبط ماليًا", "شارة 10 أيام مشي متتالية", "شارة إكمال خطة شهرية"] },
  { module: "legacy", category: "تعليماتي", cadence: "custom", examples: ["تحديث تعليمات الحسابات المهمة", "تسجيل جهة اتصال موثوقة", "مراجعة تعليمات الوصول الرقمية"] },
  { module: "legacy", category: "أصولي", cadence: "monthly", examples: ["قائمة اشتراكات رقمية تحتاج مراجعة", "تحديث ملف الأصول الشخصية", "تسجيل مكان وثائق مالية مهمة"] },
  { module: "legacy", category: "مستفيدوني", cadence: "custom", examples: ["تحديث شخص للتواصل عند الطوارئ", "مراجعة صلاحيات المستفيدين", "كتابة ملاحظة إرشادية قصيرة"] },
];

export const LIFE_EXAMPLES: LifeExample[] = seeds.flatMap(seed => seed.examples.map((title, index) => ({
  id: `${seed.module}-${seed.category}-${index + 1}`,
  module: seed.module,
  category: seed.taskCategories?.[index] ?? seed.category,
  entity: seed.entity ?? "life_entry",
  title,
  description: `${workday} مثال جاهز قابل للتعديل وليس بيانات مستخدم فعلية.`,
  cadence: seed.cadence,
  priority: index === 0 ? "high" : index === 1 ? "medium" : "low",
  progress: index === 0 ? 20 : index === 1 ? 0 : 10,
  amountCents: seed.amounts?.[index],
})));

export function getLifeExample(templateId: string) { return LIFE_EXAMPLES.find(example => example.id === templateId) ?? null; }
export function getModuleExamples(module: ExampleModule) { return LIFE_EXAMPLES.filter(example => example.module === module); }
