import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { trpc } from "@/lib/trpc";
import { Bell, CheckCheck, Circle, ExternalLink } from "lucide-react";
import { useLocation } from "wouter";

export default function NotificationCenter({ enabled }: { enabled: boolean }) {
  const [, setLocation] = useLocation();
  const utils = trpc.useUtils();
  const notifications = trpc.notifications.list.useQuery(undefined, { enabled, retry: false });
  const markRead = trpc.notifications.markRead.useMutation({ onSuccess: () => void utils.notifications.list.invalidate() });
  const markAll = trpc.notifications.markAllRead.useMutation({ onSuccess: () => void utils.notifications.list.invalidate() });
  const items = notifications.data ?? [];
  const unreadCount = items.filter(item => !item.readAt).length;
  if (!enabled) return null;
  return <DropdownMenu><DropdownMenuTrigger asChild><button className="life-icon-button notification-trigger" aria-label={`التنبيهات${unreadCount ? `، ${unreadCount} غير مقروءة` : ""}`}><Bell size={17} />{unreadCount > 0 && <span className="notification-count">{unreadCount > 9 ? "9+" : unreadCount}</span>}</button></DropdownMenuTrigger><DropdownMenuContent align="end" className="notification-menu"><div dir="rtl"><div className="notification-menu-head"><div><b>التنبيهات</b><small>{unreadCount ? `${unreadCount} تحتاج انتباهك` : "كل شيء تحت السيطرة"}</small></div><Button variant="ghost" size="sm" disabled={!unreadCount || markAll.isPending} onClick={() => markAll.mutate()}><CheckCheck size={15} /> قراءة الكل</Button></div><div className="notification-list">{notifications.isLoading ? <div className="notification-empty"><Circle className="animate-spin" size={16} /> جارِ التحميل...</div> : notifications.isError ? <div className="notification-empty"><span>تعذر تحميل التنبيهات.</span><button onClick={() => void notifications.refetch()}>إعادة المحاولة</button></div> : items.length ? items.map(item => <button key={item.id} className={`notification-item ${item.readAt ? "read" : "unread"}`} onClick={() => { if (!item.readAt) markRead.mutate({ notificationId: item.id }); if (item.route) setLocation(item.route); }}><span className={`notification-type ${item.type}`}><Bell size={14} /></span><span><b>{item.title}</b><small>{item.message}</small><time>{new Date(item.createdAt).toLocaleDateString("ar-SA", { month: "short", day: "numeric" })}</time></span>{item.route && <ExternalLink size={13} />}</button>) : <div className="notification-empty"><Bell size={19} /> لا توجد تنبيهات حتى الآن.</div>}</div></div></DropdownMenuContent></DropdownMenu>;
}
