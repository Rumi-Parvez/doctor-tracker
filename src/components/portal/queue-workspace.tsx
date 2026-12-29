"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BellRing,
  CheckCircle2,
  Clock3,
  ListOrdered,
  Monitor,
  Play,
  RefreshCw,
  SkipForward,
  Stethoscope,
  Users,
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
  Input,
  PageHeader,
  Select,
  Tabs,
  buttonClasses,
} from "@/components/ui-kit";
import { useSocketEvents } from "@/hooks/use-socket";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatTime, timeAgo, todayStr } from "@/lib/utils";
import type { Branch, Doctor, PublicQueueDisplay, QueueEntry } from "@/types";

const QUEUE_TABS = [
  { value: "active", label: "Active" },
  { value: "waiting", label: "Waiting" },
  { value: "in_progress", label: "In consultation" },
  { value: "done", label: "Completed" },
  { value: "all", label: "All" },
];

const QUEUE_FILTER: Record<string, string | undefined> = {
  active: "WAITING,CALLED,IN_CONSULTATION",
  waiting: "WAITING,CALLED",
  in_progress: "IN_CONSULTATION",
  done: "COMPLETED,SKIPPED",
  all: undefined,
};

/* ------------------------------ Queue console ----------------------------- */

export function QueueConsole({
  title = "Queue console",
  description = "Call patients in order, start consultations and complete visits. Updates arrive live.",
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState("active");
  const [doctorId, setDoctorId] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const isDoctor = user?.role === "DOCTOR";
  const canManage = can("queue.manage");
  const status = QUEUE_FILTER[tab];

  const doctorsQuery = useQuery({
    queryKey: ["doctors", "queue-filter"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 100 } }),
    enabled: !isDoctor && Boolean(user),
    staleTime: 60_000,
  });
  const doctors = doctorsQuery.data?.data || [];

  const queueKey = ["queue", "console", date, status, doctorId];
  const queueQuery = useQuery({
    queryKey: queueKey,
    queryFn: () =>
      apiFetch<QueueEntry[]>("/queue", {
        query: { date, status, doctorId: doctorId || undefined, limit: 100 },
      }),
    refetchInterval: 20_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["queue"] }),
        "appointment:updated": () => queryClient.invalidateQueries({ queryKey: ["queue"] }),
      }),
      [queryClient]
    )
  );

  const rows = queueQuery.data?.data || [];
  const counts = (queueQuery.data?.meta?.counts as Record<string, number> | undefined) || {};

  async function runAction(id: string, action: "call" | "start" | "complete" | "skip") {
    setBusyId(id);
    try {
      await api(`/queue/${id}/${action}`, { method: "POST" });
      const labels: Record<string, string> = {
        call: "Patient called",
        start: "Consultation started",
        complete: "Visit completed",
        skip: "Patient skipped",
      };
      toast.success(labels[action]);
      queryClient.invalidateQueries({ queryKey: ["queue"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    } catch (error) {
      toast.error(errorMessage(error));
    } finally {
      setBusyId(null);
    }
  }

  const serving = rows.filter((row) => ["CALLED", "IN_CONSULTATION"].includes(row.status));
  const waiting = rows.filter((row) => row.status === "WAITING");

  return (
    <div>
      <PageHeader
        eyebrow="Patient flow"
        title={title}
        description={description}
        actions={
          <Button variant="outline" onClick={() => queueQuery.refetch()}>
            <RefreshCw /> Refresh
          </Button>
        }
      />

      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <MiniStat label="Waiting" value={waiting.length} tone="amber" icon={Users} />
        <MiniStat label="Being served" value={serving.length} tone="teal" icon={Stethoscope} />
        <MiniStat label="Completed today" value={counts.COMPLETED ?? rows.filter((r) => r.status === "COMPLETED").length} tone="green" icon={CheckCircle2} />
      </div>

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <Tabs items={QUEUE_TABS} value={tab} onChange={setTab} />
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input type="date" value={date} onChange={(event) => setDate(event.target.value)} className="sm:w-44" aria-label="Queue date" />
            {!isDoctor ? (
              <Select value={doctorId} onChange={(event) => setDoctorId(event.target.value)} className="sm:w-52" aria-label="Filter by doctor">
                <option value="">All doctors</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr. {doctor.user?.fullName}
                  </option>
                ))}
              </Select>
            ) : null}
          </div>
        </div>
      </Card>

      <QueryState
        isLoading={queueQuery.isLoading}
        error={queueQuery.error}
        onRetry={() => queueQuery.refetch()}
        skeleton={
          <div className="grid gap-4 lg:grid-cols-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-44 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {rows.length === 0 ? (
          <Card>
            <EmptyState
              icon={ListOrdered}
              title="Queue is clear"
              description={`No queue entries for ${date === todayStr() ? "today" : formatDate(date)} matching this view. Checked-in patients will appear here automatically.`}
            />
          </Card>
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {rows.map((entry) => {
              const patientName = entry.patient?.user?.fullName || "Patient";
              const doctorName = entry.doctor?.user?.fullName ? `Dr. ${entry.doctor.user.fullName}` : "Doctor";
              const canCall = entry.status === "WAITING";
              const canStart = ["WAITING", "CALLED"].includes(entry.status);
              const canComplete = entry.status === "IN_CONSULTATION";
              const canSkip = ["WAITING", "CALLED"].includes(entry.status);
              return (
                <Card key={entry.id} className="p-4 sm:p-5">
                  <div className="flex items-start gap-3.5">
                    <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-teal-50 text-teal-800 ring-1 ring-teal-100">
                      <span className="text-[9px] font-semibold tracking-wide uppercase">Token</span>
                      <span className="text-lg leading-none font-bold">#{entry.queueNumber}</span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-900">{patientName}</p>
                        <StatusBadge status={entry.status} />
                        {entry.priority > 0 ? <Badge tone="amber">Priority</Badge> : null}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-slate-500">
                        {doctorName}
                        {entry.doctor?.specialization?.name ? ` · ${entry.doctor.specialization.name}` : ""}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock3 className="h-3 w-3 text-teal-600" /> Checked in {timeAgo(entry.checkedInAt)}
                        </span>
                        {entry.appointment ? (
                          <span>
                            {formatTime(entry.appointment.startsAt)} · {entry.appointment.appointmentCode}
                          </span>
                        ) : null}
                        {entry.patient?.user?.phone ? <span>{entry.patient.user.phone}</span> : null}
                      </div>
                    </div>
                    <Avatar src={entry.patient?.user?.avatar} name={patientName} size={38} />
                  </div>

                  {canManage ? (
                    <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                      {canCall ? (
                        <Button size="sm" variant="outline" disabled={busyId === entry.id} onClick={() => runAction(entry.id, "call")}>
                          <BellRing /> Call
                        </Button>
                      ) : null}
                      {canStart ? (
                        <Button size="sm" disabled={busyId === entry.id} onClick={() => runAction(entry.id, "start")}>
                          <Play /> Start consultation
                        </Button>
                      ) : null}
                      {canComplete ? (
                        <Button size="sm" variant="success" disabled={busyId === entry.id} onClick={() => runAction(entry.id, "complete")}>
                          <CheckCircle2 /> Complete visit
                        </Button>
                      ) : null}
                      {canSkip ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          disabled={busyId === entry.id}
                          onClick={() => runAction(entry.id, "skip")}
                        >
                          <SkipForward /> Skip
                        </Button>
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>
    </div>
  );
}

function MiniStat({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string;
  value: number;
  tone: "amber" | "teal" | "green";
  icon: React.ComponentType<{ className?: string }>;
}) {
  const tones = {
    amber: "bg-amber-50 text-amber-700 ring-amber-100",
    teal: "bg-teal-50 text-teal-700 ring-teal-100",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-100",
  };
  return (
    <Card className="flex items-center gap-3.5 p-4">
      <span className={`flex h-10 w-10 items-center justify-center rounded-xl ring-1 ${tones[tone]}`}>
        <Icon className="h-4 w-4" />
      </span>
      <div>
        <p className="text-xs text-slate-500">{label}</p>
        <p className="text-xl font-semibold tracking-tight text-slate-900">{value}</p>
      </div>
    </Card>
  );
}

/* ------------------------------ Patient queue ----------------------------- */

export function PatientQueue() {
  const queryClient = useQueryClient();
  const queueQuery = useQuery({
    queryKey: ["queue", "my"],
    queryFn: () => apiFetch<QueueEntry[]>("/queue/my"),
    refetchInterval: 15_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["queue", "my"] }),
      }),
      [queryClient]
    )
  );

  const entries = queueQuery.data?.data || [];
  const active = entries.filter((entry) => ["WAITING", "CALLED", "IN_CONSULTATION"].includes(entry.status));
  const history = entries.filter((entry) => !["WAITING", "CALLED", "IN_CONSULTATION"].includes(entry.status));

  return (
    <div>
      <PageHeader
        eyebrow="On clinic day"
        title="Queue status"
        description="Track your live token position after reception checks you in. This page updates automatically."
        actions={
          <Button variant="outline" onClick={() => queueQuery.refetch()}>
            <RefreshCw /> Refresh
          </Button>
        }
      />

      <QueryState
        isLoading={queueQuery.isLoading}
        error={queueQuery.error}
        onRetry={() => queueQuery.refetch()}
        skeleton={<div className="h-64 animate-pulse rounded-2xl bg-white" />}
      >
        {entries.length === 0 ? (
          <Card>
            <EmptyState
              icon={ListOrdered}
              title="No queue entries yet"
              description="Once you check in at reception on the day of your appointment, your queue token will appear here."
              action={
                <Link href="/patient/appointments" className={buttonClasses("outline")}>
                  View my appointments
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="space-y-5">
            {active.map((entry) => (
              <Card key={entry.id} className="overflow-hidden">
                <div className="green-gradient relative p-6 text-white">
                  <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" />
                  <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-50/80 uppercase">Your token</p>
                      <p className="mt-1 text-5xl font-semibold tracking-tight">#{entry.queueNumber}</p>
                      <p className="mt-2 text-sm text-teal-50/90">
                        {entry.doctor?.user?.fullName ? `Dr. ${entry.doctor.user.fullName}` : "Doctor"}
                        {entry.doctor?.specialization?.name ? ` · ${entry.doctor.specialization.name}` : ""}
                      </p>
                    </div>
                    <div className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                      <p className="text-[11px] tracking-wide text-teal-50/80 uppercase">Current status</p>
                      <p className="mt-1 text-xl font-semibold">{entry.status.replace(/_/g, " ")}</p>
                      <p className="mt-1 text-xs text-teal-50/80">
                        {entry.branch?.name || "Branch"} · checked in {formatTime(entry.checkedInAt)}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="grid gap-3 p-5 text-xs text-slate-600 sm:grid-cols-3">
                  <p>
                    <span className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Date</span>
                    {formatDate(entry.queueDate)}
                  </p>
                  <p>
                    <span className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Appointment</span>
                    {entry.appointment?.appointmentCode || "—"}
                  </p>
                  <p>
                    <span className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Doctor</span>
                    {entry.doctor?.user?.fullName || "—"}
                  </p>
                </div>
              </Card>
            ))}

            {active.length === 0 ? (
              <Card className="p-5 text-center">
                <p className="text-sm font-semibold text-slate-900">You are not in an active queue right now.</p>
                <p className="mt-1 text-xs text-slate-500">Past queue visits are listed below.</p>
              </Card>
            ) : null}

            {history.length ? (
              <Card>
                <div className="border-b border-slate-100 px-5 py-4">
                  <h2 className="text-sm font-semibold text-slate-900">Queue history</h2>
                </div>
                <div className="divide-y divide-slate-100">
                  {history.map((entry) => (
                    <div key={entry.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-600">
                          #{entry.queueNumber}
                        </span>
                        <div>
                          <p className="text-sm font-medium text-slate-800">
                            {entry.doctor?.user?.fullName ? `Dr. ${entry.doctor.user.fullName}` : "Doctor"}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {formatDate(entry.queueDate)} · {entry.branch?.name || "Branch"}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={entry.status} />
                    </div>
                  ))}
                </div>
              </Card>
            ) : null}
          </div>
        )}
      </QueryState>
    </div>
  );
}

/* --------------------------- Waiting room display ------------------------- */

export function QueueDisplay() {
  const { user } = useAuth();
  const [branchId, setBranchId] = useState(user?.branchId || "");

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: user?.role === "SUPER_ADMIN" || !user?.branchId,
    staleTime: 5 * 60_000,
  });
  const branches = branchesQuery.data?.data || [];

  const activeBranchId = branchId || user?.branchId || branches[0]?.id || "";

  const displayQuery = useQuery({
    queryKey: ["queue", "public", activeBranchId],
    queryFn: () => apiFetch<PublicQueueDisplay>("/queue/public", { query: { branchId: activeBranchId } }),
    enabled: Boolean(activeBranchId),
    refetchInterval: 10_000,
  });

  const display = displayQuery.data?.data;
  const serving = display?.serving || [];
  const waiting = display?.waiting || [];

  return (
    <div>
      <PageHeader
        eyebrow="Waiting room"
        title="Live queue display"
        description="A privacy-friendly screen for the branch waiting area. Patient names are masked and the board refreshes every 10 seconds."
        actions={
          user?.role === "SUPER_ADMIN" ? (
            <Select value={activeBranchId} onChange={(event) => setBranchId(event.target.value)} className="w-56" aria-label="Branch">
              <option value="">Select branch</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
          ) : undefined
        }
      />

      <QueryState
        isLoading={displayQuery.isLoading}
        error={displayQuery.error}
        onRetry={() => displayQuery.refetch()}
        skeleton={<div className="h-96 animate-pulse rounded-3xl bg-white" />}
      >
        {display ? (
          <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-teal-900 via-teal-800 to-emerald-900 text-white shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-6 py-5 sm:px-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10">
                  <Monitor className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-lg font-semibold tracking-tight">{display.branch.name} branch</p>
                  <p className="text-xs text-teal-100/70">CareGuid · Outpatient queue</p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold">{formatDate(display.date)}</p>
                <p className="text-[11px] text-teal-100/70">Live · updates automatically</p>
              </div>
            </div>

            <div className="grid gap-6 p-6 sm:p-8 lg:grid-cols-[1.15fr_0.85fr]">
              <section>
                <h2 className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-teal-100/80 uppercase">
                  <Stethoscope className="h-4 w-4" /> Now serving
                </h2>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {serving.length === 0 ? (
                    <div className="col-span-full rounded-2xl border border-dashed border-white/20 bg-white/5 px-5 py-10 text-center text-sm text-teal-50/70">
                      No patient is being called right now.
                    </div>
                  ) : (
                    serving.map((entry) => (
                      <div key={entry.id} className="rounded-2xl bg-white/10 p-4 backdrop-blur-sm">
                        <div className="flex items-center justify-between">
                          <span className="text-3xl font-semibold tracking-tight">#{entry.queueNumber}</span>
                          <span className="rounded-full bg-teal-300/20 px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase">
                            {entry.status === "IN_CONSULTATION" ? "In consultation" : "Please proceed"}
                          </span>
                        </div>
                        <p className="mt-3 text-sm font-medium">{entry.doctorName}</p>
                        <p className="text-xs text-teal-100/70">
                          {entry.specialization || "Consultation"} · {entry.patientName}
                        </p>
                      </div>
                    ))
                  )}
                </div>
              </section>

              <section>
                <h2 className="flex items-center gap-2 text-xs font-semibold tracking-[0.16em] text-teal-100/80 uppercase">
                  <Users className="h-4 w-4" /> Waiting list
                </h2>
                <div className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-white/5">
                  {waiting.length === 0 ? (
                    <p className="px-5 py-10 text-center text-sm text-teal-50/70">No one is waiting.</p>
                  ) : (
                    <ul className="max-h-[420px] divide-y divide-white/10 overflow-y-auto">
                      {waiting.map((entry) => (
                        <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10 text-sm font-bold">
                            #{entry.queueNumber}
                          </span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium">{entry.doctorName}</p>
                            <p className="truncate text-[11px] text-teal-100/70">
                              {entry.specialization || "Consultation"} · {entry.patientName}
                            </p>
                          </div>
                          {entry.priority > 0 ? (
                            <span className="rounded-full bg-amber-300/20 px-2 py-0.5 text-[10px] font-semibold text-amber-100">Priority</span>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>

            <div className="border-t border-white/10 px-6 py-3 text-center text-[11px] text-teal-100/60 sm:px-8">
              Please keep your token ready and listen for your number. Names are partially masked for privacy.
            </div>
          </div>
        ) : activeBranchId ? null : (
          <Card>
            <EmptyState icon={Monitor} title="Select a branch" description="Choose a branch to preview its waiting-room display." />
          </Card>
        )}
      </QueryState>
    </div>
  );
}
