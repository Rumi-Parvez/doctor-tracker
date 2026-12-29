"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, ChevronRight, LogOut, Menu, ShieldCheck, UserRound, X } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { ROLE_NAV, ROLE_PORTAL_LABEL, notificationHref } from "@/components/portal-nav";
import { Avatar, FullPageLoader, buttonClasses } from "@/components/ui-kit";
import { useSocketEvents } from "@/hooks/use-socket";
import { api, apiFetch } from "@/lib/api";
import { cn, roleHome, roleLabel, timeAgo } from "@/lib/utils";
import type { NotificationItem, Role } from "@/types";

export function DashboardShell({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const nav = ROLE_NAV[role];

  useEffect(() => {
    if (loading) return;
    if (!user) {
      router.replace(`/login?next=${encodeURIComponent(pathname)}`);
      return;
    }
    if (user.role !== role) router.replace(roleHome(user.role));
  }, [loading, user, role, router, pathname]);

  useEffect(() => {
    // Close any open menus/popovers after navigating to a different portal section.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMobileOpen(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBellOpen(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setProfileOpen(false);
  }, [pathname]);

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "shell"],
    queryFn: () => apiFetch<NotificationItem[]>("/notifications", { query: { limit: 8 } }),
    enabled: Boolean(user) && user?.role === role,
    refetchInterval: 30_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["notifications", "shell"] }),
        "lab:report:updated": () => queryClient.invalidateQueries({ queryKey: ["notifications", "shell"] }),
        "invoice:updated": () => queryClient.invalidateQueries({ queryKey: ["notifications", "shell"] }),
      }),
      [queryClient]
    )
  );

  const markRead = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["notifications"] }),
  });

  const markAllRead = useMutation({
    mutationFn: () => api("/notifications/read-all", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      toast.success("All notifications marked as read");
    },
  });

  const notifications = notificationsQuery.data?.data || [];
  const unread = Number(notificationsQuery.data?.meta?.unreadCount || 0);

  const activeItem = useMemo(() => {
    const items = nav.flatMap((g) => g.items);
    const sorted = [...items].sort((a, b) => b.href.length - a.href.length);
    return sorted.find((item) => pathname === item.href || pathname.startsWith(`${item.href}/`));
  }, [nav, pathname]);

  if (loading || !user || user.role !== role) {
    return <FullPageLoader label="Preparing your workspace..." />;
  }

  const profileHref = `/${role === "SUPER_ADMIN" ? "admin" : role === "BRANCH_MANAGER" ? "manager" : role === "DOCTOR" ? "doctor" : role === "RECEPTIONIST" ? "reception" : role === "LAB_TECHNICIAN" ? "lab-technician" : role === "LAB_REVIEWER" ? "lab-reviewer" : role === "ACCOUNTANT" ? "accountant" : "patient"}/profile`;

  async function handleLogout() {
    await logout();
    toast.success("Signed out");
    router.replace("/login");
  }

  async function openNotification(item: NotificationItem) {
    setBellOpen(false);
    if (!item.readAt) markRead.mutate(item.id);
    router.push(notificationHref(role, item));
  }

  const sidebar = (
    <div className="flex h-full flex-col bg-white">
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-slate-100 px-5">
        <Logo/>
        <button
          type="button"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
      <div className="border-b border-slate-100 px-5 py-3">
        <p className="text-[10px] font-semibold tracking-[0.16em] text-teal-700 uppercase">{ROLE_PORTAL_LABEL[role]}</p>
        <p className="mt-0.5 truncate text-xs text-slate-500">
          {user.branch?.name ? `${user.branch.name} branch` : "All branches"}
        </p>
      </div>
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {nav.map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium transition",
                      active ? "bg-teal-50 text-teal-800 shadow-[inset_0_0_0_1px_rgba(15,118,110,0.08)]" : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <Icon className={cn("h-4 w-4 shrink-0", active ? "text-teal-700" : "text-slate-400")} />
                    <span className="truncate">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>
      <div className="border-t border-slate-100 p-3">
        <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
          <Avatar src={user.avatar} name={user.fullName} size={34} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-slate-800">{user.fullName}</p>
            <p className="truncate text-[10px] text-slate-500">{roleLabel(user.role)}</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#f6faf9]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200/80 lg:block">{sidebar}</aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button type="button" aria-label="Close menu overlay" className="absolute inset-0 bg-slate-900/40 backdrop-blur-[2px]" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 left-0 w-[272px] max-w-[85vw] shadow-2xl">{sidebar}</div>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur-xl sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-900">{activeItem?.label || "Workspace"}</p>
              <p className="hidden truncate text-[11px] text-slate-400 sm:block">
                CarePoint Healthcare &amp; Diagnostic Center · {user.branch?.name || "All branches"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Link href="/" className={buttonClasses("ghost", "sm", "hidden sm:inline-flex")}>
              Public website
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setBellOpen((v) => !v);
                  setProfileOpen(false);
                }}
                className="relative rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
                aria-label="Notifications"
              >
                <Bell className="h-[18px] w-[18px]" />
                {unread > 0 ? (
                  <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                    {unread > 9 ? "9+" : unread}
                  </span>
                ) : null}
              </button>
              {bellOpen ? (
                <>
                  <button type="button" tabIndex={-1} aria-hidden="true" className="fixed inset-0 z-30 cursor-default" onClick={() => setBellOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                      <p className="text-sm font-semibold text-slate-900">Notifications</p>
                      <button
                        type="button"
                        disabled={unread === 0 || markAllRead.isPending}
                        onClick={() => markAllRead.mutate()}
                        className="text-[11px] font-semibold text-teal-700 hover:text-teal-900 disabled:opacity-40"
                      >
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-[340px] overflow-y-auto">
                      {notifications.length === 0 ? (
                        <p className="px-4 py-8 text-center text-xs text-slate-400">No notifications yet.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => openNotification(n)}
                            className={cn(
                              "flex w-full items-start gap-2.5 border-b border-slate-50 px-4 py-3 text-left transition hover:bg-slate-50",
                              !n.readAt && "bg-teal-50/40"
                            )}
                          >
                            <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", n.readAt ? "bg-slate-200" : "bg-teal-500")} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-slate-800">{n.title}</span>
                              <span className="mt-0.5 line-clamp-2 block text-[11px] leading-relaxed text-slate-500">{n.message}</span>
                              <span className="mt-1 block text-[10px] text-slate-400">{timeAgo(n.createdAt)}</span>
                            </span>
                            <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-300" />
                          </button>
                        ))
                      )}
                    </div>
                    {role === "PATIENT" ? (
                      <Link href="/patient/notifications" onClick={() => setBellOpen(false)} className="block border-t border-slate-100 px-4 py-2.5 text-center text-[11px] font-semibold text-teal-700 hover:bg-slate-50">
                        View all notifications
                      </Link>
                    ) : null}
                  </div>
                </>
              ) : null}
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((v) => !v);
                  setBellOpen(false);
                }}
                className="flex items-center gap-2 rounded-xl py-1 pr-2 pl-1 transition hover:bg-slate-100"
                aria-label="Account menu"
              >
                <Avatar src={user.avatar} name={user.fullName} size={32} />
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-slate-700 md:block">{user.fullName}</span>
              </button>
              {profileOpen ? (
                <>
                  <button type="button" tabIndex={-1} aria-hidden="true" className="fixed inset-0 z-30 cursor-default" onClick={() => setProfileOpen(false)} />
                  <div className="absolute right-0 z-40 mt-2 w-60 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                      <p className="truncate text-[11px] text-slate-500">{user.email}</p>
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-700">
                        <ShieldCheck className="h-3 w-3" /> {roleLabel(user.role)}
                      </p>
                    </div>
                    <div className="p-1.5">
                      <Link href={profileHref} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                        <UserRound className="h-3.5 w-3.5" /> Profile &amp; security
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign out
                      </button>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 pt-5 pb-24 sm:px-6 sm:pt-6 lg:px-8 lg:pb-12">{children}</main>
      </div>
    </div>
  );
}
