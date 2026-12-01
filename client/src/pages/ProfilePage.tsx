import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Download, FileWarning, ShieldCheck, Trash2, UserRound } from "lucide-react";
import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import SupportPanel from "@/components/SupportPanel";
import { toast } from "sonner";

export default function ProfilePage() {
  const { user, isAuthenticated, logout } = useAuth();
  const utils = trpc.useUtils();
  const preferences = trpc.preferences.get.useQuery(undefined, { enabled: isAuthenticated });
  const updatePreferences = trpc.preferences.update.useMutation({ onSuccess: () => void utils.preferences.get.invalidate(), onError: error => toast.error(error.message) });
  const exportData = trpc.privacy.exportData.useQuery(undefined, { enabled: false, retry: false });
  const requestPrivacy = trpc.privacy.request.useMutation({ onSuccess: result => toast.success(result.reused ? "طلبك قيد المراجعة بالفعل" : "سُجل طلب الخصوصية", { description: "سيتطلب التنفيذ مراجعة تشغيلية قبل أي حذف نهائي." }), onError: error => toast.error(error.message) });
  const downloadExport = async () => {
    const result = await exportData.refetch();
    if (!result.data) return toast.error("تعذر تجهيز ملف التصدير حاليًا");
    const blob = new Blob([JSON.stringify(result.data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `life-os-export-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    requestPrivacy.mutate({ type: "export" });
  };
  return <div className="profile-page"><section className="page-heading"><span className="page-kicker"><UserRound size={14} /> حساب LIFE OS</span><h1>ملفي الشخصي</h1><p>تُستخدم الهوية لتخصيص مساحتك وحماية سجلاتك الشخصية. تبقى يومياتك وصحتك ومالك خاصة ما لم تنشئ سجلًا مشتركًا صراحةً في مساحة الفريق.</p></section><article className="profile-card"><div className="profile-avatar">{user?.name?.slice(0, 2).toUpperCase() || "IO"}</div><div className="profile-details"><h2>{user?.name || "مرحبًا بك في LIFE OS"}</h2><p>{user?.email || "سجّل الدخول لإنشاء مساحة LIFE OS الخاصة بك."}</p><span><ShieldCheck size={14} /> كل السجلات الشخصية التي تضيفها تكون مرتبطة بحسابك.</span></div>{isAuthenticated ? <Button onClick={logout} variant="outline">تسجيل الخروج</Button> : <Button onClick={() => startLogin()} className="life-signin">تسجيل الدخول</Button>}</article>{isAuthenticated && <><section className="privacy-grid"><article className="privacy-panel"><div><ShieldCheck size={18} /><span>التحكم في البيانات</span></div><h2>الموافقات والقياس</h2><p>لا تسجل LIFE OS أحداث استخدام قابلة للقياس إلا بعد موافقتك. بياناتك الشخصية لا تُستخدم للتحليلات التسويقية.</p><label className="privacy-toggle"><input type="checkbox" checked={preferences.data?.analyticsConsent ?? false} onChange={event => updatePreferences.mutate({ analyticsConsent: event.target.checked })} /><span><b>مشاركة قياس استخدام مجهول</b><small>يساعدنا على قياس التهيئة والاحتفاظ دون تضمين محتوى سجلاتك.</small></span></label><label className="privacy-toggle"><input type="checkbox" checked={preferences.data?.productEmailConsent ?? false} onChange={event => updatePreferences.mutate({ productEmailConsent: event.target.checked })} /><span><b>استلام رسائل المنتج</b><small>تحديثات المنتج والمراجعات الدورية عند ربط خدمة الإرسال مستقبلًا.</small></span></label></article><article className="privacy-panel"><div><Download size={18} /><span>قابلية النقل</span></div><h2>تنزيل نسخة من بياناتي</h2><p>نزّل ملف JSON يتضمن بياناتك الشخصية المتاحة الآن: المهام والأهداف والسجلات والمؤشرات وإعداداتك.</p><Button variant="outline" onClick={downloadExport} disabled={exportData.isFetching}><Download size={15} /> {exportData.isFetching ? "جارِ تجهيز الملف..." : "تنزيل بياناتي"}</Button></article><article className="privacy-panel danger-zone"><div><FileWarning size={18} /><span>حذف الحساب</span></div><h2>طلب حذف الحساب</h2><p>يُسجل الطلب للمراجعة التشغيلية أولًا. لا يُحذف أي محتوى فورًا من المتصفح، ويجب إكمال سياسة الاحتفاظ والنسخ الاحتياطي قبل التنفيذ النهائي.</p><Button variant="outline" onClick={() => requestPrivacy.mutate({ type: "deletion" })} disabled={requestPrivacy.isPending}><Trash2 size={15} /> طلب حذف الحساب</Button></article></section><SupportPanel /></>}</div>;
}
