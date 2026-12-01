import { LIFE_EXAMPLES, getLifeExample, getModuleExamples } from "../shared/lifeExamples";
import { describe, expect, it } from "vitest";

const expectedCategories: Record<string, string[]> = {
  tasks: ["health", "finance", "planning"],
  planning: ["أهدافي", "مراجعاتي", "خطواتي"],
  religion: ["صلواتي", "أذكاري", "قرآني", "رمضاني", "زكاتي"],
  health: ["رياضتي", "نومي", "أكلي"],
  learning: ["دوراتي", "كتبي", "مهاراتي"],
  culture: ["أفلامي", "موسيقاي", "فعالياتي"],
  relationships: ["عائلتي", "أصدقائي", "مهنيتي"],
  projects: ["مشاريعي الشخصية", "مشاريعي المهنية", "معالمي"],
  finance: ["دخلي", "مصروفاتي", "ادخاري", "استثماري"],
  volunteer: ["مبادراتي", "فعالياتي", "أثري"],
  journal: ["تأملاتي", "امتناني", "مشاعري"],
  ideas: ["أفكار جديدة", "قيد التطوير", "قابلة للتنفيذ"],
  articles: ["مسوداتي", "مقالاتي المنشورة", "أفكار للكتابة"],
  achievements: ["إنجازاتي الشخصية", "إنجازاتي المهنية", "شاراتي"],
  legacy: ["تعليماتي", "أصولي", "مستفيدوني"],
};

describe("LIFE OS editable example library", () => {
  it("provides exactly three realistic examples for every declared subcategory", () => {
    Object.entries(expectedCategories).forEach(([module, categories]) => {
      const examples = getModuleExamples(module as Parameters<typeof getModuleExamples>[0]);
      if (module === "tasks") {
        expect(examples).toHaveLength(3);
        expect(examples.map(example => example.category).sort()).toEqual([...categories].sort());
      } else categories.forEach(category => expect(examples.filter(example => example.category === category)).toHaveLength(3));
    });
    const nonTaskCategoryCount = Object.entries(expectedCategories).filter(([module]) => module !== "tasks").flatMap(([, categories]) => categories).length;
    expect(LIFE_EXAMPLES).toHaveLength(nonTaskCategoryCount * 3 + 3);
  });

  it("contains the $2,000 monthly salary example and never treats templates as user records", () => {
    const salary = getLifeExample("finance-دخلي-1");
    expect(salary).toMatchObject({ title: "تأكيد راتب الشهر الصافي", amountCents: 200000, cadence: "monthly" });
    expect(salary?.description).toContain("مثال جاهز قابل للتعديل وليس بيانات مستخدم فعلية");
    expect(getLifeExample("does-not-exist")).toBeNull();
  });
});
