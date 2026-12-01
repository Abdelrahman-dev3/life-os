import { Download, RefreshCw, WifiOff, X } from "lucide-react";
import { useEffect, useState } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export default function PwaControls() {
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [updateRegistration, setUpdateRegistration] = useState<ServiceWorkerRegistration | null>(null);
  const [offline, setOffline] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const previewMode = import.meta.env.DEV ? new URLSearchParams(window.location.search).get("pwaPreview") : null;

  useEffect(() => {
    const canRegisterWorker = !import.meta.env.DEV && window.isSecureContext && "serviceWorker" in navigator;
    if (import.meta.env.DEV && "serviceWorker" in navigator) {
      void navigator.serviceWorker.getRegistrations().then(registrations => Promise.all(registrations.map(registration => registration.unregister())));
      void caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith("life-os-")).map(key => caches.delete(key))));
    }
    let active = true;
    let reloading = false;

    const register = async () => {
      const registration = await navigator.serviceWorker.register("/service-worker.js");
      const inspectWorker = () => {
        if (registration.waiting && navigator.serviceWorker.controller) setUpdateRegistration(registration);
      };
      registration.addEventListener("updatefound", () => {
        const worker = registration.installing;
        worker?.addEventListener("statechange", () => {
          if (worker.state === "installed") inspectWorker();
        });
      });
      inspectWorker();
    };

    if (canRegisterWorker) void register().catch(() => undefined);
    const onBeforeInstall = (event: Event) => { event.preventDefault(); if (active) setInstallPrompt(event as BeforeInstallPromptEvent); };
    const onOnline = () => setOffline(false);
    const onOffline = () => setOffline(true);
    const onControllerChange = () => { if (!reloading) { reloading = true; window.location.reload(); } };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    if (canRegisterWorker) navigator.serviceWorker.addEventListener("controllerchange", onControllerChange);
    setOffline(!navigator.onLine);

    return () => {
      active = false;
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      if (canRegisterWorker) navigator.serviceWorker.removeEventListener("controllerchange", onControllerChange);
    };
  }, []);

  const install = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const activateUpdate = () => updateRegistration?.waiting?.postMessage({ type: "SKIP_WAITING" });
  const shouldShowInstall = Boolean(installPrompt) && !dismissed;

  if (offline || previewMode === "offline") return <div className="pwa-banner pwa-offline" role="status"><WifiOff size={16} /><span>أنت غير متصل. ستبقى الصفحات المخزنة متاحة، وستُزامن تحديثات المهام المؤجلة عند عودة الاتصال.</span></div>;
  if (updateRegistration || previewMode === "update") return <div className="pwa-banner" role="status"><RefreshCw size={16} /><span>يتوفر تحديث جديد لـ LIFE OS.</span><button onClick={activateUpdate}>تحديث الآن</button></div>;
  if (!shouldShowInstall) return null;
  return <div className="pwa-install-card" role="dialog" aria-label="تثبيت LIFE OS كتطبيق">
    <div className="pwa-icon"><span>IO</span></div>
    <div><strong>استخدم LIFE OS كتطبيق</strong><p>ثبّته للوصول السريع وتجربة أكثر تركيزًا.</p></div>
    <button className="pwa-primary" onClick={install}><Download size={15} /> تثبيت</button>
    <button className="pwa-dismiss" onClick={() => setDismissed(true)} aria-label="إغلاق"><X size={16} /></button>
  </div>;
}
