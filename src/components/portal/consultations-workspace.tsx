"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarCheck2,
  ClipboardList,
  FileText,
  FlaskConical,
  Pencil,
  Search,
  Stethoscope,
  UserRound,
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
  Textarea,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, toDateInput } from "@/lib/utils";
import type { Consultation } from "@/types";

interface ConsultationEditState {
  symptoms: string;
  diagnosis: string;
  notes: string;
  followUpInstructions: string;
  followUpDate: string;
}

function ConsultationDetailModal({
  consultationId,
  canEdit,
  onClose,
}: {
  consultationId: string | null;
  canEdit: boolean;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<ConsultationEditState>({ symptoms: "", diagnosis: "", notes: "", followUpInstructions: "", followUpDate: "" });

  const detailQuery = useQuery({
    queryKey: ["consultation", consultationId],
    queryFn: () => apiFetch<Consultation>(`/consultations/${consultationId}`).then((r) => r.data),
    enabled: Boolean(consultationId),
  });

  const detail = detailQuery.data || null;

  const updateMutation = useMutation({
    mutationFn: () => {
      if (!consultationId) throw new Error("No consultation selected");
      if (form.diagnosis.trim().length < 2) throw new Error("Diagnosis must be at least 2 characters");
      return api(`/consultations/${consultationId}`, {
        method: "PATCH",
        body: {
          symptoms: form.symptoms.trim(),
          diagnosis: form.diagnosis.trim(),
          notes: form.notes.trim(),
          followUpInstructions: form.followUpInstructions.trim(),
          followUpDate: form.followUpDate || null,
        },
      });
    },
    onSuccess: () => {
      toast.success("Consultation updated");
      setEditing(false);
      queryClient.invalidateQueries({ queryKey: ["consultation", consultationId] });
      queryClient.invalidateQueries({ queryKey: ["consultations"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function startEditing(current: Consultation) {
    setForm({
      symptoms: current.symptoms || "",
      diagnosis: current.diagnosis || "",
      notes: current.notes || "",
      followUpInstructions: current.followUpInstructions || "",
      followUpDate: toDateInput(current.followUpDate),
    });
    setEditing(true);
  }

  return (
    <Modal
      open={Boolean(consultationId)}
      onClose={() => {
        setEditing(false);
        onClose();
      }}
      title={editing ? "Edit consultation record" : "Consultation details"}
      description={detail ? `${detail.appointment?.appointmentCode || ""} · ${formatDateTime(detail.createdAt)}` : undefined}
      size="xl"
      footer={
        editing ? (
          <>
            <Button variant="outline" onClick={() => setEditing(false)} disabled={updateMutation.isPending}>
              Cancel
            </Button>
            <Button loading={updateMutation.isPending} onClick={() => updateMutation.mutate()}>
              Save changes
            </Button>
          </>
        ) : (
          <>
            {canEdit && detail ? (
              <Button variant="outline" onClick={() => startEditing(detail)}>
                <Pencil /> Edit record
              </Button>
            ) : null}
            <Button
              variant={canEdit && detail ? "primary" : "outline"}
              onClick={() => {
                setEditing(false);
                onClose();
              }}
            >
              Close
            </Button>
          </>
        )
      }
    >
      <QueryState
        isLoading={detailQuery.isLoading}
        error={detailQuery.error}
        onRetry={() => detailQuery.refetch()}
        skeleton={
          <div className="space-y-3">
            <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
          </div>
        }
      >
        {detail ? (
          editing ? (
            <div className="space-y-4">
              <Field label="Symptoms" htmlFor="consult-symptoms">
                <Textarea id="consult-symptoms" value={form.symptoms} onChange={(event) => setForm({ ...form, symptoms: event.target.value })} placeholder="Presenting complaints and history" />
              </Field>
              <Field label="Diagnosis" htmlFor="consult-diagnosis" required hint="At least 2 characters.">
                <Textarea id="consult-diagnosis" value={form.diagnosis} onChange={(event) => setForm({ ...form, diagnosis: event.target.value })} />
              </Field>
              <Field label="Clinical notes" htmlFor="consult-notes">
                <Textarea id="consult-notes" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} placeholder="Examination findings, treatment plan, prescribed medicines" className="min-h-32" />
              </Field>
              <Field label="Follow-up instructions" htmlFor="consult-followup">
                <Textarea id="consult-followup" value={form.followUpInstructions} onChange={(event) => setForm({ ...form, followUpInstructions: event.target.value })} placeholder="Advice for the patient" />
              </Field>
              <Field label="Follow-up date (optional)" htmlFor="consult-followup-date">
                <Input id="consult-followup-date" type="date" value={form.followUpDate} onChange={(event) => setForm({ ...form, followUpDate: event.target.value })} className="sm:w-60" />
              </Field>
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
                Changes are recorded in the audit trail as a consultation update. Diagnosis cannot be left empty.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <Avatar src={detail.patient?.user?.avatar} name={detail.patient?.user?.fullName} size={42} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Patient</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">{detail.patient?.user?.fullName || "Patient"}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      {detail.patient?.patientCode}
                      {detail.patient?.gender ? ` · ${detail.patient.gender}` : ""}
                      {detail.patient?.bloodGroup ? ` · ${detail.patient.bloodGroup}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <Avatar src={detail.doctor?.user?.avatar} name={detail.doctor?.user?.fullName} size={42} />
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Treating doctor</p>
                    <p className="mt-0.5 truncate text-sm font-semibold text-slate-900">Dr. {detail.doctor?.user?.fullName || "Doctor"}</p>
                    <p className="mt-0.5 text-[11px] text-slate-500">{detail.doctor?.specialization?.name || "Specialist"}</p>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200 px-4 py-3 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CalendarCheck2 className="h-3.5 w-3.5 text-teal-600" />
                  {detail.appointment ? `${formatDateTime(detail.appointment.startsAt)}` : formatDateTime(detail.createdAt)}
                </span>
                {detail.appointment?.appointmentCode ? <span className="font-mono text-[11px] text-slate-500">{detail.appointment.appointmentCode}</span> : null}
                {detail.appointment?.branch?.name ? <span>{detail.appointment.branch.name}</span> : null}
                {detail.appointment?.status ? <StatusBadge status={detail.appointment.status} /> : null}
              </div>

              <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
                <div className="space-y-4">
                  <section className="rounded-2xl border border-slate-200 p-4">
                    <h3 className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Symptoms</h3>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{detail.symptoms || "Not recorded"}</p>
                  </section>
                  <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-4">
                    <h3 className="text-[11px] font-semibold tracking-wide text-teal-700 uppercase">Diagnosis</h3>
                    <p className="mt-1.5 text-sm font-semibold leading-relaxed whitespace-pre-line text-slate-900">{detail.diagnosis || "Not recorded"}</p>
                  </section>
                  <section className="rounded-2xl border border-slate-200 p-4">
                    <h3 className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">Clinical notes &amp; plan</h3>
                    <p className="mt-1.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">{detail.notes || "No additional clinical notes."}</p>
                  </section>
                </div>

                <div className="space-y-4">
                  <section className="rounded-2xl border border-slate-200 p-4">
                    <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                      <Stethoscope className="h-3.5 w-3.5" /> Follow-up
                    </h3>
                    {detail.followUpDate ? (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-teal-50 px-2.5 py-1.5 text-xs font-semibold text-teal-800">
                        <CalendarCheck2 className="h-3.5 w-3.5" /> {formatDate(detail.followUpDate, { weekday: "short" })}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-xs text-slate-500">No follow-up date scheduled.</p>
                    )}
                    <p className="mt-2 text-xs leading-relaxed whitespace-pre-line text-slate-600">{detail.followUpInstructions || "No specific follow-up instructions."}</p>
                  </section>

                  <section className="rounded-2xl border border-slate-200 p-4">
                    <h3 className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
                      <FlaskConical className="h-3.5 w-3.5" /> Diagnostic orders ({detail.orders?.length || 0})
                    </h3>
                    {!detail.orders?.length ? (
                      <p className="mt-1.5 text-xs text-slate-500">No diagnostic tests were ordered in this consultation.</p>
                    ) : (
                      <div className="mt-2.5 space-y-2.5">
                        {detail.orders.map((order) => (
                          <div key={order.id} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] font-semibold text-teal-700">{order.orderCode}</span>
                              <StatusBadge status={order.status} />
                            </div>
                            <ul className="mt-2 space-y-1">
                              {order.items?.map((item) => (
                                <li key={item.id} className="flex items-center justify-between gap-2 text-[11px] text-slate-600">
                                  <span className="truncate">
                                    {item.test?.code} · {item.test?.name}
                                  </span>
                                  <span className="shrink-0 font-medium text-slate-800">{formatMoney(item.price)}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                </div>
              </div>
            </div>
          )
        ) : null}
      </QueryState>
    </Modal>
  );
}

export function ConsultationsWorkspace({
  mode,
  title,
  description,
}: {
  mode: "patient" | "doctor" | "staff";
  title?: string;
  description?: string;
}) {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ["consultations", { page, search: debouncedSearch }],
    queryFn: () =>
      apiFetch<Consultation[]>("/consultations", {
        query: { page, limit: 10, search: debouncedSearch || undefined },
      }),
  });

  const consultations = query.data?.data || [];
  const meta = query.data?.meta;
  const ownDoctorId = user?.doctorId || user?.doctor?.id || "";

  return (
    <div>
      <PageHeader
        eyebrow={mode === "patient" ? "Health record" : "Clinical"}
        title={title || (mode === "patient" ? "My consultations" : mode === "doctor" ? "Consultations" : "Consultation records")}
        description={
          description ||
          (mode === "patient"
            ? "Clinical notes, diagnoses and follow-up instructions from your completed visits."
            : mode === "doctor"
              ? "Every consultation you have recorded, with diagnosis, notes, follow-up plans and ordered diagnostics."
              : "Read-only view of consultations recorded at your branch. Only the treating doctor can edit a consultation.")
        }
      />

      <Card className="mb-5 p-4">
        <div className="relative max-w-md">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search by diagnosis, patient or doctor…"
            className="pl-10"
            aria-label="Search consultations"
          />
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={query.isLoading}
          error={query.error}
          onRetry={() => query.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-24 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {consultations.length === 0 ? (
            <EmptyState
              icon={ClipboardList}
              title={debouncedSearch ? "No consultations match your search" : "No consultations recorded yet"}
              description={
                debouncedSearch
                  ? "Try a different diagnosis keyword, patient name or doctor name."
                  : mode === "doctor"
                    ? "Consultations appear here after you complete a visit from the appointments or queue console."
                    : "Once a doctor completes a visit and records the consultation, it will appear here."
              }
              action={
                debouncedSearch ? (
                  <Button variant="outline" onClick={() => setSearch("")}>
                    Clear search
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {consultations.map((consultation) => (
                <div key={consultation.id} className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                      <ClipboardList className="h-5 w-5" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{consultation.diagnosis}</p>
                        {consultation.orders?.length ? (
                          <Badge tone="blue">
                            <FlaskConical className="h-3 w-3" /> {consultation.orders.length} order{consultation.orders.length === 1 ? "" : "s"}
                          </Badge>
                        ) : null}
                        {consultation.followUpDate ? (
                          <Badge tone="amber">
                            <CalendarCheck2 className="h-3 w-3" /> Follow-up {formatDate(consultation.followUpDate)}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500">
                        {mode !== "patient" ? (
                          <span className="inline-flex items-center gap-1">
                            <UserRound className="h-3 w-3" /> {consultation.patient?.user?.fullName || "Patient"}
                            {consultation.patient?.patientCode ? ` (${consultation.patient.patientCode})` : ""}
                          </span>
                        ) : null}
                        {mode !== "doctor" ? (
                          <span className="inline-flex items-center gap-1">
                            <Stethoscope className="h-3 w-3" /> Dr. {consultation.doctor?.user?.fullName || "Doctor"}
                            {consultation.doctor?.specialization?.name ? ` · ${consultation.doctor.specialization.name}` : ""}
                          </span>
                        ) : null}
                        <span className="inline-flex items-center gap-1">
                          <FileText className="h-3 w-3" /> {formatDateTime(consultation.createdAt)}
                        </span>
                        {consultation.appointment?.branch?.name ? <span>{consultation.appointment.branch.name}</span> : null}
                      </p>
                      {consultation.symptoms ? <p className="mt-1.5 line-clamp-1 text-xs text-slate-500">Symptoms: {consultation.symptoms}</p> : null}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {consultation.appointment?.status ? <StatusBadge status={consultation.appointment.status} /> : null}
                    <Button size="sm" variant="outline" onClick={() => setDetailId(consultation.id)}>
                      View details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </QueryState>
        {meta && consultations.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      <ConsultationDetailModal
        key={detailId || "closed"}
        consultationId={detailId}
        canEdit={user?.role === "DOCTOR" && Boolean(ownDoctorId)}
        onClose={() => setDetailId(null)}
      />
    </div>
  );
}
