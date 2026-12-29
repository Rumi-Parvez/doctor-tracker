"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Search, Users } from "lucide-react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { DoctorCard } from "@/components/public/doctor-card";
import { EmptyState, Pagination, Select, Skeleton } from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import type { Branch, Doctor, Specialization } from "@/types";

export default function DoctorsPage() {
  const [search, setSearch] = useState("");
  const [specializationId, setSpecializationId] = useState("");
  const [branchId, setBranchId] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const specsQuery = useQuery({
    queryKey: ["public", "specializations"],
    queryFn: () => apiFetch<Specialization[]>("/public/specializations"),
    staleTime: 5 * 60_000,
  });
  const branchesQuery = useQuery({
    queryKey: ["public", "branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    staleTime: 5 * 60_000,
  });

  const { data, isLoading } = useQuery({
    queryKey: ["public", "doctors", { page, search: debouncedSearch, specializationId, branchId }],
    queryFn: () =>
      apiFetch<Doctor[]>("/doctors", {
        query: { page, limit: 9, search: debouncedSearch || undefined, specializationId: specializationId || undefined, branchId: branchId || undefined },
      }),
  });

  const doctors = data?.data || [];
  const meta = data?.meta;
  const specs = specsQuery.data?.data || [];
  const branches = branchesQuery.data?.data || [];

  function reset() {
    setSearch("");
    setSpecializationId("");
    setBranchId("");
    setPage(1);
  }

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Find a doctor"
        title="Find a specialist who fits your care"
        description="Browse doctors across cardiology, medicine, pediatrics, gynecology and more. Compare experience, consultation fees and branch availability before you book."
      >
        <div className="mx-auto mt-7 flex max-w-3xl flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-2 shadow-lg shadow-teal-900/5 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by doctor name, qualification or specialty..."
              className="h-11 w-full rounded-xl border-0 bg-transparent pr-3 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              aria-label="Search doctors"
            />
          </div>
          <div className="hidden h-auto w-px bg-slate-100 sm:block" />
          <Select
            value={specializationId}
            onChange={(event) => {
              setSpecializationId(event.target.value);
              setPage(1);
            }}
            className="h-11 border-0 bg-transparent shadow-none focus:ring-0 sm:w-48"
            aria-label="Filter by specialization"
          >
            <option value="">All specializations</option>
            {specs.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </Select>
          <div className="hidden h-auto w-px bg-slate-100 sm:block" />
          <Select
            value={branchId}
            onChange={(event) => {
              setBranchId(event.target.value);
              setPage(1);
            }}
            className="h-11 border-0 bg-transparent shadow-none focus:ring-0 sm:w-44"
            aria-label="Filter by branch"
          >
            <option value="">All branches</option>
            {branches.map((branch) => (
              <option key={branch.id} value={branch.id}>
                {branch.name}
              </option>
            ))}
          </Select>
        </div>
      </PublicPageHeader>

      <main className="page-shell py-10">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-500">
            <span className="font-semibold text-slate-900">{meta?.total ?? 0}</span> doctor{(meta?.total ?? 0) === 1 ? "" : "s"} available
          </p>
          {(search || specializationId || branchId) && (
            <button type="button" onClick={reset} className="text-xs font-semibold text-teal-700 hover:text-teal-900">
              Clear filters
            </button>
          )}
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
                <DoctorCard key={doctor.id} doctor={doctor} />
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
              description="Try a different name or clear the filters to see all available doctors."
              action={
                <button type="button" onClick={reset} className="text-sm font-semibold text-teal-700 hover:text-teal-900">
                  Clear filters
                </button>
              }
            />
          </div>
        )}

        <div className="mt-10 rounded-2xl border border-teal-100 bg-teal-50/50 p-5 text-center">
          <p className="text-sm font-semibold text-teal-900">Looking for health guidance instead?</p>
          <p className="mt-1 text-xs text-teal-800/70">Browse doctor-reviewed articles in our health library.</p>
          <Link href="/articles" className="mt-3 inline-flex text-xs font-semibold text-teal-700 underline-offset-4 hover:underline">
            Visit the health library →
          </Link>
        </div>
      </main>
    </PublicShell>
  );
}
