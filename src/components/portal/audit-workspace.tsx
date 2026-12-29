"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ScrollText, Search, ShieldCheck, X } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { formatDate, formatDateTime, roleLabel, timeAgo } from "@/lib/utils";
import type { AuditLogEntry, Branch } from "@/types";

const RESOURCE_TYPES = [
  "Appointment",
  "Consultation",
  "QueueEntry",
  "DiagnosticOrder",
  "MedicalReport",
  "Invoice",
  "Payment",
  "Refund",
  "Patient",
  "Doctor",
  "Branch",
  "User",
  "DoctorSchedule",
  "ScheduleException",
  "DoctorLeave",
  "Article",
  "DiagnosticTest",
  "DiagnosticCategory",
];

const COMMON_ACTIONS = [
  "APPOINTMENT_",
  "CONSULTATION_",
  "INVOICE_",
  "PAYMENT_",
  "REFUND_",
  "LAB_",
  "REPORT_",
  "PATIENT_",
  "DOCTOR_",
  "STAFF_",
  "BRANCH_",
  "SCHEDULE_",
  "LEAVE_",
  "ARTICLE_",
  "LOGIN",
];

function actionTone(action: string) {
  if (/(CREATED|APPROVED|COMPLETED|PUBLISHED|PAID|ACTIVATED|REGISTERED)/.test(action)) return "green";
  if (/(DELETED|DEACTIVATED|CANCELLED|REJECTED|SUSPENDED|FAILED|REMOVED)/.test(action)) return "red";
  if (/(UPDATED|CHANGED|RESCHEDULED|CHECKED_IN|ASSIGNED|COLLECTED|ENTERED|SUBMITTED)/.test(action)) return "blue";
  return "slate";
}

