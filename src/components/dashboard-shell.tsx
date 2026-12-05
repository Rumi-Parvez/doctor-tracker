"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  Bell,
  BookOpen,
  ChevronDown,
  FolderTree,
  HeartPulse,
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
import { Avatar, Badge, FullPageLoader } from "@/components/ui-kit";
import { cn, roleHome, titleCase } from "@/lib/utils";
import type { Role } from "@/types";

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
    await logout();
    toast.success("Signed out successfully");
    router.push("/login");
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex h-[68px] shrink-0 items-center border-b border-slate-100 px-5">
        <Logo href={roleHome(role)} />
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
            <Activity className="h-3.5 w-3.5 text-teal-600" /> Demo workspace
          </div>
          <p className="mt-1 text-[10px] leading-relaxed text-slate-500">
            All names and medical records are fictional. Backend permissions are enforced independently.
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

export function DashboardShell({ role, children }: { role: Role; children: ReactNode }) {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    } else if (!loading && user && user.role !== role) {
      router.replace(roleHome(user.role));
    }
  }, [loading, user, role, router]);

  useEffect(() => {
    setMobileOpen(false);
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setMenuOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <FullPageLoader />
      </div>
    );
  }

  if (!user || user.role !== role) return null;

  async function handleLogout() {
    await logout();
    toast.success("Signed out successfully");
    router.push("/login");
  }

  const profileHref = role === "admin" ? "/admin/settings" : role === "doctor" ? "/doctor/profile" : "/patient/profile";
  const currentGroup = navigation[role]
    .flatMap((group) => group.items)
    .find((item) => isActive(pathname, item.href));

  return (
    <div className="min-h-screen bg-[#f4f9f8]">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[264px] border-r border-slate-200/80 bg-white lg:block">
        <SidebarContent role={role} />
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-[70] lg:hidden">
          <button
            type="button"
            aria-label="Close menu"
            className="absolute inset-0 bg-slate-900/45 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="absolute top-4 right-3 z-10 rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
            <SidebarContent role={role} onNavigate={() => setMobileOpen(false)} />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-[264px]">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
              <span className="font-medium text-slate-500">{titleCase(role)}</span>
              <span>/</span>
              <span className="font-semibold text-slate-800">{currentGroup?.label || "Dashboard"}</span>
            </div>
            <div className="relative ml-2 hidden w-64 xl:block">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                readOnly
                placeholder="Search patients, doctors, articles..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50/70 pr-12 pl-9 text-xs text-slate-500 focus:outline-none"
                aria-label="Search preview"
              />
              <span className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] font-semibold text-slate-400">⌘K</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <Badge tone="green" dot className="hidden sm:inline-flex">{titleCase(user.status)} account</Badge>
            <button
              type="button"
              className="relative rounded-xl border border-slate-200 bg-white p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
              aria-label="Notifications"
              title="Notifications (demo)"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute top-1.5 right-1.5 h-1.5 w-1.5 rounded-full bg-lime-500 ring-2 ring-white" />
            </button>

            <div className="relative" ref={menuRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((value) => !value)}
                className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white py-1 pr-2 pl-1 transition hover:bg-slate-50"
                aria-expanded={menuOpen}
              >
                <Avatar src={user.avatar} name={user.fullName} size={30} />
                <span className="hidden max-w-[120px] truncate text-xs font-semibold text-slate-700 sm:block">{user.fullName}</span>
                <ChevronDown className="hidden h-3.5 w-3.5 text-slate-400 sm:block" />
              </button>
              {menuOpen ? (
                <div className="absolute top-[calc(100%+8px)] right-0 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl animate-fade-up">
                  <div className="border-b border-slate-100 p-3">
                    <p className="truncate text-sm font-semibold text-slate-900">{user.fullName}</p>
                    <p className="truncate text-xs text-slate-500">{user.email}</p>
                    <div className="mt-2 flex gap-1.5">
                      <Badge tone="teal">{titleCase(user.role)}</Badge>
                      <Badge tone="green" dot>{titleCase(user.status)}</Badge>
                    </div>
                  </div>
                  <div className="p-1.5">
                    <Link href={profileHref} className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <UserRound className="h-3.5 w-3.5" /> My profile
                    </Link>
                    <Link href="/" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50">
                      <LayoutDashboard className="h-3.5 w-3.5" /> Public website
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

        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
