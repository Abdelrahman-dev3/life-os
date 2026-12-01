import mysql from "mysql2/promise";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is required");

const connection = await mysql.createConnection(databaseUrl);
const [[user]] = await connection.query("SELECT id FROM users ORDER BY id ASC LIMIT 1");
if (!user) throw new Error("No LIFE OS user is available for demo data");

const userId = user.id;
const [[taskCount]] = await connection.query("SELECT COUNT(*) AS count FROM tasks WHERE userId = ?", [userId]);
const [[entryCount]] = await connection.query("SELECT COUNT(*) AS count FROM lifeEntries WHERE userId = ?", [userId]);

if (Number(taskCount.count) === 0) {
  await connection.query(
    `INSERT INTO tasks (userId, title, description, category, priority, status, dueAt, completed) VALUES
    (?, ?, ?, 'focus', 'high', 'in_progress', '2026-08-24 11:00:00', false),
    (?, ?, ?, 'health', 'medium', 'pending', '2026-08-24 18:30:00', false),
    (?, ?, ?, 'learning', 'medium', 'completed', '2026-08-23 20:00:00', true),
    (?, ?, ?, 'finance', 'low', 'pending', '2026-08-26 10:00:00', false),
    (?, ?, ?, 'spirituality', 'medium', 'completed', '2026-08-24 05:30:00', true),
    (?, ?, ?, 'personal', 'low', 'pending', '2026-08-25 09:00:00', false)`,
    [
      userId, "إنهاء عرض LIFE OS", "مراجعة التصميم وتجهيز أبرز الميزات للعرض", 
      userId, "جلسة حركة لمدة 30 دقيقة", "مشي سريع وتمارين تمدد خفيفة", 
      userId, "إكمال فصل في بناء المنتجات", "تدوين ثلاث أفكار قابلة للتطبيق", 
      userId, "مراجعة مصروفات الأسبوع", "تصنيف المصروفات وتحديث خطة الادخار", 
      userId, "ورد الصباح", "تخصيص عشر دقائق للذكر والتأمل", 
      userId, "التواصل مع شخص مهم", "رسالة قصيرة للاطمئنان وتحديد وقت للمكالمة",
    ],
  );
}

const goals = [
  ["بناء إيقاع أسبوعي متوازن", "personal", 68, "2026-12-31 00:00:00"],
  ["إكمال مسار هندسة المنتجات", "learning", 46, "2026-11-15 00:00:00"],
  ["المحافظة على نشاط منتظم", "health", 62, "2026-10-01 00:00:00"],
];
for (const [title, area, progress, targetDate] of goals) {
  const [[existing]] = await connection.query("SELECT id FROM goals WHERE userId = ? AND title = ?", [userId, title]);
  if (!existing) await connection.query("INSERT INTO goals (userId, title, area, progress, targetDate) VALUES (?, ?, ?, ?, ?)", [userId, title, area, progress, targetDate]);
}

await connection.query(
  `INSERT INTO lifeMetrics (userId, area, progress, summary) VALUES
  (?, 'health', 72, '4 جلسات حركة هذا الأسبوع'),
  (?, 'spirituality', 66, 'ورد هادئ في معظم الأيام'),
  (?, 'finance', 78, 'الادخار يسير ضمن الخطة'),
  (?, 'learning', 64, 'ثلاث جلسات تعلم مركزة')
  ON DUPLICATE KEY UPDATE progress = VALUES(progress), summary = VALUES(summary), updatedAt = NOW()`,
  [userId, userId, userId, userId],
);

