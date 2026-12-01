import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { LifeBuoy, Send } from "lucide-react";
import { FormEvent, useState } from "react";
import { toast } from "sonner";

const labels = { open: "مفتوح", in_progress: "قيد المعالجة", resolved: "تم الحل" } as const;

export default function SupportPanel() {
  const utils = trpc.useUtils();
  const requests = trpc.support.list.useQuery();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const create = trpc.support.create.useMutation({ onSuccess: () => { setSubject(""); setMessage(""); void utils.support.list.invalidate(); toast.success("تم إرسال طلب الدعم", { description: "سيظهر تحديثه داخل حسابك." }); }, onError: error => toast.error(error.message) });
  const submit = (event: FormEvent<HTMLFormElement>) => { event.preventDefault(); if (subject.trim().length < 3 || message.trim().length < 10) return toast.error("اكتب عنوانًا واضحًا ووصفًا لا يقل عن 10 أحرف."); create.mutate({ subject, message }); };
  return <section className="support-panel"><div className="support-panel-head"><div><span><LifeBuoy size={16} /> الدعم</span><h2>هل تحتاج مساعدة؟</h2><p>أرسل طلبًا من حسابك. لا تشارك كلمات مرور أو مفاتيح أو معلومات مالية حساسة في الرسالة.</p></div></div><form onSubmit={submit} className="support-form"><Input value={subject} onChange={event => setSubject(event.target.value)} maxLength={180} placeholder="عنوان الطلب" /><textarea value={message} onChange={event => setMessage(event.target.value)} maxLength={5000} placeholder="اشرح ما حدث، وما الذي تتوقعه، وأي خطوات تساعدنا على التحقق." /><Button type="submit" disabled={create.isPending}><Send size={15} /> {create.isPending ? "جارِ الإرسال..." : "إرسال طلب الدعم"}</Button></form><div className="support-request-list">{requests.isLoading ? <p>جارِ تحميل طلباتك...</p> : requests.isError ? <div className="support-error"><p>تعذر تحميل طلبات الدعم الخاصة بك. لا يعني ذلك أن طلباتك غير موجودة.</p><Button type="button" variant="outline" size="sm" onClick={() => void requests.refetch()}>إعادة المحاولة</Button></div> : requests.data?.length ? requests.data.map(request => <article key={request.id}><div><b>{request.subject}</b><small>{new Date(request.updatedAt).toLocaleDateString("ar-SA", { month: "short", day: "numeric" })}</small></div><span className={`support-status ${request.status}`}>{labels[request.status]}</span></article>) : <p>لا توجد طلبات دعم سابقة في هذا الحساب.</p>}</div></section>;
}
