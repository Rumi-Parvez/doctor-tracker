"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  ArrowRight,
  Bell,
  BookOpen,
  ChevronDown,
  FolderTree,
  HeartPulse,
  Home,
  LayoutDashboard,
  LogOut,
  Menu,
  ScrollText,
  Search,
  Settings,
  Stethoscope,
  UserCog,
  UserRound,
  Users,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Avatar, FullPageLoader, Modal } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { cn, roleHome, timeAgo, titleCase } from "@/lib/utils";
import type { Activity as ActivityItem, Article, Doctor, Role, User } from "@/types";

type NavItem = { href: string; label: string; icon: LucideIcon };
type NavGroup = { label: string; items: NavItem[] };

const navigation: Record<Role, NavGroup[]> = {
  admin: [
    {
      label: "Workspace",
      items: [
        { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
        { href: "/admin/patients", label: "Patients", icon: Users },
        { href: "/admin/users", label: "Users", icon: UserCog },
      ],
    },
    {
      label: "Content",
      items: [
        { href: "/admin/articles", label: "Articles", icon: BookOpen },
        { href: "/admin/categories", label: "Categories", icon: FolderTree },
      ],
    },
    {
      label: "Insights",
      items: [
        { href: "/admin/activities", label: "Activity log", icon: ScrollText },
        { href: "/admin/settings", label: "Settings", icon: Settings },
      ],
    },
  ],
  doctor: [
    {
      label: "Workspace",
      items: [
        { href: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/doctor/patients", label: "My patients", icon: Users },
      ],
    },
    {
      label: "Content",
      items: [{ href: "/doctor/articles", label: "My articles", icon: BookOpen }],
    },
    {
      label: "Account",
      items: [{ href: "/doctor/profile", label: "Profile", icon: UserRound }],
    },
  ],
  patient: [
    {
      label: "Workspace",
      items: [{ href: "/patient/dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      label: "Discover",
      items: [
        { href: "/patient/doctors", label: "Find doctors", icon: Search },
        { href: "/patient/following", label: "Following", icon: HeartPulse },
        { href: "/patient/articles", label: "Articles", icon: BookOpen },
      ],
    },
    {
      label: "Account",
      items: [{ href: "/patient/profile", label: "Profile", icon: UserRound }],
    },
  ],
};

const roleCopy: Record<Role, { label: string; note: string }> = {
  admin: { label: "Administrator", note: "Platform-wide access" },
  doctor: { label: "Doctor", note: "Assigned patient care" },
  patient: { label: "Patient", note: "Your health workspace" },
};

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({ role, onNavigate }: { role: Role; onNavigate?: () => void }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const router = useRouter();

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out successfully");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign out");
    }
  }

  return (
    <div className="flex h-full flex-col">
      
      <div className="flex h-[68px] shrink-0 items-center border-b border-slate-100 px-5">
        <Link href="/">
        <Logo href={roleHome(role)} />
        
        </Link>
      </div>
      

      <div className="px-4 pt-4">
        <div className="rounded-xl bg-gradient-to-r from-teal-50 to-lime-50/70 p-3 ring-1 ring-teal-100/70">
          <div className="flex items-center gap-2.5">
            <Avatar src={user?.avatar} name={user?.fullName} size={34} />
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-slate-800">{user?.fullName || roleCopy[role].label}</p>
              <p className="truncate text-[10px] text-teal-700">{roleCopy[role].label} · {roleCopy[role].note}</p>
            </div>
          </div>
        </div>
      </div>

      <nav className="hide-scrollbar mt-4 flex-1 space-y-5 overflow-y-auto px-3 pb-4">
        {navigation[role].map((group) => (
          <div key={group.label}>
            <p className="mb-1.5 px-3 text-[10px] font-semibold tracking-[0.16em] text-slate-400 uppercase">{group.label}</p>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const active = isActive(pathname, item.href);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    className={cn(
                      "group relative flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition",
                      active
                        ? "bg-primary text-white shadow-[0_8px_18px_-12px_rgba(15,118,110,0.9)]"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    )}
                  >
                    <Icon className={cn("h-[17px] w-[17px]", active ? "text-white" : "text-slate-400 group-hover:text-teal-600")} />
                    <span className="flex-1">{item.label}</span>
                    {active ? <span className="h-1.5 w-1.5 rounded-full bg-lime-300" /> : null}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t border-slate-100 p-3">
        <div className="rounded-xl bg-slate-50 p-3">
          <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-700">
            <Activity className="h-3.5 w-3.5 text-teal-600" /> Care workspace
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            Workspace access is based on your account role.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="mt-2 flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium text-slate-500 transition hover:bg-red-50 hover:text-red-600"
        >
          <LogOut className="h-4 w-4" /> Sign out
        </button>
      </div>
    </div>
  );
}

function QuickSearchModal({
  open,
  onClose,
  role,
  userId,
}: {
  open: boolean;
  onClose: () => void;
  role: Role;
  userId: string;
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const debounced = useDebounce(query.trim(), 200);

  const navItems = navigation[role].flatMap((group) => group.items);
  const matchingNav = navItems.filter(
    (item) => !debounced || item.label.toLowerCase().includes(debounced.toLowerCase())
  );

  const doctorsQuery = useQuery({
    queryKey: ["quick-search", "doctors", debounced],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { search: debounced, limit: 4 } }),
    enabled: open && debounced.length >= 2,
  });

  const articlesQuery = useQuery({
    queryKey: ["quick-search", "articles", debounced],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { search: debounced, limit: 4 } }),
    enabled: open && debounced.length >= 2,
  });

  const patientsQuery = useQuery({
    queryKey: ["quick-search", "patients", role, userId, debounced],
    queryFn: () =>
      role === "admin"
        ? apiFetch<User[]>("/patients", { query: { search: debounced, limit: 4 } })
        : apiFetch<User[]>(`/doctors/${userId}/patients`, { query: { search: debounced, limit: 4 } }),
    enabled: open && debounced.length >= 2 && (role === "admin" || role === "doctor"),
  });

  function navigate(href: string) {
    onClose();
    setQuery("");
    router.push(href);
  }

  const doctors = doctorsQuery.data?.data || [];
  const articles = articlesQuery.data?.data || [];
  const patients = patientsQuery.data?.data || [];

  return (
    <Modal open={open} onClose={onClose} title="Quick search" description="Jump to a workspace page or search records." size="md">
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Type a page, doctor, patient, or article..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-3 pl-10 text-sm text-slate-800 outline-none focus:border-teal-500 focus:bg-white focus:ring-4 focus:ring-teal-500/10"
          />
        </div>

        {matchingNav.length ? (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Workspace pages</p>
            <div className="space-y-1">
              {matchingNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => navigate(item.href)}
                    className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 transition hover:bg-teal-50 hover:text-teal-800"
                  >
                    <Icon className="h-4 w-4 text-teal-600" />
                    <span className="flex-1">{item.label}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {patients.length ? (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Patients</p>
            <div className="space-y-1">
              {patients.map((patient) => (
                <button
                  key={patient._id}
                  type="button"
                  onClick={() => navigate(role === "admin" ? `/admin/patients/${patient._id}` : `/doctor/patients/${patient._id}`)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-teal-50"
                >
                  <Avatar src={patient.avatar} name={patient.fullName} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">{patient.fullName}</span>
                    <span className="block truncate text-[10px] text-slate-400">{patient.email}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {doctors.length ? (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Doctors</p>
            <div className="space-y-1">
              {doctors.map((doctor) => (
                <button
                  key={doctor._id}
                  type="button"
                  onClick={() => navigate(role === "admin" ? `/admin/doctors/${doctor._id}` : `/doctors/${doctor._id}`)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-teal-50"
                >
                  <Avatar src={doctor.avatar} name={doctor.fullName} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-800">{doctor.fullName}</span>
                    <span className="block truncate text-[10px] text-slate-400">{doctor.doctorProfile?.specialization}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {articles.length ? (
          <div>
            <p className="mb-1.5 text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Articles</p>
            <div className="space-y-1">
              {articles.map((article) => (
                <button
                  key={article._id}
                  type="button"
                  onClick={() => navigate(`/articles/${article.slug}`)}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left transition hover:bg-teal-50"
                >
                  <BookOpen className="h-4 w-4 shrink-0 text-teal-600" />
                  <span className="min-w-0 flex-1 truncate text-xs font-medium text-slate-800">{article.title}</span>
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </Modal>
  );
}

export function DashboardShell({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpenPath, setMobileOpenPath] = useState<string | null>(null);
  const [menuOpenPath, setMenuOpenPath] = useState<string | null>(null);
  const [notificationsOpenPath, setNotificationsOpenPath] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  const mobileOpen = mobileOpenPath === pathname;
  const menuOpen = menuOpenPath === pathname;
  const notificationsOpen = notificationsOpenPath === pathname;

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && user && user.role !== role) {
      router.replace(roleHome(user.role));
    }
  }, [loading, user, role, router]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpenPath(null);
      if (bellRef.current && !bellRef.current.contains(event.target as Node)) setNotificationsOpenPath(null);
    }
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const notificationsQuery = useQuery({
    queryKey: ["shell-notifications", role],
    queryFn: () =>
      apiFetch<ActivityItem[]>(role === "admin" ? "/activities" : "/activities/me", {
        query: { limit: 6 },
      }),
    enabled: Boolean(user && user.role === role),
  });

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader />
      </div>
    );
  }

  if (!user || user.role !== role) return null;

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out successfully");
      router.push("/login");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to sign out");
    }
  }

  const profileHref = role === "admin" ? "/admin/settings" : role === "doctor" ? "/doctor/profile" : "/patient/profile";
  const currentGroup = navigation[role]
    .flatMap((group) => group.items)
    .find((item) => isActive(pathname, item.href));
  const recentNotifications = notificationsQuery.data?.data || [];

  return (
    <div className="min-h-screen overflow-x-clip bg-[#f4f9f8]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-slate-200/80 bg-white lg:block">
        <SidebarContent role={role} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            onClick={() => setMobileOpenPath(null)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpenPath(null)}
              className="absolute top-4 right-3 z-10 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent role={role} onNavigate={() => setMobileOpenPath(null)} />
          </aside>
        </div>
      ) : null}

      <div className="min-w-0 lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-2 border-b border-slate-200/80 bg-white/85 px-3 backdrop-blur-xl sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpenPath(pathname)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <span className="font-medium text-slate-500">{titleCase(role)}</span>
              <span>/</span>
              <span className="font-semibold text-slate-800">{currentGroup?.label || "Dashboard"}</span>
            </div>
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="relative ml-2 hidden h-9 w-64 items-center rounded-xl border border-slate-200 bg-slate-50/70 pr-12 pl-9 text-left text-xs text-slate-400 transition hover:border-teal-300 hover:bg-white xl:flex"
              aria-label="Quick search"
            >
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <span className="truncate">Search patients, doctors, articles...</span>
              <span className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">⌘K</span>
            </button>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 hover:text-teal-700 sm:px-3"
            >
              <Home className="h-3.5 w-3.5" />
              <span>Home</span>
            </Link>

            <div className="relative" ref={bellRef}>
              <button
                type="button"
                onClick={() => setNotificationsOpenPath((prev) => (prev === pathname ? null : pathname))}
                className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
                aria-label="Notifications"
                aria-expanded={notificationsOpen}
                title="Recent activity"
              >
                <Bell className="h-4 w-4" />
                {recentNotifications.length ? (
                  <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-lime-500 ring-2 ring-white" />
                ) : null}
              </button>
              {notificationsOpen ? (
                <div className="absolute top-[calc(100%+8px)] -right-12 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-fade-up sm:right-0">
                  <div className="flex items-center justify-between border-b border-slate-100 px-3.5 py-2.5">
                    <span className="text-xs font-semibold text-slate-800">Recent activity</span>
                    {role === "admin" ? (
                      <Link href="/admin/activities" onClick={() => setNotificationsOpenPath(null)} className="text-[11px] font-semibold text-teal-700 hover:text-teal-900">
                        View all
                      </Link>
                    ) : null}
                  </div>
                  <div className="max-h-72 divide-y divide-slate-100 overflow-y-auto">
                    {recentNotifications.length ? (
                      recentNotifications.map((item) => (
                        <div key={item._id} className="px-3.5 py-2.5">
                          <p className="line-clamp-2 text-xs text-slate-700">{item.description}</p>
                          <p className="mt-1 text-[10px] text-slate-400">{timeAgo(item.createdAt)}</p>
                        </div>
                      ))
                    ) : (
                      <p className="px-3.5 py-6 text-center text-xs text-slate-400">No recent activity yet.</p>
                    )}
                  </div>
                </div>
              ) : null}
            </div>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpenPath((prev) => (prev === pathname ? null : pathname))}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pr-2 pl-1 transition hover:bg-slate-50"
                aria-expanded={menuOpen}
              >
                <Avatar src={user.avatar} name={user.fullName} size={30} />
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-slate-700 sm:block">{user.fullName}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>
              {menuOpen ? (
                <div className="absolute top-[calc(100%+8px)] right-0 w-[min(15rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-fade-up">
                  <div className="border-b border-slate-100 p-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                    <p className="mt-1 text-[11px] font-medium text-teal-700">{titleCase(user.role)}</p>
                  </div>
                  <div className="p-1.5">
                    <Link href={profileHref} onClick={() => setMenuOpenPath(null)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <UserRound className="h-3.5 w-3.5" /> My profile
                    </Link>
                    <Link href="/" onClick={() => setMenuOpenPath(null)} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <Home className="h-3.5 w-3.5" /> Back to home
                    </Link>
                  </div>
                  <div className="border-t border-slate-100 p-1.5">
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign out
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </header>

        <main className="mx-auto w-full min-w-0 max-w-[1440px] px-3.5 py-5 sm:px-6 sm:py-6 lg:px-8">{children}</main>
      </div>

      <QuickSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} role={role} userId={user._id} />
    </div>
  );
}
