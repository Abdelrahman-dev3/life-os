import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { trpc } from "@/lib/trpc";
import { CheckCircle2, Link2, ShieldAlert } from "lucide-react";
import { useRoute, Link } from "wouter";
import { toast } from "sonner";

export default function InviteAcceptPage() {
  const [, params] = useRoute("/invite/:token");
  const { isAuthenticated } = useAuth();
  const accept = trpc.team.acceptInvite.useMutation({ onSuccess: () => { toast.success("تم الانضمام إلى مساحة الفريق"); window.location.assign("/team"); }, onError: error => toast.error(error.message) });
  const token = params?.token || "";
  if (!isAuthenticated) return <div className="invite-page"><span><Link2 size={25} /></span><h1>دعوة إلى مساحة LIFE OS</h1><p>سجّل الدخول بالحساب المرتبط بالبريد الذي استلم الدعوة، ثم أكمل الانضمام بأمان.</p><Button onClick={startLogin}>تسجيل الدخول للقبول</Button></div>;
  return <div className="invite-page"><span><CheckCircle2 size={25} /></span><h1>انضم إلى الفريق</h1><p>راجع الدعوة ثم أضف هذه المساحة إلى حسابك. ستظل صلاحيتك قابلة للإدارة من مالك المساحة.</p><Button onClick={() => accept.mutate({ token })} disabled={accept.isPending}>{accept.isPending ? "جارِ القبول..." : "قبول الدعوة"}</Button><Link href="/app">العودة إلى مساحتي</Link></div>;
}
