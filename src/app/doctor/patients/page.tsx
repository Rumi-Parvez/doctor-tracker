"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Eye, Users } from "lucide-react";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  Input,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui-kit";
import { CareStatusBadge } from "@/components/status-badges";
import { useAuth } from "@/components/auth-provider";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { CARE_STATUSES, COMMON_CONDITIONS, DATE_FILTER_OPTIONS } from "@/lib/constants";
import { ageFromDob, formatDate, titleCase } from "@/lib/utils";
import type { User } from "@/types";

function DoctorPatientsContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const initialCareStatus = searchParams.get("careStatus") || "";
  const [search, setSearch] = useState("");
  const [careStatus, setCareStatus] = useState(initialCareStatus);
  const [condition, setCondition] = useState("");
  const [gender, setGender] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useQuery({
    queryKey: ["doctor", user?._id, "patients", { page, search: debouncedSearch, careStatus, condition, gender, dateRange, dateFrom, dateTo }],
    queryFn: () =>
      apiFetch<User[]>(`/doctors/${user?._id}/patients`, {
        query: {
          page,
          limit: 10,
          search: debouncedSearch,
          careStatus,
          condition: condition || undefined,
          gender: gender || undefined,
          dateRange: dateRange && dateRange !== "custom" ? dateRange : undefined,
          dateFrom: dateRange === "custom" ? dateFrom || undefined : undefined,
          dateTo: dateRange === "custom" ? dateTo || undefined : undefined,
        },
      }),
    enabled: Boolean(user?._id),
  });

  const patients = data?.data || [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow="Care"
        title="My patients"
        description="Only patients assigned to you by the clinic administrator appear here."
        icon={Users}
      />

      <div className="mb-4 flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search name, email, or condition..." className="sm:max-w-xs" />
          <Select value={careStatus} onChange={(event) => { setCareStatus(event.target.value); setPage(1); }} className="sm:w-44">
            <option value="">All care statuses</option>
            {CARE_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
          </Select>
          <Select aria-label="Filter by condition" value={condition} onChange={(event) => { setCondition(event.target.value); setPage(1); }} className="sm:w-48">
            <option value="">All conditions</option>
            {COMMON_CONDITIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select aria-label="Filter by gender" value={gender} onChange={(event) => { setGender(event.target.value); setPage(1); }} className="sm:w-36">
            <option value="">All genders</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
          <Select aria-label="Filter by date" value={dateRange} onChange={(event) => { setDateRange(event.target.value); setPage(1); }} className="sm:w-40">
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500 sm:ml-auto">
            <Badge tone="teal">{meta?.total ?? 0}</Badge> assigned patients
          </div>
        </div>
        {dateRange === "custom" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input type="date" aria-label="From date" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className="sm:w-44" />
            <span className="text-xs text-slate-400">to</span>
            <Input type="date" aria-label="To date" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className="sm:w-44" />
          </div>
        ) : null}
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : patients.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Patient</TH>
                  <TH>Age / Gender</TH>
                  <TH>Condition</TH>
                  <TH>Care status</TH>
                  <TH>Last updated</TH>
                  <TH className="text-right">Open</TH>
                </TR>
              </THead>
              <TBody>
                {patients.map((patient) => {
                  const age = ageFromDob(patient.patientProfile?.dateOfBirth);
                  return (
                    <TR key={patient._id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar src={patient.avatar} name={patient.fullName} size={36} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{patient.fullName}</p>
                            <p className="truncate text-[11px] text-slate-400">{patient.email}</p>
                          </div>
                        </div>
                      </TD>
                      <TD><span className="text-xs text-slate-600">{age !== null ? `${age} yrs` : "—"} · {titleCase(patient.patientProfile?.gender || "—")}</span></TD>
                      <TD>
                        {patient.patientProfile?.condition ? (
                          <Badge tone="slate">{patient.patientProfile.condition}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TD>
                      <TD><CareStatusBadge status={patient.patientProfile?.careStatus} /></TD>
                      <TD><span className="text-xs text-slate-500">{formatDate(patient.updatedAt)}</span></TD>
                      <TD className="text-right">
                        <Link href={`/doctor/patients/${patient._id}`} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                          <Eye className="h-3.5 w-3.5" /> View
                        </Link>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} /> : null}
          </>
        ) : (
          <EmptyState
            icon={Users}
            title="No patients found"
            description={careStatus ? "No patients match this care status." : "You have no assigned patients yet."}
          />
        )}
      </Card>
    </div>
  );
}

export default function DoctorPatientsPage() {
  return (
    <Suspense fallback={<div className="space-y-3"><Skeleton className="h-12 w-64" /><Skeleton className="h-64 w-full rounded-2xl" /></div>}>
      <DoctorPatientsContent />
    </Suspense>
  );
}