export function AuditWorkspace() {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState("");
  const [resourceType, setResourceType] = useState("");
  const [branchId, setBranchId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selected, setSelected] = useState<AuditLogEntry | null>(null);

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches").then((r) => r.data),
    enabled: isSuperAdmin,
    staleTime: 5 * 60_000,
  });

  const logsQuery = useQuery({
    queryKey: ["audit-logs", { page, search: debouncedSearch, action, resourceType, branchId, startDate, endDate }],
    queryFn: () =>
      apiFetch<AuditLogEntry[]>("/audit-logs", {
        query: {
          page,
          limit: 15,
          search: debouncedSearch || undefined,
          action: action || undefined,
          resourceType: resourceType || undefined,
          branchId: isSuperAdmin && branchId ? branchId : undefined,
          startDate: startDate || undefined,
          endDate: endDate || undefined,
        },
      }),
  });

  const logs = logsQuery.data?.data || [];
  const meta = logsQuery.data?.meta;
  const hasFilters = Boolean(search || action || resourceType || branchId || startDate || endDate);

  function clearFilters() {
    setSearch("");
    setAction("");
    setResourceType("");
    setBranchId("");
    setStartDate("");
    setEndDate("");
    setPage(1);
  }

  const metadata = selected?.metadata && typeof selected.metadata === "object" ? selected.metadata : null;

  return (
    <div>
      <PageHeader
        eyebrow="Governance"
        title="Audit logs"
        description={
          isSuperAdmin
            ? "Immutable trail of sensitive actions across the organization — appointments, clinical records, lab reports, billing, staff and settings. Filter by actor action, resource, branch or date."
            : "Immutable trail of sensitive actions in your branch — bookings, consultations, lab reports, billing, schedule and team changes."
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative xl:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search description, action or resource id…"
              className="pl-10"
              aria-label="Search audit logs"
            />
          </div>
          <Select
            value={action}
            onChange={(event) => {
              setAction(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by action"
          >
            <option value="">All actions</option>
            {COMMON_ACTIONS.map((prefix) => (
              <option key={prefix} value={prefix}>
                {prefix.replace(/_$/, "")} actions
              </option>
            ))}
          </Select>
          <Select
            value={resourceType}
            onChange={(event) => {
              setResourceType(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by resource type"
          >
            <option value="">All resources</option>
            {RESOURCE_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </Select>
          {isSuperAdmin ? (
            <Select
              value={branchId}
              onChange={(event) => {
                setBranchId(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by branch"
            >
              <option value="">All branches</option>
              {(branchesQuery.data || []).map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} ({branch.code})
                </option>
              ))}
            </Select>
          ) : null}
          <Field label="From" htmlFor="audit-from">
            <Input
              id="audit-from"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => {
                setStartDate(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <Field label="To" htmlFor="audit-to">
            <Input
              id="audit-to"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => {
                setEndDate(event.target.value);
                setPage(1);
              }}
            />
          </Field>
          <div className="flex items-end">
            <Button variant="outline" onClick={clearFilters} disabled={!hasFilters} className="w-full sm:w-auto">
              <X /> Clear filters
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={logsQuery.isLoading}
          error={logsQuery.error}
          onRetry={() => logsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {logs.length === 0 ? (
            <EmptyState
              icon={hasFilters ? Search : ScrollText}
              title={hasFilters ? "No audit entries match your filters" : "No audit entries yet"}
              description={
                hasFilters
                  ? "Try widening the date range, clearing the search or choosing a different action or resource type."
                  : "As soon as staff book appointments, record consultations, publish reports or change billing, entries will appear here."
              }
              action={
                hasFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    <X /> Clear filters
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="hidden lg:block">
                <Table>
                  <THead>
                    <TR>
                      <TH>When</TH>
                      <TH>Actor</TH>
                      <TH>Action</TH>
                      <TH>Description</TH>
                      <TH>Branch</TH>
                      <TH className="text-right">Details</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {logs.map((log) => (
                      <TR key={log.id} onClick={() => setSelected(log)} className="cursor-pointer">
                        <TD>
                          <p className="text-xs font-medium whitespace-nowrap text-slate-800">{formatDateTime(log.createdAt)}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">{timeAgo(log.createdAt)}</p>
                        </TD>
                        <TD>
                          <p className="text-xs font-semibold text-slate-900">{log.actor?.fullName || "System"}</p>
                          <p className="mt-0.5 text-[11px] text-slate-500">{log.actor ? roleLabel(log.actor.role) : "Automated"}</p>
                        </TD>
                        <TD>
                          <Badge tone={actionTone(log.action)}>{log.action}</Badge>
                        </TD>
                        <TD>
                          <p className="max-w-md text-xs leading-relaxed text-slate-700">{log.description}</p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {log.resourceType}
                            {log.resourceId ? ` · ${log.resourceId.slice(0, 8)}…` : ""}
                          </p>
                        </TD>
                        <TD>
                          <span className="text-xs text-slate-600">{log.branch?.name || "—"}</span>
                        </TD>
                        <TD>
                          <div className="flex justify-end">
                            <span className="text-xs font-semibold text-teal-700">View</span>
                          </div>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>

              <div className="divide-y divide-slate-100 lg:hidden">
                {logs.map((log) => (
                  <button key={log.id} type="button" onClick={() => setSelected(log)} className="block w-full px-4 py-3.5 text-left transition hover:bg-slate-50">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={actionTone(log.action)}>{log.action}</Badge>
                      <span className="text-[11px] text-slate-400">{timeAgo(log.createdAt)}</span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">{log.description}</p>
                    <p className="mt-1.5 text-[11px] text-slate-500">
                      {log.actor?.fullName || "System"}
                      {log.actor ? ` · ${roleLabel(log.actor.role)}` : ""} · {log.resourceType}
                      {log.branch?.name ? ` · ${log.branch.name}` : ""}
                    </p>
                  </button>
                ))}
              </div>
            </>
          )}
        </QueryState>
        {meta && logs.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title="Audit entry"
        description={selected ? `${selected.action} · ${formatDateTime(selected.createdAt)}` : undefined}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setSelected(null)}>
            Close
          </Button>
        }
      >
        {selected ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={actionTone(selected.action)}>{selected.action}</Badge>
              <Badge tone="slate">{selected.resourceType}</Badge>
              {selected.branch ? <Badge tone="teal">{selected.branch.name}</Badge> : null}
            </div>
            <p className="text-sm leading-relaxed text-slate-700">{selected.description}</p>
            <dl className="grid gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-500">Actor</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">
                  {selected.actor?.fullName || "System"}
                  {selected.actor ? ` (${roleLabel(selected.actor.role)})` : ""}
                </dd>
                {selected.actor?.email ? <dd className="mt-0.5 text-slate-500">{selected.actor.email}</dd> : null}
              </div>
              <div>
                <dt className="font-medium text-slate-500">When</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{formatDate(selected.createdAt, { weekday: "long" })}</dd>
                <dd className="mt-0.5 text-slate-500">{formatDateTime(selected.createdAt)}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Resource</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{selected.resourceType}</dd>
                <dd className="mt-0.5 font-mono text-[11px] break-all text-slate-500">{selected.resourceId || "—"}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Branch</dt>
                <dd className="mt-0.5 font-semibold text-slate-900">{selected.branch?.name || "Organization-wide"}</dd>
                {selected.branch?.code ? <dd className="mt-0.5 font-mono text-[11px] text-slate-500">{selected.branch.code}</dd> : null}
              </div>
            </dl>
            {metadata && Object.keys(metadata).length > 0 ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold tracking-wide text-slate-500 uppercase">Metadata</p>
                <pre className="max-h-64 overflow-auto rounded-xl bg-slate-900 p-4 font-mono text-[11px] leading-relaxed text-teal-100">
                  {JSON.stringify(metadata, null, 2)}
                </pre>
              </div>
            ) : null}
            <p className="flex items-start gap-2 rounded-xl bg-teal-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-teal-800">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Audit entries are written by the API on every sensitive operation and are never edited or deleted from the application.
            </p>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
