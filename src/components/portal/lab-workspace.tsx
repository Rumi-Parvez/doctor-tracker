"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  FlaskConical,
  Microscope,
  Send,
  ShieldCheck,
  Syringe,
  TriangleAlert,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Tabs,
  Textarea,
  buttonClasses,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { useSocketEvents } from "@/hooks/use-socket";
import { apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, formatTime, timeAgo } from "@/lib/utils";
import type {
  Branch,
  DiagnosticCategory,
  DiagnosticOrder,
  DiagnosticOrderItem,
  Doctor,
  LabResult,
  MedicalReport,
  PatientProfile,
} from "@/types";

const RESULT_FLAGS = ["NORMAL", "HIGH", "LOW", "CRITICAL", "ABNORMAL"] as const;
type ResultFlag = (typeof RESULT_FLAGS)[number];

const ORDER_TABS = [
  { value: "all", label: "All" },
  { value: "incoming", label: "Requested" },
  { value: "to_collect", label: "Authorized" },
  { value: "processing", label: "In lab" },
  { value: "review", label: "Review / approved" },
  { value: "published", label: "Published" },
];

const ORDER_FILTER: Record<string, string | undefined> = {
  all: undefined,
  incoming: "REQUESTED",
  to_collect: "AUTHORIZED",
  processing: "SAMPLE_COLLECTED,PROCESSING,RESULT_ENTERED",
  review: "UNDER_REVIEW,APPROVED",
  published: "PUBLISHED",
};

const REPORT_TABS = [
  { value: "all", label: "All" },
  { value: "UNDER_REVIEW", label: "Under review" },
  { value: "APPROVED", label: "Approved" },
  { value: "PUBLISHED", label: "Published" },
  { value: "REJECTED", label: "Rejected" },
];

/* ------------------------------ Lab orders -------------------------------- */

