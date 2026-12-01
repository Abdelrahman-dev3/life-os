import { useAuth } from "@/_core/hooks/useAuth";
import { startLogin } from "@/const";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import GlobalSearch from "@/components/GlobalSearch";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import DirectExamplesInitializer from "@/components/DirectExamplesInitializer";
import LifeAssistantPanel from "@/components/LifeAssistantPanel";
import NotificationCenter from "@/components/NotificationCenter";
import OnboardingNudge from "@/components/OnboardingNudge";
import { useLocale } from "@/contexts/LocaleContext";
import { LIFE_MODULES } from "@/lib/lifeModules";
import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  BriefcaseBusiness,
  CircleDollarSign,
  CreditCard,
  CircleUserRound,
  FilePenLine,
  HandHeart,
  HeartPulse,
  House,
  Lightbulb,
  ListTodo,
  Menu,
  Moon,
  PanelLeftClose,
  PanelsTopLeft,
  Sparkles,
  Sun,
  Target,
  Trophy,
  UserPlus,
  UsersRound,
  VenetianMask,
  X,
} from "lucide-react";
import { ReactNode, useMemo, useState } from "react";
import { Link, useLocation } from "wouter";

const icons = {
  planning: Target,
  religion: Moon,
  health: HeartPulse,
  learning: BookOpen,
  culture: VenetianMask,
  relationships: UsersRound,
  projects: BriefcaseBusiness,
  finance: CircleDollarSign,
  volunteer: HandHeart,
  journal: FilePenLine,
  ideas: Lightbulb,
  articles: FilePenLine,
  achievements: Trophy,
  legacy: PanelsTopLeft,
};

export default function LifeShell({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const { user, loading, isAuthenticated, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [darkMode, setDarkMode] = useState(false);
  const { dir } = useLocale();
  const initials = useMemo(() => user?.name?.split(" ").map(part => part[0]).join("").slice(0, 2).toUpperCase() || "IO", [user?.name]);

  const nav = <nav className="life-nav" aria-label="التنقل الرئيسي">
    <Link href="/app" onClick={() => setMobileOpen(false)} className={location === "/app" ? "life-nav-link active" : "life-nav-link"}><House size={17} /> لوحة القيادة</Link>
    <Link href="/analytics" onClick={() => setMobileOpen(false)} className={location === "/analytics" ? "life-nav-link active" : "life-nav-link"}><BarChart3 size={17} /> التحليلات</Link>
    <div className="life-nav-heading">مساحتي</div>
    <Link href="/tasks" onClick={() => setMobileOpen(false)} className={location === "/tasks" ? "life-nav-link active" : "life-nav-link"}><ListTodo size={17} /> مهامي</Link>
    {LIFE_MODULES.map(module => {
      const Icon = icons[module.key];
      return <Link key={module.key} href={module.path} onClick={() => setMobileOpen(false)} className={location === module.path ? "life-nav-link active" : "life-nav-link"}><Icon size={17} /> {module.label}</Link>;
    })}
    <div className="life-nav-heading">التعاون والاشتراك</div>
    <Link href="/team" onClick={() => setMobileOpen(false)} className={location === "/team" ? "life-nav-link active" : "life-nav-link"}><UserPlus size={17} /> فريقي</Link>
    <Link href="/billing" onClick={() => setMobileOpen(false)} className={location === "/billing" ? "life-nav-link active" : "life-nav-link"}><CreditCard size={17} /> الاشتراك والباقات</Link>
  </nav>;

  return <div className={`life-app ${darkMode ? "life-dark" : ""}`} dir={dir}><DirectExamplesInitializer />
    <aside className="life-sidebar">
      <div className="life-brand"><span className="life-brand-mark"><Sparkles size={18} /></span><span><strong>LIFE OS</strong><small>نظامك الشخصي</small></span></div>
      {nav}
      <div className="life-sidebar-footer">
        <Link href="/profile" className={location === "/profile" ? "life-profile-link active" : "life-profile-link"}><span className="life-avatar">{initials}</span><span><strong>{user?.name || "مساحتك الخاصة"}</strong><small>{isAuthenticated ? "بياناتك محفوظة" : "وضع الاستعراض"}</small></span></Link>
      </div>
    </aside>

    {mobileOpen && <div className="life-mobile-drawer"><div className="life-mobile-shade" onClick={() => setMobileOpen(false)} /><div className="life-mobile-panel"><div className="flex items-center justify-between"><div className="life-brand"><span className="life-brand-mark"><Sparkles size={18} /></span><strong>LIFE OS</strong></div><button onClick={() => setMobileOpen(false)} className="life-icon-button"><X size={18} /></button></div>{nav}</div></div>}

    <section className="life-main">
      <header className="life-topbar">
        <div className="flex items-center gap-2">
          <button className="life-menu-button" onClick={() => setMobileOpen(true)} aria-label="فتح القائمة"><Menu size={19} /></button>
          <button className="life-command" onClick={() => setSearchOpen(true)}><span>البحث في LIFE OS</span><kbd>⌘ K</kbd></button>
        </div>
        <div className="life-topbar-actions">
          <button className="life-icon-button" onClick={() => setDarkMode(value => !value)} aria-label="تبديل المظهر">{darkMode ? <Sun size={17} /> : <Moon size={17} />}</button>
          <NotificationCenter enabled={isAuthenticated} />
          <LanguageSwitcher compact />
          {loading ? <span className="text-xs text-slate-400">...</span> : isAuthenticated ? <button className="life-icon-button" onClick={logout} title="تسجيل الخروج"><PanelLeftClose size={17} /></button> : <Button onClick={() => startLogin()} className="life-signin">تسجيل الدخول</Button>}
        </div>
      </header>
      <div className="life-content">{isAuthenticated && <OnboardingNudge />}{children}</div>
    </section>

    <button className="life-ai-button" onClick={() => setAssistantOpen(true)}><Brain size={18} /><span>مساعد LIFE</span></button>
    <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
    <Dialog open={assistantOpen} onOpenChange={setAssistantOpen}><DialogContent className="life-ai-dialog"><DialogHeader><DialogTitle className="flex items-center gap-2"><Brain size={18} className="text-indigo-600" /> مساعد LIFE</DialogTitle></DialogHeader><LifeAssistantPanel isAuthenticated={isAuthenticated} onClose={() => setAssistantOpen(false)} /></DialogContent></Dialog>
  </div>;
}
