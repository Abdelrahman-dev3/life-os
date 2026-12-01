import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { CheckCircle2, Loader2, Mic, MicOff, Send, ShieldCheck, Sparkles } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { useLocation } from "wouter";

type AssistantPlan = { action: "create_task" | "change_task_status" | "create_goal" | "create_life_entry" | "create_plan" | "create_project" | "open_analytics_export" | "none"; reply: string; title: string; description: string; category: "focus" | "health" | "finance" | "learning" | "spirituality" | "personal" | "planning" | "religion" | "culture" | "relationships" | "projects" | "volunteer" | "journal" | "ideas" | "articles" | "achievements" | "legacy"; status: "pending" | "in_progress" | "review" | "completed"; taskId: number; module: "planning" | "religion" | "health" | "learning" | "culture" | "relationships" | "projects" | "finance" | "volunteer" | "journal" | "ideas" | "articles" | "achievements" | "legacy" | "none"; horizon: "weekly" | "monthly" | "yearly" | "three_year" | "five_year" | "ten_year" | "none"; cadence: "daily" | "weekly" | "monthly" | "custom" };
type SpeechRecognizer = { lang: string; interimResults: boolean; continuous: boolean; start: () => void; stop: () => void; onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onerror: ((event: { error: string }) => void) | null; onend: (() => void) | null };
type SpeechConstructor = new () => SpeechRecognizer;

export default function LifeAssistantPanel({ isAuthenticated, onClose }: { isAuthenticated: boolean; onClose: () => void }) {
  const [, setLocation] = useLocation();
  const [command, setCommand] = useState("");
  const [plan, setPlan] = useState<AssistantPlan | null>(null);
  const [listening, setListening] = useState(false);
  const recognition = useRef<SpeechRecognizer | null>(null);
  const interpret = trpc.assistant.plan.useMutation({ onSuccess: data => setPlan(data), onError: error => toast.error(error.message) });
  const execute = trpc.assistant.execute.useMutation({ onSuccess: result => { toast.success(result.message); setPlan(null); setCommand(""); if (result.route) setLocation(result.route); onClose(); }, onError: error => toast.error(error.message) });
  const actionLabel = useMemo(() => ({ create_task: "إضافة مهمة", change_task_status: "تغيير حالة مهمة", create_goal: "إضافة هدف", create_life_entry: "إضافة سجل", create_plan: "إنشاء خطة", create_project: "إنشاء مشروع", open_analytics_export: "فتح التصدير", none: "طلب توضيح" } as Record<string, string>), []);

  function requestPlan() {
    if (!isAuthenticated) return startLogin();
    if (!command.trim()) return toast.message("اكتب أو انطق الأمر أولًا.");
    setPlan(null);
    interpret.mutate({ command: command.trim() });
  }
  function toggleListening() {
    if (!isAuthenticated) return startLogin();
    if (listening) { recognition.current?.stop(); return; }
    const browser = window as Window & { SpeechRecognition?: SpeechConstructor; webkitSpeechRecognition?: SpeechConstructor };
    const Recognition = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
    if (!Recognition) return toast.message("الإدخال الصوتي غير مدعوم في هذا المتصفح. يمكنك كتابة الأمر مباشرةً.");
    const next = new Recognition();
    next.lang = document.documentElement.lang === "en" ? "en-US" : "ar-SA";
    next.interimResults = false;
    next.continuous = false;
    next.onresult = event => setCommand(Array.from(event.results).map(result => result[0]?.transcript ?? "").join(" ").trim());
    next.onerror = event => { setListening(false); toast.error(event.error === "not-allowed" ? "لم يُمنح المتصفح إذن الميكروفون." : "تعذر التقاط الأمر الصوتي. حاول مرة أخرى أو اكتبه."); };
    next.onend = () => setListening(false);
    recognition.current = next;
    setListening(true);
    next.start();
  }

  return <div className="life-assistant-panel" dir="rtl"><div className="assistant-intro"><span><Sparkles size={16} /></span><div><h3>مساعد LIFE الذكي</h3><p>اطلب إجراءً واحدًا، ثم راجع الخطة وأكّد التنفيذ بنفسك.</p></div></div><div className="assistant-command-row"><Input value={command} onChange={event => setCommand(event.target.value)} onKeyDown={event => { if (event.key === "Enter") requestPlan(); }} placeholder="مثال: أضف مهمة يومية للمشي لمدة 20 دقيقة" disabled={interpret.isPending || execute.isPending} /><button className={`assistant-mic ${listening ? "listening" : ""}`} onClick={toggleListening} aria-label={listening ? "إيقاف الاستماع" : "بدء الإدخال الصوتي"}>{listening ? <MicOff size={17} /> : <Mic size={17} />}</button><Button size="sm" onClick={requestPlan} disabled={interpret.isPending || execute.isPending}>{interpret.isPending ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}</Button></div><div className="assistant-examples"><button onClick={() => setCommand("أضف مهمة يومية للمشي لمدة 20 دقيقة")}>أضف مهمة يومية للمشي</button><button onClick={() => setCommand("أنشئ خطة شهرية لتطوير القراءة")}>أنشئ خطة شهرية</button><button onClick={() => setCommand("أضف نشاطًا في صحتي بعنوان نوم مبكر")}>أضف نشاطًا صحيًا</button></div><p className="assistant-privacy"><ShieldCheck size={14} /> لا يحفظ LIFE OS تسجيلات صوتية. التحويل الصوتي يتم في متصفحك؛ لا يُرسل إلى النظام إلا النص الذي تؤكده.</p>{plan && <div className={`assistant-plan ${plan.action === "none" ? "needs-clarification" : ""}`}><div><span className="assistant-plan-badge">{actionLabel[plan.action] ?? "إجراء"}</span><h4>{plan.title || "يحتاج المساعد إلى توضيح"}</h4><p>{plan.reply}</p>{plan.description && <small>{plan.description}</small>}</div>{plan.action !== "none" ? <Button onClick={() => execute.mutate(plan)} disabled={execute.isPending} className="assistant-confirm">{execute.isPending ? <Loader2 className="animate-spin" size={16} /> : <CheckCircle2 size={16} />} تأكيد التنفيذ</Button> : <Button variant="outline" onClick={() => setPlan(null)}>تعديل الأمر</Button>}</div>}</div>;
}
