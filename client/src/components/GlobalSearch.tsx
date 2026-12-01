import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useLocale } from "@/contexts/LocaleContext";
import { LIFE_MODULES } from "@/lib/lifeModules";
import { BarChart3, ChevronLeft, CreditCard, House, ListTodo, Search, UsersRound } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useLocation } from "wouter";

type SearchRoute = { path: string; ar: string; en: string; icon: typeof House; keywords: string };
const routes: SearchRoute[] = [
  { path: "/app", ar: "لوحة القيادة", en: "Dashboard", icon: House, keywords: "dashboard home لوحة القيادة" },
  { path: "/analytics", ar: "التحليلات", en: "Analytics", icon: BarChart3, keywords: "analytics insights التحليلات" },
  { path: "/tasks", ar: "مهامي", en: "My tasks", icon: ListTodo, keywords: "tasks todo مهامي" },
  { path: "/team", ar: "فريقي", en: "My team", icon: UsersRound, keywords: "team members فريقي" },
  { path: "/billing", ar: "الاشتراك والباقات", en: "Plans & billing", icon: CreditCard, keywords: "billing plans subscription الاشتراك الباقات" },
  ...LIFE_MODULES.map(module => ({ path: module.path, ar: module.label, en: module.label, icon: ListTodo, keywords: `${module.label} ${module.key}` })),
];

export default function GlobalSearch({ open, onOpenChange }: { open: boolean; onOpenChange: (value: boolean) => void }) {
  const [, navigate] = useLocation();
  const { locale } = useLocale();
  const [query, setQuery] = useState("");
  const copy = locale === "ar" ? { title: "بحث LIFE OS", description: "انتقل مباشرة إلى أي مساحة في LIFE OS", placeholder: "ابحث عن صفحة أو مساحة...", pages: "الصفحات والمساحات", empty: "لا توجد نتائج." } : { title: "Search LIFE OS", description: "Jump straight to any LIFE OS workspace", placeholder: "Search a page or workspace...", pages: "Pages & spaces", empty: "No results found." };

  useEffect(() => {
    const onKeydown = (event: KeyboardEvent) => { if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); onOpenChange(true); } };
    window.addEventListener("keydown", onKeydown);
    return () => window.removeEventListener("keydown", onKeydown);
  }, [onOpenChange]);

  const normalized = query.trim().toLowerCase();
  const matchingRoutes = useMemo(() => routes.filter(route => !normalized || `${route.ar} ${route.en} ${route.keywords}`.toLowerCase().includes(normalized)), [normalized]);
  const select = (path: string) => { navigate(path); setQuery(""); onOpenChange(false); };

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="life-search-dialog" dir={locale === "ar" ? "rtl" : "ltr"}><DialogHeader><DialogTitle className="flex items-center gap-2"><Search size={18} className="text-indigo-600" /> {copy.title}</DialogTitle><DialogDescription>{copy.description}</DialogDescription></DialogHeader><Input autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder={copy.placeholder} aria-label={copy.title} /><div className="life-search-results">{matchingRoutes.length > 0 && <section><span className="life-search-group-title">{copy.pages}</span>{matchingRoutes.map(route => { const Icon = route.icon; return <button key={route.path} onClick={() => select(route.path)}><Icon size={16} /><span>{locale === "ar" ? route.ar : route.en}</span><ChevronLeft size={15} /></button>; })}</section>}{!matchingRoutes.length && <p className="life-search-empty">{copy.empty}</p>}</div></DialogContent></Dialog>;
}
