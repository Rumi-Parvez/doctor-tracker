"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Search, Stethoscope } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import {
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { SPECIALIZATIONS } from "@/lib/constants";
import type { Doctor } from "@/types";

export default function PatientDoctorsPage() {
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  useEffect(() => setPage(1), [debouncedSearch, specialization]);

  const { data, isLoading } = useQuery({
    queryKey: ["doctors", "patient", { page, search: debouncedSearch, specialization }],
    queryFn: () =>
      apiFetch<Doctor[]>("/doctors", {
        query: { page, limit: 9, search: debouncedSearch, specialization },
      }),
  });

  const doctors = data?.data || [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow="Discover"
        title="Find doctors"
        description="Follow specialists whose guidance you want in your personal feed. Following is not the same as being assigned as a patient."
        icon={Search}
        actions={<Badge tone="teal">{meta?.total ?? 0} doctors available</Badge>}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, hospital, or specialization..." className="sm:max-w-sm" />
        <Select value={specialization} onChange={(event) => setSpecialization(event.target.value)} className="sm:w-52">
          <option value="">All specializations</option>
          {SPECIALIZATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
        </Select>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Card key={index} className="p-5">
              <div className="flex gap-3">
                <Skeleton className="h-14 w-14 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-3/4" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="mt-4 h-12 w-full" />
              <Skeleton className="mt-4 h-10 w-full" />
            </Card>
          ))}
        </div>
      ) : doctors.length ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {doctors.map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}
          </div>
          {meta ? (
            <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
            </div>
          ) : null}
        </>
      ) : (
        <Card>
          <EmptyState
            icon={Stethoscope}
            title="No doctors match your search"
            description="Try another name or clear the specialization filter."
          />
        </Card>
      )}
    </div>
  );
}
