import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { type ExampleModule } from "@shared/lifeExamples";
import { trpc } from "@/lib/trpc";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

export default function ClearSectionExamplesButton({ module, onCleared }: { module: ExampleModule; onCleared: () => void }) {
  const { isAuthenticated } = useAuth();
  const clear = trpc.examples.clearModule.useMutation({ onSuccess: result => { onCleared(); toast.success(result.deleted ? "حُذفت أمثلة هذا القسم، وبقيت سجلاتك الأصلية." : "لا توجد أمثلة جاهزة لحذفها في هذا القسم."); }, onError: error => toast.error(error.message) });
  if (!isAuthenticated) return null;
  return <Button type="button" size="sm" variant="outline" className="clear-examples-button" disabled={clear.isPending} onClick={() => { if (window.confirm("سيُحذف فقط ما أُضيف من أمثلة جاهزة داخل هذا القسم. لن تُحذف سجلاتك الأصلية. هل تريد المتابعة؟")) clear.mutate({ module }); }}>{clear.isPending ? <Loader2 className="animate-spin" size={14} /> : <Trash2 size={14} />} حذف أمثلة هذا القسم</Button>;
}
