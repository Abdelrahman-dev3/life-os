import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

export default function DirectExamplesInitializer() {
  const { isAuthenticated } = useAuth();
  const started = useRef(false);
  const [open, setOpen] = useState(false);
  const utils = trpc.useUtils();
  const initialize = trpc.examples.initializeAll.useMutation({ onSuccess: result => { setOpen(false); if (result.created) { toast.success("أُضيفت أمثلة بداية قابلة للتعديل داخل أقسامك."); void utils.life.invalidate(); void utils.tasks.list.invalidate(); void utils.planning.list.invalidate(); void utils.projects.list.invalidate(); } else toast.message("تمت تهيئة أمثلة البداية في حسابك مسبقًا."); }, onError: error => toast.error(error.message) });
  useEffect(() => { if (!isAuthenticated || started.current) return; started.current = true; setOpen(true); }, [isAuthenticated]);
  if (!isAuthenticated) return null;
  return <Dialog open={open} onOpenChange={setOpen}><DialogContent dir="rtl" className="entry-dialog"><DialogHeader><DialogTitle>ابدأ بأمثلة عملية جاهزة</DialogTitle><DialogDescription>سأضيف سجلات قابلة للتعديل مباشرة داخل أقسامك: مهام، خطط، صحة، دين، مالية ومشاريع. لن يتم إنشاء أي بيانات قبل موافقتك.</DialogDescription></DialogHeader><DialogFooter><Button type="button" variant="outline" onClick={() => setOpen(false)}>ليس الآن</Button><Button type="button" disabled={initialize.isPending} onClick={() => initialize.mutate()}>{initialize.isPending ? "جارِ الإضافة..." : "إضافة الأمثلة إلى حسابي"}</Button></DialogFooter></DialogContent></Dialog>;
}
