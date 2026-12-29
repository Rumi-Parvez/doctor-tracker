"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  Clock3,
  FileText,
  Play,
  RefreshCw,
  Stethoscope,
  UserX,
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
  Tabs,
  Textarea,
  buttonClasses,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { useSocketEvents } from "@/hooks/use-socket";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, formatTime, toDateInput, todayStr } from "@/lib/utils";
import type {
  Appointment,
  AppointmentStatus,
  DayAvailability,
  DiagnosticCategory,
  QueueEntry,
} from "@/types";

const STATUS_TABS = [
  { value: "all", label: "All" },
  { value: "upcoming", label: "Upcoming" },
  { value: "in_progress", label: "In progress" },
  { value: "completed", label: "Completed" },
  { value: "closed", label: "Cancelled / no-show" },
];

const STATUS_FILTER: Record<string, string | undefined> = {
  all: undefined,
  upcoming: "PENDING,CONFIRMED",
  in_progress: "CHECKED_IN,WAITING,IN_CONSULTATION",
  completed: "COMPLETED",
  closed: "CANCELLED,NO_SHOW,RESCHEDULED",
};

const STATUS_OPTIONS: AppointmentStatus[] = [
  "PENDING",
  "CONFIRMED",
  "CHECKED_IN",
  "WAITING",
  "IN_CONSULTATION",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
  "RESCHEDULED",
];

function canCheckIn(status: string) {
  return ["CONFIRMED", "PENDING"].includes(status);
}
function canReschedule(status: string) {
  return ["CONFIRMED", "PENDING"].includes(status);
}
function canCancel(status: string) {
  return ["CONFIRMED", "PENDING", "CHECKED_IN"].includes(status);
}
function canStart(status: string) {
  return ["CHECKED_IN", "WAITING"].includes(status);
}
function canConsult(status: string) {
  return ["CHECKED_IN", "WAITING", "IN_CONSULTATION"].includes(status);
}

