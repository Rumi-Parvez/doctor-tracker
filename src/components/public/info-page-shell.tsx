import type { ReactNode } from "react";
import { PublicShell } from "@/components/public/public-shell";

export function InfoPageShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <PublicShell>
      <section className="border-b border-slate-200/70 bg-white">
        <div className="page-shell py-12 lg:py-14">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-[40px]">{title}</h1>
            {subtitle ? <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">{subtitle}</p> : null}
          </div>
        </div>
      </section>
      <main className="page-shell max-w-4xl space-y-5 py-10">{children}</main>
    </PublicShell>
  );
}
