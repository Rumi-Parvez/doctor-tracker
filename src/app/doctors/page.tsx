"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, SlidersHorizontal, Stethoscope, Users } from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { DoctorCard } from "@/components/doctor-card";
import { Badge, EmptyState, Pagination, Select, Skeleton } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { SPECIALIZATIONS } from "@/lib/constants";
import type { Doctor } from "@/types";

export default function DoctorsPage() {
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [sortBy, setSortBy] = useState("createdAt");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useQuery({
    queryKey: ["doctors", "public", { page, search: debouncedSearch, specialization, sortBy }],
    queryFn: () =>
      apiFetch<Doctor[]>("/doctors", {
        query: { page, limit: 9, search: debouncedSearch, specialization, sortBy, sortOrder: sortBy === "fullName" ? "asc" : "desc" },
      }),
  });

  const doctors = data?.data || [];
  const meta = data?.meta;

  function updateFilter(setter: (value: string) => void, value: string) {
    setter(value);
    setPage(1);
  }

  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <PublicNavbar />

      <section className="relative overflow-hidden border-b border-slate-200/70 bg-white">
        <div className="absolute inset-0 soft-mint opacity-80" />
        <div className="dot-grid absolute inset-0 opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="page-shell relative py-12 lg:py-16">
          <div className="mx-auto max-w-3xl text-center">
            <Badge tone="teal">Doctor discovery</Badge>
            <h1 className="mt-4 text-4xl font-semibold tracking-tight text-slate-900 sm:text-[44px]">
              Find a specialist who <span className="text-gradient">fits your care.</span>
            </h1>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-slate-500">
              Browse verified profiles across cardiology, pediatrics, neurology, and more. Follow the doctors whose guidance you want to keep close.
            </p>
          </div>

          <div className="mx-auto mt-7 flex max-w-2xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-teal-900/5 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(event) => updateFilter(setSearch, event.target.value)}
                placeholder="Search by doctor name, hospital, or specialization..."
                className="h-11 w-full rounded-xl border-0 bg-transparent pr-3 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
                aria-label="Search doctors"
              />
            </div>
            <div className="h-px bg-slate-100 sm:h-auto sm:w-px" />
            <Select
              value={specialization}
              onChange={(event) => updateFilter(setSpecialization, event.target.value)}
              className="h-11 border-0 bg-transparent shadow-none focus:ring-0 sm:w-48"
              aria-label="Filter by specialization"
            >
              <option value="">All specializations</option>
              {SPECIALIZATIONS.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </Select>
          </div>
        </div>
      </section>

      <main className="page-shell py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200">
              <Stethoscope className="h-4 w-4 text-teal-600" />
            </span>
            <span>
              <span className="font-semibold text-slate-900">{meta?.total ?? 0}</span> doctor{(meta?.total ?? 0) === 1 ? "" : "s"} available
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden items-center gap-1.5 text-xs text-slate-400 sm:flex"><SlidersHorizontal className="h-3.5 w-3.5" /> Sort</span>
            <Select value={sortBy} onChange={(event) => updateFilter(setSortBy, event.target.value)} className="h-9 w-40 text-xs">
              <option value="createdAt">Newest first</option>
              <option value="fullName">Name A–Z</option>
            </Select>
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card-surface p-5">
                <div className="flex gap-3">
                  <Skeleton className="h-14 w-14 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4" />
                    <Skeleton className="h-3 w-1/2" />
                    <Skeleton className="h-3 w-2/3" />
                  </div>
                </div>
                <Skeleton className="mt-4 h-12 w-full" />
                <Skeleton className="mt-4 h-10 w-full" />
              </div>
            ))}
          </div>
        ) : doctors.length ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {doctors.map((doctor) => (
                <DoctorCard key={doctor._id} doctor={doctor} />
              ))}
            </div>
            {meta ? (
              <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
                <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
              </div>
            ) : null}
          </>
        ) : (
          <div className="card-surface">
            <EmptyState
              icon={Users}
              title="No doctors match your search"
              description="Try a different name or clear the specialization filter to see all available doctors."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setSpecialization("");
                    setPage(1);
                  }}
                  className="text-sm font-semibold text-teal-700 hover:text-teal-900"
                >
                  Clear filters
                </button>
              }
            />
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-teal-100 bg-teal-50/50 p-5 text-center">
          <p className="text-sm font-semibold text-teal-900">Looking for care guidance instead?</p>
          <p className="mt-1 text-xs text-teal-800/70">Browse reviewed health articles written by our doctors.</p>
          <Link href="/articles" className="mt-3 inline-flex text-xs font-semibold text-teal-700 underline-offset-4 hover:underline">
            Visit the health library →
          </Link>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
