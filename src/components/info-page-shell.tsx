import type { ReactNode } from "react";
import Link from "next/link";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";

export function InfoPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <PublicNavbar />

      <section className="border-b border-slate-200/70 bg-white">
        <div className="page-shell py-12 lg:py-16">
          <Link href="/" className="text-xs font-semibold text-slate-500 transition hover:text-teal-700">
            ← Back to home
          </Link>
          <h1 className="mt-4 max-w-2xl text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">{subtitle}</p>
        </div>
      </section>

      <main className="page-shell py-10">
        <div className="mx-auto max-w-3xl space-y-6">{children}</div>
      </main>

      <PublicFooter />
    </div>
  );
}