export function LabOrdersWorkspace({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [collectTarget, setCollectTarget] = useState<DiagnosticOrder | null>(null);
  const [reportTarget, setReportTarget] = useState<DiagnosticOrder | null>(null);

  const canOrder = can("lab.order");
  const canManageLab = can("lab.manage");
  const canPublish = can("lab.publish");
  const isPatient = user?.role === "PATIENT";

  const ordersQuery = useQuery({
    queryKey: ["lab-orders", { tab, search: debouncedSearch, page }],
    queryFn: () =>
      apiFetch<DiagnosticOrder[]>("/diagnostic-orders", {
        query: {
          page,
          limit: 10,
          status: ORDER_FILTER[tab],
          search: !isPatient && debouncedSearch ? debouncedSearch : undefined,
        },
      }),
    refetchInterval: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["lab-order-detail", detailId],
    queryFn: () => apiFetch<DiagnosticOrder>(`/diagnostic-orders/${detailId}`).then((r) => r.data),
    enabled: Boolean(detailId),
  });

  useSocketEvents(
    useMemo(
      () => ({
        "lab:order:updated": () => queryClient.invalidateQueries({ queryKey: ["lab-orders"] }),
        "lab:order:created": () => queryClient.invalidateQueries({ queryKey: ["lab-orders"] }),
        "lab:report:updated": () => queryClient.invalidateQueries({ queryKey: ["lab-orders"] }),
      }),
      [queryClient]
    )
  );

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["lab-orders"] });
    queryClient.invalidateQueries({ queryKey: ["lab-order-detail"] });
    queryClient.invalidateQueries({ queryKey: ["lab-reports"] });
    queryClient.invalidateQueries({ queryKey: ["lab-report-detail"] });
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
    queryClient.invalidateQueries({ queryKey: ["invoices"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  }

  const authorizeMutation = useMutation({
    mutationFn: (id: string) => apiFetch<DiagnosticOrder>(`/diagnostic-orders/${id}/authorize`, { method: "POST" }),
    onSuccess: () => {
      toast.success("Diagnostic order authorized");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = ordersQuery.data?.data || [];
  const meta = ordersQuery.data?.meta;
  const detail = detailQuery.data;

  const canAuthorize = (order: DiagnosticOrder) =>
    order.status === "REQUESTED" && ["SUPER_ADMIN", "BRANCH_MANAGER", "DOCTOR"].includes(user?.role || "");

  const resultsComplete = (order: DiagnosticOrder) => order.items.length > 0 && order.items.every((item) => item.result);
  const canSubmitReport = (order: DiagnosticOrder) =>
    canPublish &&
    resultsComplete(order) &&
    (!order.report || order.report.status === "REJECTED") &&
    !["UNDER_REVIEW", "APPROVED", "PUBLISHED"].includes(order.status);

  // Keep the detail modal's target in sync with fresh data after actions.
  const collectOrder = collectTarget ? ordersQuery.data?.data.find((o) => o.id === collectTarget.id) || collectTarget : null;

  return (
    <div>
      <PageHeader
        eyebrow="Diagnostics"
        title={title || (isPatient ? "My lab orders" : canManageLab ? "Sample & result worklist" : "Lab orders")}
        description={
          description ||
          (canManageLab
            ? "Collect samples, enter results for each ordered test and submit reports for independent review."
            : "Create and authorize diagnostic orders, then follow samples, results and report progress.")
        }
        actions={
          canOrder ? (
            <Button onClick={() => setCreateOpen(true)}>
              <FilePlus2 /> New lab order
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <Tabs
            items={ORDER_TABS}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
          {!isPatient ? (
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search order code or patient..."
              className="xl:w-72"
            />
          ) : null}
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={ordersQuery.isLoading}
          error={ordersQuery.error}
          onRetry={() => ordersQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title={isPatient ? "No diagnostic orders yet" : "No lab orders found"}
              description={
                isPatient
                  ? "When your doctor orders laboratory tests, orders and reports will appear here."
                  : "Orders matching this view will appear here. Create an order to get started."
              }
              action={
                canOrder ? (
                  <Button onClick={() => setCreateOpen(true)}>
                    <FilePlus2 /> New lab order
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Order</TH>
                  {!isPatient ? <TH>Patient</TH> : null}
                  <TH>Tests</TH>
                  {!isPatient ? <TH>Doctor</TH> : null}
                  <TH>Branch</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((order) => {
                  const resulted = order.items.filter((item) => item.result).length;
                  return (
                    <TR key={order.id}>
                      <TD>
                        <button type="button" onClick={() => setDetailId(order.id)} className="text-left">
                          <span className="block font-mono text-xs font-semibold text-teal-700 hover:text-teal-900">{order.orderCode}</span>
                          <span className="block text-[11px] text-slate-400">{formatDate(order.createdAt)}</span>
                        </button>
                      </TD>
                      {!isPatient ? (
                        <TD>
                          <div className="flex items-center gap-2.5">
                            <Avatar src={order.patient?.user?.avatar} name={order.patient?.user?.fullName} size={30} />
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-slate-800">{order.patient?.user?.fullName || "Patient"}</p>
                              <p className="truncate font-mono text-[10px] text-slate-400">{order.patient?.patientCode}</p>
                            </div>
                          </div>
                        </TD>
                      ) : null}
                      <TD>
                        <p className="max-w-[220px] truncate text-xs text-slate-700">
                          {order.items.map((item) => item.test?.name).join(", ") || "—"}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {resulted}/{order.items.length} results · {formatMoney(order.totalAmount)}
                        </p>
                      </TD>
                      {!isPatient ? (
                        <TD className="text-xs">{order.doctor?.user?.fullName ? `Dr. ${order.doctor.user.fullName}` : "—"}</TD>
                      ) : null}
                      <TD className="text-xs">{order.branch?.name || "—"}</TD>
                      <TD>
                        <StatusBadge status={order.status} />
                      </TD>
                      <TD>
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => setDetailId(order.id)}>
                            Open
                          </Button>
                          {canAuthorize(order) ? (
                            <Button size="sm" loading={authorizeMutation.isPending} onClick={() => authorizeMutation.mutate(order.id)}>
                              Authorize
                            </Button>
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </QueryState>
        {meta && rows.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      {/* Order detail modal */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Diagnostic order"
        description={detail?.orderCode}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail && canAuthorize(detail) ? (
              <Button loading={authorizeMutation.isPending} onClick={() => authorizeMutation.mutate(detail.id)}>
                <ShieldCheck /> Authorize order
              </Button>
            ) : null}
            {detail && canManageLab && ["REQUESTED", "AUTHORIZED"].includes(detail.status) ? (
              <Button onClick={() => setCollectTarget(detail)}>
                <Syringe /> Collect sample
              </Button>
            ) : null}
            {detail && canSubmitReport(detail) ? (
              <Button onClick={() => setReportTarget(detail)}>
                <Send /> {detail.report?.status === "REJECTED" ? "Revise & resubmit report" : "Submit report"}
              </Button>
            ) : null}
          </>
        }
      >
        <QueryState
          isLoading={detailQuery.isLoading}
          error={detailQuery.error}
          onRetry={() => detailQuery.refetch()}
          skeleton={<div className="h-80 animate-pulse rounded-xl bg-slate-100" />}
        >
          {detail ? (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <InfoBox label="Patient" value={detail.patient?.user?.fullName || "—"} />
                <InfoBox label="Ordered by" value={detail.doctor?.user?.fullName ? `Dr. ${detail.doctor.user.fullName}` : "Clinic staff"} />
                <InfoBox label="Branch" value={detail.branch?.name || "—"} />
                <InfoBox label="Status" value={<StatusBadge status={detail.status} />} />
                <InfoBox label="Created" value={formatDateTime(detail.createdAt)} />
                <InfoBox label="Total amount" value={formatMoney(detail.totalAmount)} />
                <InfoBox
                  label="Report"
                  value={
                    detail.report ? (
                      <span className="flex items-center gap-2">
                        <StatusBadge status={detail.report.status} /> <span className="font-mono text-[10px]">{detail.report.reportCode}</span>
                      </span>
                    ) : (
                      "Not drafted"
                    )
                  }
                />
                <InfoBox label="Invoice" value={detail.invoice ? `${detail.invoice.invoiceNumber} · ${detail.invoice.status}` : "—"} />
              </div>

              {detail.notes ? (
                <p className="rounded-xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">Order notes:</span> {detail.notes}
                </p>
              ) : null}

              {detail.status === "REQUESTED" ? (
                <p className="rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800">
                  This order is waiting for authorization by a doctor, branch manager or super admin. Sample collection is available once authorized.
                </p>
              ) : null}
              {detail.report?.status === "REJECTED" ? (
                <p className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-800">
                  <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  <span>
                    <strong>Report returned by reviewer:</strong> {detail.report.reviewNote || "No note provided."} Revise the report and resubmit for review.
                  </span>
                </p>
              ) : null}

              <div>
                <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <Microscope className="h-4 w-4 text-teal-600" /> Tests &amp; results
                </h4>
                <div className="space-y-3">
                  {detail.items.map((item) => (
                    <OrderItemCard
                      key={item.id}
                      order={detail}
                      item={item}
                      editable={canManageLab && ["AUTHORIZED", "SAMPLE_COLLECTED", "PROCESSING", "RESULT_ENTERED"].includes(detail.status)}
                      onSaved={invalidate}
                    />
                  ))}
                </div>
              </div>

              {detail.samples?.length ? (
                <div>
                  <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Syringe className="h-4 w-4 text-teal-600" /> Samples
                  </h4>
                  <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-100">
                    {detail.samples.map((sample) => (
                      <div key={sample.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {sample.sampleType} · <span className="font-mono">{sample.sampleCode}</span>
                          </p>
                          <p className="text-slate-500">
                            Collected {formatDateTime(sample.collectedAt)}
                            {sample.collectedBy?.fullName ? ` by ${sample.collectedBy.fullName}` : ""}
                          </p>
                        </div>
                        <StatusBadge status={sample.status} />
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </QueryState>
      </Modal>

      {/* Create order modal */}
      {createOpen ? (
        <CreateLabOrderModal
          onClose={() => setCreateOpen(false)}
          onDone={(order) => {
            setCreateOpen(false);
            invalidate();
            setDetailId(order.id);
          }}
        />
      ) : null}

      {/* Collect sample modal */}
      {collectOrder ? (
        <CollectSampleModal
          order={collectOrder}
          onClose={() => setCollectTarget(null)}
          onDone={() => {
            setCollectTarget(null);
            invalidate();
          }}
        />
      ) : null}

      {/* Submit report modal */}
      {reportTarget ? (
        <SubmitReportModal
          order={reportTarget}
          onClose={() => setReportTarget(null)}
          onDone={() => {
            setReportTarget(null);
            invalidate();
            setTab("review");
          }}
        />
      ) : null}
    </div>
  );
}

function InfoBox({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
      <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
      <div className="mt-0.5 text-sm font-medium break-words text-slate-800">{value}</div>
    </div>
  );
}

function OrderItemCard({
  order,
  item,
  editable,
  onSaved,
}: {
  order: DiagnosticOrder;
  item: DiagnosticOrderItem;
  editable: boolean;
  onSaved: () => void;
}) {
  const queryClient = useQueryClient();
  const result = item.result;
  const [value, setValue] = useState(result?.value || "");
  const [unit, setUnit] = useState(result?.unit || "");
  const [referenceRange, setReferenceRange] = useState(result?.referenceRange || "");
  const [flag, setFlag] = useState<ResultFlag>((result?.flag as ResultFlag) || "NORMAL");

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<DiagnosticOrder>(`/diagnostic-orders/${order.id}/items/${item.id}/result`, {
        method: "POST",
        body: { value: value.trim(), unit: unit.trim(), referenceRange: referenceRange.trim(), flag },
      }),
    onSuccess: () => {
      toast.success(`Result saved for ${item.test?.name}`);
      queryClient.invalidateQueries({ queryKey: ["lab-order-detail", order.id] });
      onSaved();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div className={`rounded-2xl border p-4 ${result ? "border-teal-100 bg-teal-50/30" : "border-slate-200 bg-white"}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-semibold text-slate-900">{item.test?.name}</p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            <span className="font-mono">{item.test?.code}</span> · {item.test?.category?.name || "Diagnostic"} · {formatMoney(item.price)}
          </p>
        </div>
        <StatusBadge status={result ? "RESULT_ENTERED" : item.status} />
      </div>

      {result && !editable ? (
        <div className="mt-3 grid gap-2 rounded-xl bg-white/80 p-3 text-xs sm:grid-cols-4">
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Result</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {result.value} {result.unit}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Reference</p>
            <p className="mt-0.5 text-slate-600">{result.referenceRange || "—"}</p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Flag</p>
            <p className="mt-0.5">
              <StatusBadge status={result.flag} />
            </p>
          </div>
          <div>
            <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Updated</p>
            <p className="mt-0.5 text-slate-600">{formatDateTime(result.updatedAt || result.createdAt)}</p>
          </div>
        </div>
      ) : null}

      {editable ? (
        <div className="mt-3 grid gap-3 rounded-xl bg-white p-3 ring-1 ring-slate-100 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Value" htmlFor={`val-${item.id}`} className="lg:col-span-1">
            <Input id={`val-${item.id}`} value={value} onChange={(event) => setValue(event.target.value)} placeholder="e.g. 13.5" />
          </Field>
          <Field label="Unit" htmlFor={`unit-${item.id}`}>
            <Input id={`unit-${item.id}`} value={unit} onChange={(event) => setUnit(event.target.value)} placeholder="g/dL" />
          </Field>
          <Field label="Reference range" htmlFor={`range-${item.id}`}>
            <Input id={`range-${item.id}`} value={referenceRange} onChange={(event) => setReferenceRange(event.target.value)} placeholder="12.0–16.0" />
          </Field>
          <Field label="Flag" htmlFor={`flag-${item.id}`}>
            <Select id={`flag-${item.id}`} value={flag} onChange={(event) => setFlag(event.target.value as ResultFlag)}>
              {RESULT_FLAGS.map((option) => (
                <option key={option} value={option}>
                  {option.charAt(0) + option.slice(1).toLowerCase()}
                </option>
              ))}
            </Select>
          </Field>
          <div className="flex items-end">
            <Button
              className="w-full"
              size="md"
              loading={mutation.isPending}
              disabled={!value.trim()}
              onClick={() => mutation.mutate()}
            >
              {result ? "Update" : "Save result"}
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function CreateLabOrderModal({
  onClose,
  onDone,
}: {
  onClose: () => void;
  onDone: (order: DiagnosticOrder) => void;
}) {
  const { user } = useAuth();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isDoctor = user?.role === "DOCTOR";
  const [patientSearch, setPatientSearch] = useState("");
  const debouncedSearch = useDebounce(patientSearch, 300);
  const [patientId, setPatientId] = useState("");
  const [branchId, setBranchId] = useState(user?.branchId || "");
  const [notes, setNotes] = useState("");
  const [testIds, setTestIds] = useState<string[]>([]);

  const doctorBranchIds = useMemo(
    () => (user?.doctor?.assignments || []).filter((a) => a.isActive).map((a) => a.branchId),
    [user]
  );

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: isSuperAdmin || isDoctor,
    staleTime: 5 * 60_000,
  });
  const branches = (branchesQuery.data?.data || []).filter((branch) => !isDoctor || doctorBranchIds.includes(branch.id));

  const patientsQuery = useQuery({
    queryKey: ["patients", "lab-order-options", debouncedSearch, branchId],
    queryFn: () =>
      apiFetch<PatientProfile[]>("/patients", {
        query: { search: debouncedSearch || undefined, branchId: isSuperAdmin && branchId ? branchId : undefined, limit: 30 },
      }),
  });
  const patients = patientsQuery.data?.data || [];

  const catalogQuery = useQuery({
    queryKey: ["catalog"],
    queryFn: () => apiFetch<DiagnosticCategory[]>("/diagnostics/catalog"),
    staleTime: 5 * 60_000,
  });
  const categories = catalogQuery.data?.data || [];

  const mutation = useMutation({
    mutationFn: () => {
      if (!patientId) throw new Error("Select a patient");
      if (!branchId) throw new Error("Select a branch");
      if (!testIds.length) throw new Error("Select at least one diagnostic test");
      return apiFetch<DiagnosticOrder>("/diagnostic-orders", {
        method: "POST",
        body: { patientId, branchId, testIds, notes: notes.trim() },
      }).then((r) => r.data);
    },
    onSuccess: (order) => {
      toast.success(`Diagnostic order ${order.orderCode} created`);
      onDone(order);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const selectedTests = categories.flatMap((c) => c.tests || []).filter((test) => testIds.includes(test.id));
  const total = selectedTests.reduce((sum, test) => sum + Number(test.price || 0), 0);

  function toggleTest(id: string) {
    setTestIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  const lockedBranch = !isSuperAdmin && !isDoctor && user?.branch?.name;

  return (
    <Modal
      open
      onClose={onClose}
      title="Create diagnostic order"
      description="Select a patient and tests. An invoice is generated automatically for the order total."
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Create order · {formatMoney(total)}
          </Button>
        </>
      }
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="Patient" htmlFor="lab-patient" required hint="Search by name, patient code or phone.">
            <div className="space-y-2">
              <SearchInput value={patientSearch} onChange={(value) => { setPatientSearch(value); setPatientId(""); }} placeholder="Search patients..." />
              <Select id="lab-patient" value={patientId} onChange={(event) => setPatientId(event.target.value)}>
                <option value="">{patientsQuery.isLoading ? "Loading patients..." : `${patients.length} patient(s) found`}</option>
                {patients.map((patient) => (
                  <option key={patient.id} value={patient.id}>
                    {patient.user?.fullName} · {patient.patientCode}
                    {patient.branch?.name ? ` · ${patient.branch.name}` : ""}
                  </option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Branch" htmlFor="lab-branch" required>
            {isSuperAdmin || isDoctor ? (
              <Select id="lab-branch" value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                <option value="">Select branch</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </Select>
            ) : (
              <Input value={lockedBranch || "Assigned branch"} disabled readOnly />
            )}
          </Field>

          <Field label="Order notes" htmlFor="lab-notes" hint="Optional. Shared with laboratory staff.">
            <Textarea id="lab-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="e.g. Fasting sample required, clinical indication..." />
          </Field>

          <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4 text-xs leading-relaxed text-teal-900">
            {testIds.length ? (
              <>
                <strong>{testIds.length} test(s) selected.</strong> Estimated total <strong>{formatMoney(total)}</strong> will be invoiced to
                the patient&apos;s account at {branches.find((b) => b.id === branchId)?.name || user?.branch?.name || "the branch"}.
              </>
            ) : (
              "Select one or more tests from the catalogue to see the order total."
            )}
          </div>
        </div>

        <div>
          <p className="mb-2 text-xs font-semibold text-slate-700">Diagnostic tests</p>
          <div className="max-h-[420px] space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
            {catalogQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="h-10 animate-pulse rounded-lg bg-slate-200/70" />
                ))}
              </div>
            ) : categories.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">No diagnostic tests available.</p>
            ) : (
              categories.map((category) => (
                <div key={category.id}>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{category.name}</p>
                  <div className="space-y-1">
                    {(category.tests || []).map((test) => {
                      const checked = testIds.includes(test.id);
                      return (
                        <label
                          key={test.id}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-xs transition ${
                            checked ? "border-teal-300 bg-teal-50 text-teal-900" : "border-slate-100 bg-white text-slate-700 hover:border-slate-200"
                          }`}
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            <input type="checkbox" checked={checked} onChange={() => toggleTest(test.id)} className="h-3.5 w-3.5 shrink-0 accent-teal-600" />
                            <span className="min-w-0">
                              <span className="block truncate font-medium">{test.name}</span>
                              <span className="block font-mono text-[10px] text-slate-400">{test.code}</span>
                            </span>
                          </span>
                          <span className="shrink-0 text-xs font-semibold text-slate-600">{formatMoney(test.price)}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

function CollectSampleModal({
  order,
  onClose,
  onDone,
}: {
  order: DiagnosticOrder;
  onClose: () => void;
  onDone: () => void;
}) {
  const [sampleType, setSampleType] = useState("Blood");
  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<DiagnosticOrder>(`/diagnostic-orders/${order.id}/collect-sample`, {
        method: "POST",
        body: { sampleType: sampleType.trim() },
      }),
    onSuccess: () => {
      toast.success("Sample collected and logged");
      onDone();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const SAMPLE_TYPES = ["Blood", "Serum", "Plasma", "Urine", "Stool", "Swab", "Other"];

  return (
    <Modal
      open
      onClose={onClose}
      title="Collect sample"
      description={`${order.orderCode} · ${order.patient?.user?.fullName || "Patient"}`}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} disabled={sampleType.trim().length < 2} onClick={() => mutation.mutate()}>
            <Syringe /> Log sample collection
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
          <p className="font-semibold text-slate-800">Tests in this order</p>
          <p className="mt-1">{order.items.map((item) => item.test?.name).join(", ")}</p>
        </div>
        <Field label="Sample type" htmlFor="sample-type" required hint="Type a sample type or pick a common one.">
          <Input id="sample-type" list="sample-types" value={sampleType} onChange={(event) => setSampleType(event.target.value)} placeholder="e.g. Blood" />
          <datalist id="sample-types">
            {SAMPLE_TYPES.map((type) => (
              <option key={type} value={type} />
            ))}
          </datalist>
        </Field>
        <p className="rounded-xl border border-teal-100 bg-teal-50/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-teal-800">
          Logging collection moves the order to <strong>Sample collected</strong> and lets you enter results for each test.
        </p>
      </div>
    </Modal>
  );
}

function SubmitReportModal({
  order,
  onClose,
  onDone,
}: {
  order: DiagnosticOrder;
  onClose: () => void;
  onDone: () => void;
}) {
  const [summary, setSummary] = useState(order.report?.summary || "");
  const [findings, setFindings] = useState(order.report?.findings || "");
  const [error, setError] = useState("");

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<MedicalReport>(`/diagnostic-orders/${order.id}/report`, {
        method: "POST",
        body: { summary: summary.trim(), findings: findings.trim() },
      }),
    onSuccess: () => {
      toast.success("Report submitted for independent review");
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function submit() {
    if (summary.trim().length < 2) {
      setError("Summary is required.");
      return;
    }
    setError("");
    mutation.mutate();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={order.report?.status === "REJECTED" ? "Revise & resubmit report" : "Submit report for review"}
      description={`${order.orderCode} · ${order.patient?.user?.fullName || "Patient"}`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={submit}>
            <Send /> Submit for review
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {order.report?.status === "REJECTED" && order.report.reviewNote ? (
          <p className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            <strong>Reviewer note:</strong> {order.report.reviewNote}
          </p>
        ) : null}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
          <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">Results snapshot</p>
          <div className="mt-2 space-y-1 text-xs">
            {order.items.map((item) => (
              <div key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-slate-700">
                  {item.test?.name} <span className="font-mono text-[10px] text-slate-400">{item.test?.code}</span>
                </span>
                <span className="font-medium text-slate-900">
                  {item.result?.value} {item.result?.unit}{" "}
                  <span className="text-slate-400">({item.result?.referenceRange || "no range"})</span>{" "}
                  <StatusBadge status={item.result?.flag} />
                </span>
              </div>
            ))}
          </div>
        </div>
        <Field label="Summary" htmlFor="report-summary" required error={error || undefined} hint="A concise clinical summary of the results.">
          <Textarea id="report-summary" value={summary} onChange={(event) => { setSummary(event.target.value); if (error) setError(""); }} placeholder="e.g. All parameters within normal limits." className="min-h-24" />
        </Field>
        <Field label="Findings / interpretation" htmlFor="report-findings" hint="Optional. Detailed observations for the reviewing clinician.">
          <Textarea id="report-findings" value={findings} onChange={(event) => setFindings(event.target.value)} placeholder="Detailed findings, notable abnormalities, recommendations..." className="min-h-32" />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------ Lab reports ------------------------------- */

export function LabReportsWorkspace({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const isPatient = user?.role === "PATIENT";
  const canReview = can("lab.review");

  const [tab, setTab] = useState(isPatient ? "all" : "all");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [reviewAction, setReviewAction] = useState<{ report: MedicalReport; action: "approve" | "reject" | "publish" } | null>(null);
  const [note, setNote] = useState("");

  const reportsQuery = useQuery({
    queryKey: ["lab-reports", { tab, search: debouncedSearch, page }],
    queryFn: () =>
      apiFetch<MedicalReport[]>("/reports", {
        query: {
          page,
          limit: 10,
          status: tab === "all" ? undefined : tab,
          search: !isPatient && debouncedSearch ? debouncedSearch : undefined,
        },
      }),
    refetchInterval: 30_000,
  });

  const detailQuery = useQuery({
    queryKey: ["lab-report-detail", detailId],
    queryFn: () => apiFetch<MedicalReport>(`/reports/${detailId}`).then((r) => r.data),
    enabled: Boolean(detailId),
  });

  useSocketEvents(
    useMemo(
      () => ({
        "lab:report:updated": () => {
          queryClient.invalidateQueries({ queryKey: ["lab-reports"] });
          queryClient.invalidateQueries({ queryKey: ["lab-report-detail"] });
        },
      }),
      [queryClient]
    )
  );

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["lab-reports"] });
    queryClient.invalidateQueries({ queryKey: ["lab-report-detail"] });
    queryClient.invalidateQueries({ queryKey: ["lab-orders"] });
    queryClient.invalidateQueries({ queryKey: ["lab-order-detail"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  const actionMutation = useMutation({
    mutationFn: () => {
      if (!reviewAction) throw new Error("No report selected");
      const { report, action } = reviewAction;
      return apiFetch<MedicalReport>(`/reports/${report.id}/${action}`, {
        method: "POST",
        body: action === "publish" ? {} : { note: note.trim() },
      });
    },
    onSuccess: (_data, _vars) => {
      const messages: Record<string, string> = {
        approve: "Report approved and ready to publish",
        reject: "Report rejected and returned to the laboratory",
        publish: "Report published to the patient and doctor",
      };
      toast.success(reviewAction ? messages[reviewAction.action] : "Report updated");
      setReviewAction(null);
      setNote("");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = reportsQuery.data?.data || [];
  const meta = reportsQuery.data?.meta;
  const detail = detailQuery.data;

  function openAction(report: MedicalReport, action: "approve" | "reject" | "publish") {
    setNote("");
    setReviewAction({ report, action });
  }

  return (
    <div>
      <PageHeader
        eyebrow="Diagnostics"
        title={title || (isPatient ? "Lab reports" : canReview ? "Report review" : "Lab reports")}
        description={
          description ||
          (isPatient
            ? "Reviewed and published diagnostic reports are available here as soon as they are released."
            : canReview
              ? "Independently review submitted reports, return them with notes, approve, and publish to the patient portal."
              : "Track diagnostic reports from submission through independent review to publication.")
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            items={REPORT_TABS.filter((item) => !isPatient || item.value === "all" || item.value === "PUBLISHED")}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
          {!isPatient ? (
            <SearchInput
              value={search}
              onChange={(value) => {
                setSearch(value);
                setPage(1);
              }}
              placeholder="Search report code or patient..."
              className="lg:w-72"
            />
          ) : null}
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={reportsQuery.isLoading}
          error={reportsQuery.error}
          onRetry={() => reportsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={FileText}
              title={isPatient ? "No published reports yet" : "No reports found"}
              description={
                isPatient
                  ? "Once your laboratory report is reviewed and published, it will appear here."
                  : tab === "UNDER_REVIEW"
                    ? "No reports are waiting for review right now."
                    : "Reports matching this filter will appear here."
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {rows.map((report) => {
                const reportActions = (
                  <div className="flex flex-wrap gap-2" onClick={(event) => event.stopPropagation()}>
                    {canReview && report.status === "UNDER_REVIEW" ? (
                      <>
                        <Button size="sm" variant="outline" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => openAction(report, "reject")}>
                          <XCircle /> Reject
                        </Button>
                        <Button size="sm" variant="success" onClick={() => openAction(report, "approve")}>
                          <CheckCircle2 /> Approve
                        </Button>
                      </>
                    ) : null}
                    {canReview && report.status === "APPROVED" ? (
                      <Button size="sm" onClick={() => openAction(report, "publish")}>
                        <ShieldCheck /> Publish
                      </Button>
                    ) : null}
                  </div>
                );
                return (
                  <div
                    key={report.id}
                    className="flex cursor-pointer flex-col gap-4 p-4 transition hover:bg-teal-50/20 sm:p-5 xl:flex-row xl:items-center xl:justify-between"
                    onClick={() => setDetailId(report.id)}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <Avatar src={report.patient?.user?.avatar} name={report.patient?.user?.fullName} size={42} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-semibold text-teal-700">{report.reportCode}</span>
                          <StatusBadge status={report.status} />
                          {isPatient && report.publishedAt ? (
                            <span className="text-[11px] text-slate-400">Published {formatDate(report.publishedAt)}</span>
                          ) : null}
                        </div>
                        <p className="mt-1 text-sm font-semibold text-slate-900">
                          {report.patient?.user?.fullName || "Patient"}
                          <span className="ml-2 text-xs font-normal text-slate-500">
                            {report.doctor?.user?.fullName ? `· Dr. ${report.doctor.user.fullName}` : ""}
                            {report.branch?.name ? ` · ${report.branch.name}` : ""}
                          </span>
                        </p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-500">{report.summary}</p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          {report.order?.orderCode ? `Order ${report.order.orderCode} · ` : ""}
                          Created {timeAgo(report.createdAt)}
                          {report.reviewedBy?.fullName ? ` · Reviewed by ${report.reviewedBy.fullName}` : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {reportActions}
                      <Button variant="outline" size="sm" onClick={() => setDetailId(report.id)}>
                        View report
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </QueryState>
        {meta && rows.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      {/* Report detail */}
      <Modal
        open={Boolean(detailId)}
        onClose={() => setDetailId(null)}
        title="Diagnostic report"
        description={detail?.reportCode}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setDetailId(null)}>
              Close
            </Button>
            {detail && canReview && detail.status === "UNDER_REVIEW" ? (
              <>
                <Button variant="outline" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => openAction(detail, "reject")}>
                  <XCircle /> Reject
                </Button>
                <Button variant="success" onClick={() => openAction(detail, "approve")}>
                  <CheckCircle2 /> Approve report
                </Button>
              </>
            ) : null}
            {detail && canReview && detail.status === "APPROVED" ? (
              <Button onClick={() => openAction(detail, "publish")}>
                <ShieldCheck /> Publish report
              </Button>
            ) : null}
          </>
        }
      >
        <QueryState
          isLoading={detailQuery.isLoading}
          error={detailQuery.error}
          onRetry={() => detailQuery.refetch()}
          skeleton={<div className="h-96 animate-pulse rounded-xl bg-slate-100" />}
        >
          {detail ? <ReportDetailBody report={detail} /> : null}
        </QueryState>
      </Modal>

      {/* Review action modal */}
      <Modal
        open={Boolean(reviewAction)}
        onClose={() => {
          setReviewAction(null);
          setNote("");
        }}
        title={
          reviewAction?.action === "approve"
            ? "Approve report"
            : reviewAction?.action === "reject"
              ? "Reject report"
              : "Publish report"
        }
        description={reviewAction ? `${reviewAction.report.reportCode} · ${reviewAction.report.patient?.user?.fullName || "Patient"}` : undefined}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => { setReviewAction(null); setNote(""); }} disabled={actionMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={reviewAction?.action === "reject" ? "danger" : reviewAction?.action === "approve" ? "success" : "primary"}
              loading={actionMutation.isPending}
              disabled={reviewAction?.action === "reject" && note.trim().length < 2}
              onClick={() => actionMutation.mutate()}
            >
              {reviewAction?.action === "approve" ? "Approve report" : reviewAction?.action === "reject" ? "Reject report" : "Publish to portal"}
            </Button>
          </>
        }
      >
        {reviewAction?.action === "publish" ? (
          <div className="space-y-3 text-sm leading-relaxed text-slate-600">
            <p>
              Publishing releases this approved report to the patient portal and notifies the patient and the ordering doctor.
              This action is final — published reports cannot be edited.
            </p>
            <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3.5 text-xs text-teal-900">
              <p className="font-semibold">Summary preview</p>
              <p className="mt-1">{reviewAction.report.summary}</p>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm leading-relaxed text-slate-600">
              {reviewAction?.action === "approve"
                ? "Approving confirms the results and findings are accurate. The report can then be published to the patient portal."
                : "Rejecting returns the report to the laboratory for correction. A clear reason is required and will be shown to the laboratory team."}
            </p>
            <Field
              label={reviewAction?.action === "reject" ? "Rejection reason" : "Reviewer note"}
              htmlFor="review-note"
              required={reviewAction?.action === "reject"}
              hint={reviewAction?.action === "reject" ? "Minimum 2 characters." : "Optional. Stored with the review record."}
            >
              <Textarea
                id="review-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={
                  reviewAction?.action === "reject"
                    ? "e.g. Reference range for TSH does not match the result value. Please recheck."
                    : "e.g. Results and interpretation verified."
                }
              />
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}

function ReportDetailBody({ report }: { report: MedicalReport }) {
  const items = report.order?.items || [];
  return (
    <div className="space-y-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <InfoBox label="Patient" value={report.patient?.user?.fullName || "—"} />
        <InfoBox label="Ordering doctor" value={report.doctor?.user?.fullName ? `Dr. ${report.doctor.user.fullName}` : "—"} />
        <InfoBox label="Branch" value={report.branch?.name || "—"} />
        <InfoBox label="Status" value={<StatusBadge status={report.status} />} />
        <InfoBox label="Report code" value={<span className="font-mono text-xs">{report.reportCode}</span>} />
        <InfoBox label="Order code" value={<span className="font-mono text-xs">{report.order?.orderCode || "—"}</span>} />
        <InfoBox label="Created" value={formatDateTime(report.createdAt)} />
        <InfoBox
          label={report.status === "PUBLISHED" ? "Published" : "Reviewed"}
          value={
            report.status === "PUBLISHED"
              ? formatDateTime(report.publishedAt)
              : report.reviewedBy?.fullName
                ? `${report.reviewedBy.fullName} · ${formatDateTime(report.reviewedAt)}`
                : "Not reviewed yet"
          }
        />
      </div>

      {report.status === "REJECTED" && report.reviewNote ? (
        <p className="flex items-start gap-2 rounded-xl border border-red-100 bg-red-50 px-3.5 py-3 text-xs leading-relaxed text-red-800">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>
            <strong>Returned for correction:</strong> {report.reviewNote}
          </span>
        </p>
      ) : null}

      <div className="rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
        <h4 className="text-sm font-semibold text-teal-900">Summary</h4>
        <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{report.summary}</p>
        {report.findings ? (
          <>
            <h4 className="mt-4 text-sm font-semibold text-teal-900">Findings &amp; interpretation</h4>
            <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{report.findings}</p>
          </>
        ) : null}
        {report.reviewNote && report.status !== "REJECTED" ? (
          <p className="mt-4 rounded-xl bg-white/70 px-3.5 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Reviewer note:</span> {report.reviewNote}
          </p>
        ) : null}
      </div>

      <div>
        <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
          <ClipboardCheck className="h-4 w-4 text-teal-600" /> Test results
        </h4>
        {items.length ? (
          <div className="overflow-hidden rounded-2xl border border-slate-100">
            <Table className="min-w-[620px]">
              <THead>
                <TR>
                  <TH>Test</TH>
                  <TH>Result</TH>
                  <TH>Unit</TH>
                  <TH>Reference range</TH>
                  <TH>Flag</TH>
                </TR>
              </THead>
              <TBody>
                {items.map((item) => (
                  <TR key={item.id}>
                    <TD>
                      <p className="text-xs font-semibold text-slate-800">{item.test?.name}</p>
                      <p className="font-mono text-[10px] text-slate-400">{item.test?.code}</p>
                    </TD>
                    <TD className="font-semibold text-slate-900">{item.result?.value || "—"}</TD>
                    <TD>{item.result?.unit || "—"}</TD>
                    <TD>{item.result?.referenceRange || "—"}</TD>
                    <TD>{item.result ? <StatusBadge status={item.result.flag} /> : <StatusBadge status={item.status} />}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </div>
        ) : (
          <p className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 text-xs text-slate-500">No test results attached.</p>
        )}
      </div>

      {report.order?.samples?.length ? (
        <div>
          <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Syringe className="h-4 w-4 text-teal-600" /> Samples
          </h4>
          <div className="flex flex-wrap gap-2">
            {report.order.samples.map((sample) => (
              <Badge key={sample.id} tone="slate">
                {sample.sampleType} · <span className="font-mono">{sample.sampleCode}</span>
              </Badge>
            ))}
          </div>
        </div>
      ) : null}

      {report.revisions?.length ? (
        <div>
          <h4 className="mb-2 text-sm font-semibold text-slate-900">Revision history</h4>
          <div className="space-y-2">
            {report.revisions
              .slice()
              .sort((a, b) => b.revisionNo - a.revisionNo)
              .map((revision) => (
                <div key={revision.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-800">
                      Revision {revision.revisionNo} · {revision.note}
                    </p>
                    <p className="text-slate-500">
                      {formatDateTime(revision.createdAt)}
                      {revision.changedBy?.fullName ? ` by ${revision.changedBy.fullName}` : ""}
                    </p>
                  </div>
                </div>
              ))}
          </div>
        </div>
      ) : null}

      {!report.patient && !report.order ? (
        <div className="text-center">
          <Link href="/patient/reports" className={buttonClasses("outline", "sm")}>
            Go to lab reports
          </Link>
        </div>
      ) : null}
    </div>
  );
}
