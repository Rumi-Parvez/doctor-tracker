import type { ReactNode } from "react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";

export function PublicShell({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7fbfa]">
      <PublicNavbar />
      <div className="flex-1">{children}</div>
      <PublicFooter />
    </div>
  );
}

export function PublicPageHeader({
  eyebrow,
  title,
  description,
  children,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  children?: ReactNode;
}) {
  return (
    <section className="border-b border-slate-200/70 bg-white">
      <div className="page-shell py-10 sm:py-12 lg:py-14">
        <div className="mx-auto max-w-3xl text-center">
          {eyebrow ? (
            <p className="mb-2 text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">{eyebrow}</p>
          ) : null}
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">{title}</h1>
          {description ? <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-slate-500">{description}</p> : null}
        </div>
        {children}
      </div>
    </section>
  );
}
