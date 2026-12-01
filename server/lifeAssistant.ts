import { invokeLLM } from "./_core/llm";
import * as db from "./db";
import * as lifecycle from "./lifecycleStore";

const taskAreas = ["focus", "health", "finance", "learning", "spirituality", "personal", "planning", "religion", "culture", "relationships", "projects", "volunteer", "journal", "ideas", "articles", "achievements", "legacy"] as const;
const lifeModules = ["planning", "religion", "health", "learning", "culture", "relationships", "projects", "finance", "volunteer", "journal", "ideas", "articles", "achievements", "legacy"] as const;
const horizons = ["weekly", "monthly", "yearly", "three_year", "five_year", "ten_year"] as const;
const actions = ["create_task", "change_task_status", "create_goal", "create_life_entry", "create_plan", "create_project", "open_analytics_export", "none"] as const;
const statuses = ["pending", "in_progress", "review", "completed"] as const;
const cadences = ["daily", "weekly", "monthly", "custom"] as const;

export type AssistantAction = (typeof actions)[number];
export type AssistantPlan = {
  action: AssistantAction;
  reply: string;
  title: string;
  description: string;
  category: (typeof taskAreas)[number];
  status: (typeof statuses)[number];
  taskId: number;
  module: (typeof lifeModules)[number] | "none";
  horizon: (typeof horizons)[number] | "none";
  cadence: (typeof cadences)[number];
};

const assistantSchema = {
  type: "object",
  properties: {
    action: { type: "string", enum: actions },
    reply: { type: "string" },
    title: { type: "string" },
    description: { type: "string" },
    category: { type: "string", enum: taskAreas },
    status: { type: "string", enum: statuses },
    taskId: { type: "integer", minimum: 0 },
    module: { type: "string", enum: [...lifeModules, "none"] },
    horizon: { type: "string", enum: [...horizons, "none"] },
    cadence: { type: "string", enum: cadences },
  },
  required: ["action", "reply", "title", "description", "category", "status", "taskId", "module", "horizon", "cadence"],
  additionalProperties: false,
};

function isAssistantPlan(value: unknown): value is AssistantPlan {
  if (!value || typeof value !== "object") return false;
  const plan = value as AssistantPlan;
  return actions.includes(plan.action) && typeof plan.reply === "string" && typeof plan.title === "string" && typeof plan.description === "string" && taskAreas.includes(plan.category) && statuses.includes(plan.status) && Number.isInteger(plan.taskId) && plan.taskId >= 0 && [...lifeModules, "none"].includes(plan.module) && [...horizons, "none"].includes(plan.horizon) && cadences.includes(plan.cadence);
}

export async function interpretAssistantCommand(command: string): Promise<AssistantPlan> {
  const normalized = command.trim();
  if (!normalized) throw new Error("اكتب أو انطق أمرًا أولًا.");
  const result = await invokeLLM({
    model: "gpt-5-mini",
    messages: [
      { role: "system", content: "أنت محلل أوامر LIFE OS. حوّل أمر المستخدم وحده إلى إجراء واحد فقط من المخطط. لا تنفذ شيئًا، ولا تختر أو تخمّن معرفات عناصر أو محتوى من النظام. لا تطلب أو تكشف بيانات خاصة. عند أمر غير واضح استخدم none واشرح باختصار بالعربية. لا تستخدم أي معلومة غير موجودة في الأمر. حقول العنوان والوصف يجب أن تكون نصوصًا آمنة؛ استخدم سلسلة فارغة عند عدم وجودها. لتغيير الحالة لا تقبل إلا taskId رقمي صريح مذكور في الأمر، وإلا اختر none." },
      { role: "user", content: normalized },
    ],
    response_format: { type: "json_schema", json_schema: { name: "life_os_command", strict: true, schema: assistantSchema } },
  });
  const content = result.choices[0]?.message.content;
  if (typeof content !== "string") throw new Error("لم يتمكن المساعد من فهم الأمر الآن.");
  const parsed: unknown = JSON.parse(content);
  if (!isAssistantPlan(parsed)) throw new Error("تعذر التحقق من خطة الأمر بأمان.");
  return parsed;
}

