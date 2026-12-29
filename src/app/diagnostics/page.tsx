"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Clock3, FlaskConical, Search, ShieldCheck, Stethoscope } from "lucide-react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { Badge, EmptyState, buttonClasses } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { formatMoney } from "@/lib/utils";
import type { DiagnosticCategory } from "@/types";

export default function DiagnosticsPage() {
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("");
  const debounced = useDebounce(search);

  const { data, isLoading } = useQuery({
    queryKey: ["public", "catalog"],
    queryFn: () => apiFetch<DiagnosticCategory[]>("/diagnostics/catalog"),
    staleTime: 5 * 60_000,
  });
  const categories = data?.data || [];

  const filtered = useMemo(() => {
    const q = debounced.trim().toLowerCase();
    return categories
      .filter((c) => !activeCategory || c.id === activeCategory)
      .map((c) => ({
        ...c,
        tests: (c.tests || []).filter(
          (t) => !q || t.name.toLowerCase().includes(q) || t.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)
        ),
      }))
      .filter((c) => c.tests.length > 0);
  }, [categories, activeCategory, debounced]);

  const totalTests = categories.reduce((sum, c) => sum + (c.tests?.length || 0), 0);

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Diagnostics & laboratory"
        title="Tests, profiles and health packages"
        description="Browse our diagnostic catalogue with transparent pricing and turnaround times. A doctor's order is required before sample collection."
      >
        <div className="mx-auto mt-7 flex max-w-xl items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-teal-900/5">
          <Search className="ml-2 h-4 w-4 shrink-0 text-slate-400" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tests by name or code (e.g. CBC, glucose)..."
            className="h-10 w-full border-0 bg-transparent pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
            aria-label="Search diagnostic tests"
          />
        </div>
      </PublicPageHeader>

      <main className="page-shell py-10">
        <div className="mb-7 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory("")}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              !activeCategory ? "bg-teal-600 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"
            }`}
          >
            All categories ({totalTests})
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setActiveCategory(c.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                activeCategory === c.id ? "bg-teal-600 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"
              }`}
            >
              {c.name} ({c.tests?.length || 0})
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="card-surface">
            <EmptyState
              icon={FlaskConical}
              title="No tests match your search"
              description="Try a different test name or code, or clear the category filter."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setActiveCategory("");
                  }}
                  className="text-sm font-semibold text-teal-700 hover:text-teal-900"
                >
                  Clear search
                </button>
              }
            />
          </div>
        ) : (
          <div className="space-y-6">
            {filtered.map((category) => (
              <section key={category.id} className="card-surface overflow-hidden">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
                  <div>
                    <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                      <FlaskConical className="h-4 w-4 text-teal-600" /> {category.name}
                    </h2>
                    {category.description ? <p className="mt-1 text-xs text-slate-500">{category.description}</p> : null}
                  </div>
                  <Badge tone="teal">{category.tests.length} tests</Badge>
                </div>
                <div className="divide-y divide-slate-100">
                  {category.tests.map((test) => (
                    <div key={test.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-slate-800">{test.name}</p>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-500">{test.code}</span>
                        </div>
                        {test.description ? <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{test.description}</p> : null}
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                          <Clock3 className="h-3 w-3" /> {test.turnaroundHours}h
                        </span>
                        <span className="w-20 text-right text-sm font-semibold text-slate-900">{formatMoney(test.price)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border border-teal-100 bg-teal-50/50 p-6 md:grid-cols-3">
          <div className="flex items-start gap-3">
            <Stethoscope className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <p className="text-sm font-semibold text-teal-900">Doctor&apos;s order first</p>
              <p className="mt-1 text-xs leading-relaxed text-teal-800/75">
                Book a consultation and your doctor can create a diagnostic order directly from your visit.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <FlaskConical className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <p className="text-sm font-semibold text-teal-900">Sample collection</p>
              <p className="mt-1 text-xs leading-relaxed text-teal-800/75">
                Visit the laboratory collection desk at your branch with your order code.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-teal-700" />
            <div>
              <p className="text-sm font-semibold text-teal-900">Reviewed reports</p>
              <p className="mt-1 text-xs leading-relaxed text-teal-800/75">
                Every report is reviewed and approved before it is published to your patient portal.
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link href="/book" className={buttonClasses("primary", "lg")}>
            <Stethoscope className="h-4 w-4" /> Book a consultation
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
