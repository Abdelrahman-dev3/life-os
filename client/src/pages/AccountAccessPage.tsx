import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { ArrowLeft, ShieldCheck, Sparkles } from "lucide-react";
import { Link } from "wouter";

export default function AccountAccessPage() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <div className="account-page"><section><span><Sparkles size={23} /></span><h1>أنت داخل LIFE OS بالفعل.</h1><p>يمكنك العودة إلى مساحتك الشخصية ومتابعة إيقاعك من حيث توقفت.</p><Link href="/app" className="account-primary">فتح مساحتي <ArrowLeft size={16} /></Link></section></div>;
  return <div className="account-page"><section><span><ShieldCheck size={23} /></span><p className="account-kicker">وصول آمن إلى LIFE OS</p><h1>أنشئ مساحة<br />تتحرك معك.</h1><p>باستخدام الدخول الآمن، ينشأ حسابك تلقائيًا في أول مرة وتبقى بياناتك مرتبطة بمساحتك فقط.</p><div><Button onClick={startLogin} className="account-primary">إنشاء حساب مجانًا <ArrowLeft size={16} /></Button><Button variant="outline" onClick={startLogin}>تسجيل الدخول</Button></div><small>لا نطلب كلمة مرور محلية؛ تستخدم LIFE OS مزود الدخول الآمن الموجود في المنصة.</small></section></div>;
}
