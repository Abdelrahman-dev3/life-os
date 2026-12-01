import { describe, expect, it } from "vitest";
import { translateText } from "../client/src/contexts/LocaleContext";

describe("LIFE OS locale translations", () => {
  it("translates shared Arabic navigation and search text into English", () => {
    expect(translateText("لوحة القيادة", "en")).toBe("Dashboard");
    expect(translateText("البحث في LIFE OS", "en")).toBe("Search LIFE OS");
    expect(translateText("الاشتراك والباقات", "en")).toBe("Plans & billing");
  });

  it("preserves Arabic source text and whitespace when Arabic is selected", () => {
    expect(translateText("  مهامي ", "ar")).toBe("  مهامي ");
  });

  it("covers protected and recovery route messaging in English", () => {
    expect(translateText("سجّل الدخول أولًا", "en")).toBe("Sign in first");
    expect(translateText("دعوة إلى مساحة LIFE OS", "en")).toBe("Invitation to a LIFE OS workspace");
    expect(translateText("لم نعثر على هذه الصفحة", "en")).toBe("We could not find this page");
    expect(translateText("إنشاء حساب مجانًا", "en")).toBe("Create a free account");
  });
});