if (Number(entryCount.count) === 0) {
  const entries = [
    ["planning", "هدف استراتيجي", "إطلاق نسخة العرض الأولى", "تحويل لوحة LIFE OS إلى تجربة قابلة للعرض والمراجعة", "active", "high", 72, 0, 0, null, ["منتج", "تطوير"], 0, "2026-09-01 00:00:00"],
    ["planning", "محطة", "تحديد أولويات الربع القادم", "ثلاث مبادرات واضحة للتركيز خلال الأسابيع المقبلة", "completed", "medium", 100, 0, 0, null, ["تخطيط"], 0, "2026-08-18 00:00:00"],
    ["religion", "صلاة", "متابعة الصلوات اليومية", "سجل خاص لمراجعة الالتزام اليومي", "active", "medium", 80, 4, 5, null, ["صلاة", "يومي"], 1, "2026-08-24 00:00:00"],
    ["religion", "قرآن", "قراءة خمس صفحات", "ورد قرآني هادئ لهذا اليوم", "completed", "medium", 100, 5, 5, null, ["قرآن"], 1, "2026-08-24 00:00:00"],
    ["health", "نشاط", "جلسة قوة وحركة", "تمارين بسيطة لتحسين الطاقة والمرونة", "completed", "medium", 100, 35, 35, null, ["حركة", "عافية"], 0, "2026-08-23 18:30:00"],
    ["health", "عادة", "معدل النوم الأسبوعي", "الاقتراب من سبع ساعات نوم منتظمة", "active", "medium", 68, 47, 56, null, ["نوم"], 0, "2026-08-24 07:00:00"],
    ["learning", "دورة", "تصميم تجربة المنتج", "دورة عملية حول تبسيط مسارات المستخدم", "active", "high", 58, 14, 24, null, ["تصميم", "منتج"], 0, "2026-08-24 15:00:00"],
    ["learning", "كتاب", "التفكير الواضح", "ملاحظات مختصرة عن التفكير واتخاذ القرار", "active", "medium", 44, 88, 200, null, ["قراءة"], 0, "2026-08-22 20:00:00"],
    ["culture", "فيلم", "فيلم وثائقي عن المدن", "تجربة ثقافية ملهمة حول العمارة والذاكرة", "completed", "low", 100, 0, 0, null, ["فيلم", "ثقافة"], 0, "2026-08-20 21:00:00"],
    ["relationships", "تواصل", "مكالمة عائلية أسبوعية", "تحديد وقت هادئ للتواصل مع الأسرة", "active", "high", 70, 1, 1, null, ["عائلة", "تواصل"], 1, "2026-08-23 19:00:00"],
    ["projects", "مشروع", "موقع المحفظة الشخصية", "مشروع بسيط لعرض الخدمات والأعمال المختارة", "active", "high", 63, 8, 12, 250000, ["ويب", "عمل"], 0, "2026-09-12 00:00:00"],
    ["finance", "ادخار", "صندوق الأمان المالي", "رفع الادخار الشهري بصورة تدريجية", "active", "high", 76, 38000, 50000, 3800000, ["ادخار", "هدف مالي"], 1, "2026-08-24 00:00:00"],
    ["finance", "مصروف", "مراجعة اشتراكات الأدوات", "ترشيد الأدوات غير الضرورية لهذا الشهر", "completed", "low", 100, 0, 0, 45000, ["مصروفات", "مراجعة"], 1, "2026-08-19 00:00:00"],
    ["volunteer", "نشاط تطوعي", "ساعتان لدعم مبادرة تعليمية", "مراجعة محتوى تعليمي ومساعدة فريق المبادرة", "completed", "medium", 100, 2, 2, null, ["تعليم", "أثر"], 0, "2026-08-17 17:00:00"],
    ["journal", "تأمل", "مساحة أكبر لما يهم", "لاحظت أن يومي يصبح أوضح عندما أبدأ بأولوية واحدة فقط.", "completed", "low", 100, 0, 0, null, ["امتنان", "تأمل"], 1, "2026-08-24 21:00:00"],
    ["ideas", "فكرة", "نشرة أسبوعية عن العمل المتوازن", "فكرة محتوى صغير يجمع التخطيط الهادئ والتجارب العملية", "active", "medium", 55, 0, 0, null, ["محتوى", "إبداع"], 0, "2026-08-21 12:00:00"],
    ["articles", "مقال", "كيف أصمم أسبوعًا واضحًا؟", "مسودة عملية عن تحويل الأهداف إلى إيقاع أسبوعي قابل للتنفيذ.", "active", "medium", 48, 860, 1800, null, ["كتابة", "إنتاجية"], 1, "2026-08-22 14:00:00"],
    ["achievements", "إنجاز", "أسبوع من الاستمرارية", "حافظت على مراجعة الأولويات وتسجيل التقدم لمدة سبعة أيام.", "completed", "medium", 100, 7, 7, null, ["استمرارية", "إنجاز"], 0, "2026-08-24 00:00:00"],
    ["legacy", "قسم", "قائمة الأصول الرقمية", "تذكير خاص بتنظيم الخدمات والحسابات المهمة دون إدخال كلمات المرور أو البيانات الحساسة.", "active", "medium", 35, 0, 0, null, ["خصوصية", "تنظيم"], 1, "2026-08-24 00:00:00"],
  ];
  for (const entry of entries) {
    const [module, kind, title, description, status, priority, progress, value, targetValue, amountCents, tags, isPrivate, occurredAt] = entry;
    await connection.query(
      `INSERT INTO lifeEntries (userId, module, kind, title, description, status, priority, progress, value, targetValue, amountCents, tags, isPrivate, occurredAt)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, module, kind, title, description, status, priority, progress, value, targetValue, amountCents, JSON.stringify(tags), isPrivate, occurredAt],
    );
  }
}

const activityCount = await connection.query("SELECT COUNT(*) AS count FROM activityLogs WHERE userId = ?", [userId]);
if (Number(activityCount[0][0].count) === 0) {
  await connection.query(
    `INSERT INTO activityLogs (userId, area, title, createdAt) VALUES
    (?, 'tasks', 'أضفت مهمة مهمة لعرض LIFE OS', '2026-08-24 09:00:00'),
    (?, 'planning', 'حدّثت هدف إطلاق نسخة العرض', '2026-08-24 10:30:00'),
    (?, 'health', 'سجّلت جلسة حركة', '2026-08-23 18:30:00'),
    (?, 'finance', 'راجعت اشتراكات الأدوات', '2026-08-22 16:00:00'),
    (?, 'learning', 'أكملت جلسة تعلم مركزة', '2026-08-22 20:00:00')`,
    [userId, userId, userId, userId, userId],
  );
}

await connection.end();
console.log("LIFE OS demo data inserted for user", userId);
