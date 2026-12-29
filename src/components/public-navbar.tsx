"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarPlus, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Avatar, Button, buttonClasses } from "@/components/ui-kit";
import { cn, roleHome } from "@/lib/utils";

const links = [
  { href: "/", label: "Home" },
  { href: "/doctors", label: "Find doctors" },
  { href: "/diagnostics", label: "Diagnostics" },
  { href: "/articles", label: "Health articles" },
  { href: "/branches", label: "Branches" },
  { href: "/assistant", label: "AI Support" },
  { href: "/contact", label: "Contact" },
];

export function PublicNavbar() {
  const { user, loading, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    // Close the mobile menu after client-side navigation.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setOpen(false);
  }, [pathname]);

  async function handleLogout() {
    try {
      await logout();
      toast.success("Signed out successfully");
      router.push("/");
    } catch {
      toast.error("Unable to sign out");
    }
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full border-b transition-all",
        scrolled
          ? "border-slate-200/80 bg-white/90 shadow-[0_8px_30px_-24px_rgba(15,23,42,0.35)] backdrop-blur-xl"
          : "border-transparent bg-white/70 backdrop-blur-md"
      )}
    >
      <div className="page-shell flex h-[68px] items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-0.5 lg:flex">
          {links.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3 py-2 text-sm font-medium transition",
                  active ? "bg-teal-50 text-teal-800" : "text-slate-600 hover:bg-slate-100/80 hover:text-slate-900"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {loading ? (
            <div className="h-9 w-28 animate-pulse rounded-xl bg-slate-100" />
          ) : user ? (
            <>
              <Link href={roleHome(user.role)} className={buttonClasses("outline", "md")}>
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white py-1 pr-1 pl-1.5">
                <Link href={roleHome(user.role)} className="flex items-center gap-2">
                  <Avatar src={user.avatar} name={user.fullName} size={28} />
                  <span className="max-w-[110px] truncate text-xs font-semibold text-slate-700">{user.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              <Link href="/login" className={buttonClasses("ghost", "md")}>
                Sign in
              </Link>
              <Link href="/book" className={buttonClasses("primary", "md")}>
                <CalendarPlus className="h-4 w-4" />
                Book appointment
              </Link>
            </>
          )}
        </div>

        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={() => setOpen((prev) => !prev)}
          aria-label="Toggle menu"
        >
          {open ? <X /> : <Menu />}
        </Button>
      </div>

      {open ? (
        <div className="border-t border-slate-100 bg-white px-4 py-4 shadow-lg lg:hidden">
          <div className="flex flex-col gap-1">
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {link.label}
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-col gap-2 border-t border-slate-100 pt-3">
            {user ? (
              <>
                <Link href={roleHome(user.role)} className={buttonClasses("primary", "md", "w-full")}>
                  Go to dashboard
                </Link>
                <Button variant="outline" onClick={handleLogout} className="w-full">
                  <LogOut /> Sign out
                </Button>
              </>
            ) : (
              <>
                <Link href="/login" className={buttonClasses("outline", "md", "w-full")}>
                  Sign in
                </Link>
                <Link href="/book" className={buttonClasses("primary", "md", "w-full")}>
                  <CalendarPlus className="h-4 w-4" /> Book appointment
                </Link>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