export async function executeAssistantPlan(userId: number, plan: AssistantPlan) {
  if (!isAssistantPlan(plan)) throw new Error("خطة المساعد غير صالحة.");
  if (plan.action === "none") return { action: plan.action, route: null, message: plan.reply || "أعد صياغة الأمر بصورة أوضح." };
  if (plan.action === "create_task") {
    if (!plan.title.trim()) throw new Error("يحتاج إنشاء المهمة إلى عنوان.");
    await db.createTask(userId, { title: plan.title, description: plan.description || undefined, category: plan.category, priority: "medium", status: plan.status, cadence: plan.cadence });
    await lifecycle.createUserNotification(userId, { type: "assistant", title: "نفّذ مساعد LIFE أمرًا", message: `أُضيفت المهمة «${plan.title}».`, route: "/tasks" });
    return { action: plan.action, route: "/tasks", message: "تمت إضافة المهمة إلى لوحة المهام." };
  }
  if (plan.action === "change_task_status") {
    if (!plan.taskId) throw new Error("اذكر رقم المهمة بوضوح لتغيير حالتها، مثل: غيّر حالة المهمة رقم 12 إلى مكتملة.");
    await db.updateTaskStatus(userId, plan.taskId, plan.status);
    await lifecycle.createUserNotification(userId, { type: "assistant", title: "حُدّثت مهمة", message: `تغيرت حالة المهمة رقم ${plan.taskId}.`, route: "/tasks" });
    return { action: plan.action, route: "/tasks", message: "تم تحديث حالة المهمة." };
  }
  if (plan.action === "create_goal") {
    if (!plan.title.trim()) throw new Error("يحتاج إنشاء الهدف إلى عنوان.");
    await db.createGoal(userId, { title: plan.title, area: plan.category === "health" || plan.category === "finance" || plan.category === "learning" || plan.category === "spirituality" ? plan.category : "personal" });
    await lifecycle.createUserNotification(userId, { type: "assistant", title: "هدف جديد", message: `أُضيف الهدف «${plan.title}».`, route: "/plan" });
    return { action: plan.action, route: "/plan", message: "تمت إضافة الهدف." };
  }
  if (plan.action === "create_life_entry") {
    if (plan.module === "none" || !plan.title.trim()) throw new Error("يحتاج السجل إلى قسم وعنوان واضحين.");
    await db.createLifeEntry(userId, { module: plan.module, title: plan.title, description: plan.description || undefined, category: plan.category, cadence: plan.cadence, status: plan.status === "completed" ? "completed" : "active", progress: plan.status === "completed" ? 100 : 0 });
    await lifecycle.createUserNotification(userId, { type: "assistant", title: "سجل جديد", message: `أُضيف «${plan.title}» إلى قسمك.`, route: `/${plan.module}` });
    return { action: plan.action, route: `/${plan.module}`, message: "تم حفظ السجل في قسمك الشخصي." };
  }
  if (plan.action === "create_plan") {
    if (plan.horizon === "none" || !plan.title.trim()) throw new Error("اذكر عنوان الخطة ومدتها، مثل: أنشئ خطة شهرية للقراءة.");
    await lifecycle.createLifePlan(userId, { title: plan.title, description: plan.description || undefined, horizon: plan.horizon });
    return { action: plan.action, route: "/plan", message: "تمت إضافة الخطة الجديدة." };
  }
  if (plan.action === "create_project") {
    if (!plan.title.trim()) throw new Error("يحتاج إنشاء المشروع إلى اسم.");
    await lifecycle.createPersonalProject(userId, { name: plan.title, description: plan.description || undefined });
    return { action: plan.action, route: "/projects", message: "تم إنشاء المشروع." };
  }
  return { action: plan.action, route: "/analytics?export=1", message: "سأفتح لك التحليلات لتصدير التقرير بعد مراجعة الفلاتر." };
}