export function AppointmentsWorkspace({
  mode,
  title,
  description,
  bookHref,
  initialStatus,
}: {
  mode: "patient" | "doctor" | "staff";
  title?: string;
  description?: string;
  bookHref?: string;
  initialStatus?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState(initialStatus || "all");
  const [statusFilter, setStatusFilter] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);

  const [detail, setDetail] = useState<Appointment | null>(null);
  const [rescheduleTarget, setRescheduleTarget] = useState<Appointment | null>(null);
  const [consultationTarget, setConsultationTarget] = useState<Appointment | null>(null);
  const [cancelTarget, setCancelTarget] = useState<Appointment | null>(null);
  const [noShowTarget, setNoShowTarget] = useState<Appointment | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [noShowNote, setNoShowNote] = useState("");

  const isPatient = mode === "patient";
  const isDoctor = mode === "doctor";
  const canManageQueue = can("queue.manage");
  const canManageAppointments = can("appointments.manage");
  const statusParam = tab === "all" ? statusFilter || undefined : STATUS_FILTER[tab];

  const queryKey = ["appointments", mode, { tab, statusFilter, dateFilter, search: debouncedSearch, page }];

  const appointmentsQuery = useQuery({
    queryKey,
    queryFn: () =>
      apiFetch<Appointment[]>("/appointments", {
        query: {
          page,
          limit: 10,
          status: statusParam,
          date: dateFilter || undefined,
          search: !isPatient && debouncedSearch ? debouncedSearch : undefined,
        },
      }),
  });

  useSocketEvents(
    useMemo(
      () => ({
        "appointment:updated": () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
      }),
      [queryClient]
    )
  );

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["appointments"] });
    queryClient.invalidateQueries({ queryKey: ["queue"] });
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    if (isPatient) queryClient.invalidateQueries({ queryKey: ["patient"] });
  };

  const actionMutation = useMutation({
    mutationFn: async ({ id, action, body }: { id: string; action: string; body?: Record<string, unknown> }) => {
      const response = await apiFetch<unknown>(`/appointments/${id}/${action}`, { method: "POST", body: body || {} });
      return response;
    },
    onSuccess: (_data, variables) => {
      const labels: Record<string, string> = {
        "check-in": "Patient checked in and added to the queue",
        start: "Consultation started",
        cancel: "Appointment cancelled",
        "no-show": "Appointment marked as no-show",
      };
      toast.success(labels[variables.action] || "Appointment updated");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = appointmentsQuery.data?.data || [];
  const meta = appointmentsQuery.data?.meta;

  function resetPage<T>(setter: (value: T) => void) {
    return (value: T) => {
      setter(value);
      setPage(1);
    };
  }

  return (
    <div>
      <PageHeader
        eyebrow={isPatient ? "My care" : mode === "doctor" ? "Clinic" : "Front desk"}
        title={title || (isPatient ? "My appointments" : isDoctor ? "My appointments" : "Appointments")}
        description={
          description ||
          (isPatient
            ? "View upcoming visits, reschedule or cancel, and review completed consultations."
            : "Manage bookings, check patients in, start consultations and track visit status.")
        }
        actions={
          bookHref ? (
            <Link href={bookHref} className={buttonClasses("primary")}>
              <CalendarPlus /> Book appointment
            </Link>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            items={STATUS_TABS}
            value={tab}
            onChange={(value) => {
              setTab(value);
              setPage(1);
            }}
          />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            {tab === "all" ? (
              <Select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setPage(1);
                }}
                className="sm:w-44"
                aria-label="Filter by status"
              >
                <option value="">Any status</option>
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {status.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
            ) : null}
            <Input
              type="date"
              value={dateFilter}
              onChange={(event) => {
                setDateFilter(event.target.value);
                setPage(1);
              }}
              className="sm:w-40"
              aria-label="Filter by date"
            />
            {!isPatient ? (
              <SearchInput
                value={search}
                onChange={resetPage(setSearch)}
                placeholder="Search code or patient..."
                className="sm:w-56"
              />
            ) : null}
            {(statusFilter || dateFilter || search) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setStatusFilter("");
                  setDateFilter("");
                  setSearch("");
                  setPage(1);
                }}
              >
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={appointmentsQuery.isLoading}
          error={appointmentsQuery.error}
          onRetry={() => appointmentsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={CalendarDays}
              title="No appointments found"
              description={
                isPatient
                  ? "Book a consultation with one of our specialists to get started."
                  : "No appointments match the selected filters."
              }
              action={
                bookHref ? (
                  <Link href={bookHref} className={buttonClasses("primary", "md")}>
                    <CalendarPlus /> Book appointment
                  </Link>
                ) : undefined
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {rows.map((appointment) => {
                const patientName = appointment.patient?.user?.fullName || "Patient";
                const doctorName = appointment.doctor?.user?.fullName
                  ? `Dr. ${appointment.doctor.user.fullName}`
                  : "Doctor";
                const otherName = isPatient ? doctorName : patientName;
                const otherSub = isPatient
                  ? appointment.doctor?.specialization?.name || ""
                  : appointment.patient?.patientCode || "";
                const avatar = isPatient ? appointment.doctor?.user?.avatar : appointment.patient?.user?.avatar;
                const status = appointment.status;
                return (
                  <div
                    key={appointment.id}
                    className="flex flex-col gap-4 p-4 transition hover:bg-teal-50/20 sm:p-5 xl:flex-row xl:items-center xl:justify-between"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      <Avatar src={avatar} name={otherName} size={44} />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setDetail(appointment)}
                            className="truncate text-sm font-semibold text-slate-900 hover:text-teal-700"
                          >
                            {otherName}
                          </button>
                          <StatusBadge status={status} />
                          {appointment.queueEntry ? (
                            <Badge tone="teal">Queue #{appointment.queueEntry.queueNumber}</Badge>
                          ) : null}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {otherSub ? `${otherSub} · ` : ""}
                          {appointment.branch?.name || "Branch"}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="inline-flex items-center gap-1.5">
                            <CalendarClock className="h-3.5 w-3.5 text-teal-600" />
                            {formatDate(appointment.startsAt)} · {formatTime(appointment.startsAt)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-teal-600" />
                            {appointment.appointmentCode}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Clock3 className="h-3.5 w-3.5 text-teal-600" />
                            {formatMoney(appointment.consultationFee)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 xl:justify-end">
                      <Button variant="outline" size="sm" onClick={() => setDetail(appointment)}>
                        Details
                      </Button>
                      {!isPatient && canManageQueue && canCheckIn(status) ? (
                        <Button
                          size="sm"
                          loading={actionMutation.isPending}
                          onClick={() => actionMutation.mutate({ id: appointment.id, action: "check-in" })}
                        >
                          <CheckCircle2 /> Check in
                        </Button>
                      ) : null}
                      {!isPatient && canManageQueue && canStart(status) ? (
                        <Button
                          size="sm"
                          loading={actionMutation.isPending}
                          onClick={() => actionMutation.mutate({ id: appointment.id, action: "start" })}
                        >
                          <Play /> Start
                        </Button>
                      ) : null}
                      {isDoctor && canConsult(status) ? (
                        <Button size="sm" onClick={() => setConsultationTarget(appointment)}>
                          <Stethoscope /> Consult
                        </Button>
                      ) : null}
                      {canReschedule(status) && (isPatient || canManageAppointments) ? (
                        <Button variant="outline" size="sm" onClick={() => setRescheduleTarget(appointment)}>
                          <RefreshCw /> Reschedule
                        </Button>
                      ) : null}
                      {!isPatient && canManageAppointments && canCheckIn(status) ? (
                        <Button variant="ghost" size="sm" onClick={() => setNoShowTarget(appointment)}>
                          <UserX /> No-show
                        </Button>
                      ) : null}
                      {canCancel(status) && (isPatient || canManageAppointments) ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => {
                            setCancelReason("");
                            setCancelTarget(appointment);
                          }}
                        >
                          <XCircle /> Cancel
                        </Button>
                      ) : null}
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

      {/* Detail modal */}
      <Modal
        open={Boolean(detail)}
        onClose={() => setDetail(null)}
        title="Appointment details"
        description={detail?.appointmentCode}
        size="lg"
        footer={
          <Button variant="outline" onClick={() => setDetail(null)}>
            Close
          </Button>
        }
      >
        {detail ? (
          <div className="space-y-4 text-sm">
            <div className="grid gap-3 sm:grid-cols-2">
              <Info label="Patient" value={detail.patient?.user?.fullName || "—"} />
              <Info label="Doctor" value={detail.doctor?.user?.fullName ? `Dr. ${detail.doctor.user.fullName}` : "—"} />
              <Info label="Branch" value={detail.branch?.name || "—"} />
              <Info label="Booking reference" value={detail.bookingReference} />
              <Info label="Date & time" value={`${formatDate(detail.startsAt)} · ${formatTime(detail.startsAt)} – ${formatTime(detail.endsAt)}`} />
              <Info label="Consultation fee" value={formatMoney(detail.consultationFee)} />
              <Info label="Status" value={<StatusBadge status={detail.status} />} />
              {detail.queueEntry ? <Info label="Queue token" value={`#${detail.queueEntry.queueNumber} · ${detail.queueEntry.status}`} /> : null}
            </div>
            {detail.notes ? <Info label="Booking notes" value={detail.notes} /> : null}
            {detail.cancelReason ? <Info label="Cancellation reason" value={detail.cancelReason} /> : null}
            {detail.consultation ? (
              <div className="rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
                <h3 className="text-sm font-semibold text-teal-900">Consultation summary</h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  {detail.consultation.symptoms ? (
                    <div>
                      <dt className="font-semibold text-slate-500">Symptoms</dt>
                      <dd className="mt-0.5 whitespace-pre-line text-slate-700">{detail.consultation.symptoms}</dd>
                    </div>
                  ) : null}
                  <div>
                    <dt className="font-semibold text-slate-500">Diagnosis</dt>
                    <dd className="mt-0.5 whitespace-pre-line text-slate-700">{detail.consultation.diagnosis}</dd>
                  </div>
                  {detail.consultation.notes ? (
                    <div>
                      <dt className="font-semibold text-slate-500">Notes</dt>
                      <dd className="mt-0.5 whitespace-pre-line text-slate-700">{detail.consultation.notes}</dd>
                    </div>
                  ) : null}
                  {detail.consultation.followUpInstructions ? (
                    <div>
                      <dt className="font-semibold text-slate-500">Follow-up</dt>
                      <dd className="mt-0.5 whitespace-pre-line text-slate-700">
                        {detail.consultation.followUpInstructions}
                        {detail.consultation.followUpDate ? ` (${formatDate(detail.consultation.followUpDate)})` : ""}
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ) : null}
            {detail.invoices?.length ? (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Invoices</h3>
                <div className="mt-2 space-y-2">
                  {detail.invoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between rounded-xl border border-slate-100 px-3.5 py-2.5 text-xs">
                      <div>
                        <p className="font-semibold text-slate-800">{invoice.invoiceNumber}</p>
                        <p className="text-slate-500">Total {formatMoney(invoice.total)} · Balance {formatMoney(invoice.balance)}</p>
                      </div>
                      <StatusBadge status={invoice.status} />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
            {detail.history?.length ? (
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Status history</h3>
                <ol className="mt-2 space-y-2 border-l border-slate-200 pl-4 text-xs">
                  {detail.history.map((item) => (
                    <li key={item.id} className="relative">
                      <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full bg-teal-500" />
                      <p className="font-semibold text-slate-700">{item.toStatus.replace(/_/g, " ")}</p>
                      <p className="text-slate-500">
                        {formatDateTime(item.createdAt)}
                        {item.note ? ` · ${item.note}` : ""}
                      </p>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Cancel modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel appointment"
        description={cancelTarget ? `${cancelTarget.appointmentCode} · ${formatDate(cancelTarget.startsAt)} ${formatTime(cancelTarget.startsAt)}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setCancelTarget(null)}>
              Keep appointment
            </Button>
            <Button
              variant="danger"
              loading={actionMutation.isPending}
              onClick={() => {
                if (!cancelTarget) return;
                actionMutation.mutate(
                  { id: cancelTarget.id, action: "cancel", body: { reason: cancelReason.trim() } },
                  {
                    onSuccess: () => {
                      setCancelTarget(null);
                      setDetail(null);
                    },
                  }
                );
              }}
            >
              Cancel appointment
            </Button>
          </>
        }
      >
        <Field label="Reason for cancelling" htmlFor="cancel-reason" hint="Optional, shared with the clinic team.">
          <Textarea
            id="cancel-reason"
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
            placeholder="e.g. Schedule conflict, feeling better..."
          />
        </Field>
      </Modal>

      {/* No-show modal */}
      <Modal
        open={Boolean(noShowTarget)}
        onClose={() => setNoShowTarget(null)}
        title="Mark as no-show"
        description={noShowTarget ? `${noShowTarget.patient?.user?.fullName || "Patient"} · ${noShowTarget.appointmentCode}` : undefined}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setNoShowTarget(null)}>
              Go back
            </Button>
            <Button
              variant="danger"
              loading={actionMutation.isPending}
              onClick={() => {
                if (!noShowTarget) return;
                actionMutation.mutate(
                  { id: noShowTarget.id, action: "no-show", body: { note: noShowNote.trim() } },
                  { onSuccess: () => setNoShowTarget(null) }
                );
              }}
            >
              Mark no-show
            </Button>
          </>
        }
      >
        <Field label="Front-desk note" htmlFor="noshow-note" hint="Optional">
          <Textarea id="noshow-note" value={noShowNote} onChange={(event) => setNoShowNote(event.target.value)} placeholder="e.g. Patient did not arrive within 20 minutes" />
        </Field>
      </Modal>

      {rescheduleTarget ? (
        <RescheduleModal
          appointment={rescheduleTarget}
          onClose={() => setRescheduleTarget(null)}
          onDone={() => {
            setRescheduleTarget(null);
            setDetail(null);
            invalidate();
          }}
        />
      ) : null}

      {consultationTarget ? (
        <ConsultationModal
          appointment={consultationTarget}
          onClose={() => setConsultationTarget(null)}
          onDone={() => {
            setConsultationTarget(null);
            setDetail(null);
            invalidate();
            queryClient.invalidateQueries({ queryKey: ["consultations"] });
            queryClient.invalidateQueries({ queryKey: ["lab-orders"] });
            queryClient.invalidateQueries({ queryKey: ["invoices"] });
          }}
        />
      ) : null}
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
      <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
      <div className="mt-0.5 text-sm font-medium break-words text-slate-800">{value}</div>
    </div>
  );
}

function RescheduleModal({
  appointment,
  onClose,
  onDone,
}: {
  appointment: Appointment;
  onClose: () => void;
  onDone: () => void;
}) {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("");
  const [reason, setReason] = useState("");
  const today = todayStr();

  const slotsQuery = useQuery({
    queryKey: ["reschedule-slots", appointment.id, date],
    queryFn: () =>
      apiFetch<DayAvailability>(`/doctors/${appointment.doctorId}/slots`, {
        query: { date, branchId: appointment.branchId },
      }),
    enabled: Boolean(date),
  });

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<Appointment>(`/appointments/${appointment.id}/reschedule`, {
        method: "POST",
        body: { date, startTime, branchId: appointment.branchId, reason: reason.trim() },
      }),
    onSuccess: (response) => {
      toast.success(response.message || "Appointment rescheduled");
      onDone();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const availability = slotsQuery.data?.data;
  const slots = availability?.slots || [];

  return (
    <Modal
      open
      onClose={onClose}
      title="Reschedule appointment"
      description={`${appointment.appointmentCode} · currently ${formatDate(appointment.startsAt)} at ${formatTime(appointment.startsAt)}`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button disabled={!date || !startTime} loading={mutation.isPending} onClick={() => mutation.mutate()}>
            Confirm new time
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="New date" htmlFor="reschedule-date" required>
          <Input
            id="reschedule-date"
            type="date"
            min={today}
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setStartTime("");
            }}
          />
        </Field>

        {date ? (
          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">Available time slots</p>
            {slotsQuery.isLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div key={i} className="h-10 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : slotsQuery.error ? (
              <p className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs text-red-700">{errorMessage(slotsQuery.error)}</p>
            ) : availability?.disabled ? (
              <p className="rounded-xl border border-amber-100 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                No availability on this date ({availability.reason || "unavailable"}). Try another date.
              </p>
            ) : slots.length === 0 ? (
              <p className="rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                No slots configured for this day.
              </p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {slots.map((slot) => {
                  const disabled = !slot.available;
                  const selected = startTime === slot.startTime;
                  return (
                    <button
                      key={slot.startTime}
                      type="button"
                      disabled={disabled}
                      onClick={() => setStartTime(slot.startTime)}
                      className={`rounded-xl border px-2 py-2 text-xs font-semibold transition ${
                        selected
                          ? "border-teal-600 bg-teal-600 text-white shadow-sm"
                          : disabled
                            ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through"
                            : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50"
                      }`}
                      title={disabled ? `${slot.status}${slot.reason ? `: ${slot.reason}` : ""}` : "Available"}
                    >
                      {formatTime(slot.startTime)}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <p className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
            Pick a date to see live available slots. Booked, held and past slots cannot be selected.
          </p>
        )}

        <Field label="Reason for rescheduling" htmlFor="reschedule-reason" hint="Optional">
          <Textarea id="reschedule-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Doctor requested follow-up on another day" />
        </Field>
      </div>
    </Modal>
  );
}

function ConsultationModal({
  appointment,
  onClose,
  onDone,
}: {
  appointment: Appointment;
  onClose: () => void;
  onDone: () => void;
}) {
  const [symptoms, setSymptoms] = useState("");
  const [diagnosis, setDiagnosis] = useState("");
  const [notes, setNotes] = useState("");
  const [followUpInstructions, setFollowUpInstructions] = useState("");
  const [followUpDate, setFollowUpDate] = useState("");
  const [orderNotes, setOrderNotes] = useState("");
  const [testIds, setTestIds] = useState<string[]>([]);
  const [error, setError] = useState("");

  const catalogQuery = useQuery({
    queryKey: ["catalog"],
    queryFn: () => apiFetch<DiagnosticCategory[]>("/diagnostics/catalog"),
    staleTime: 5 * 60_000,
  });
  const catalog = catalogQuery.data?.data || [];

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<{ consultation: unknown; invoice: unknown; order: unknown }>(`/appointments/${appointment.id}/consultation`, {
        method: "POST",
        body: {
          symptoms: symptoms.trim(),
          diagnosis: diagnosis.trim(),
          notes: notes.trim(),
          followUpInstructions: followUpInstructions.trim(),
          followUpDate: followUpDate || null,
          diagnosticTestIds: testIds,
          orderNotes: orderNotes.trim(),
        },
      }),
    onSuccess: () => {
      toast.success("Consultation recorded" + (testIds.length ? " and diagnostic order created" : ""));
      onDone();
    },
    onError: (err) => toast.error(errorMessage(err)),
  });

  function toggleTest(id: string) {
    setTestIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  }

  function submit() {
    if (diagnosis.trim().length < 2) {
      setError("Diagnosis is required (at least 2 characters).");
      return;
    }
    setError("");
    mutation.mutate();
  }

  const selectedTests = catalog.flatMap((category) => category.tests || []).filter((test) => testIds.includes(test.id));
  const selectedTotal = selectedTests.reduce((sum, test) => sum + Number(test.price || 0), 0);

  return (
    <Modal
      open
      onClose={onClose}
      title="Record consultation"
      description={`${appointment.patient?.user?.fullName || "Patient"} · ${appointment.appointmentCode}`}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>
            Cancel
          </Button>
          <Button loading={mutation.isPending} onClick={submit}>
            Complete consultation
          </Button>
        </>
      }
    >
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-4">
          <Field label="Symptoms" htmlFor="c-symptoms">
            <Textarea
              id="c-symptoms"
              value={symptoms}
              onChange={(event) => setSymptoms(event.target.value)}
              placeholder="Presenting complaints, duration and severity..."
              className="min-h-20"
            />
          </Field>
          <Field label="Diagnosis" htmlFor="c-diagnosis" required error={error || undefined}>
            <Textarea
              id="c-diagnosis"
              value={diagnosis}
              onChange={(event) => {
                setDiagnosis(event.target.value);
                if (error) setError("");
              }}
              placeholder="Clinical diagnosis / assessment"
              className="min-h-20"
            />
          </Field>
          <Field label="Clinical notes" htmlFor="c-notes">
            <Textarea
              id="c-notes"
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Examination findings, advice..."
              className="min-h-20"
            />
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Follow-up date" htmlFor="c-followup-date">
              <Input id="c-followup-date" type="date" min={toDateInput(new Date())} value={followUpDate} onChange={(event) => setFollowUpDate(event.target.value)} />
            </Field>
            <Field label="Follow-up instructions" htmlFor="c-followup" className="sm:col-span-1">
              <Input id="c-followup" value={followUpInstructions} onChange={(event) => setFollowUpInstructions(event.target.value)} placeholder="e.g. Review with reports in 1 week" />
            </Field>
          </div>
        </div>

        <div className="space-y-3">
          <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-slate-900">Order diagnostic tests</p>
                <p className="mt-0.5 text-xs text-slate-500">Optional. Selected tests are added to an invoice and lab order.</p>
              </div>
              {selectedTests.length ? <Badge tone="teal">{selectedTests.length} selected · {formatMoney(selectedTotal)}</Badge> : null}
            </div>
            <div className="mt-3 max-h-80 space-y-3 overflow-y-auto pr-1">
              {catalogQuery.isLoading ? (
                <div className="space-y-2">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <div key={i} className="h-9 animate-pulse rounded-lg bg-slate-200/70" />
                  ))}
                </div>
              ) : catalog.length === 0 ? (
                <p className="text-xs text-slate-500">No diagnostic tests available.</p>
              ) : (
                catalog.map((category) => (
                  <div key={category.id}>
                    <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{category.name}</p>
                    <div className="mt-1.5 space-y-1">
                      {(category.tests || []).map((test) => {
                        const checked = testIds.includes(test.id);
                        return (
                          <label
                            key={test.id}
                            className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                              checked ? "border-teal-300 bg-teal-50 text-teal-900" : "border-slate-100 bg-white text-slate-700 hover:border-slate-200"
                            }`}
                          >
                            <span className="flex min-w-0 items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleTest(test.id)}
                                className="h-3.5 w-3.5 shrink-0 accent-teal-600"
                              />
                              <span className="truncate">{test.name}</span>
                            </span>
                            <span className="shrink-0 font-semibold text-slate-500">{formatMoney(test.price)}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
          <Field label="Lab order notes" htmlFor="c-order-notes">
            <Input id="c-order-notes" value={orderNotes} onChange={(event) => setOrderNotes(event.target.value)} placeholder="e.g. Fasting sample required" />
          </Field>
        </div>
      </div>
    </Modal>
  );
}
