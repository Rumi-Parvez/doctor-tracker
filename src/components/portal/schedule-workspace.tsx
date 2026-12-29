"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  CalendarClock,
  CalendarOff,
  CalendarX2,
  Clock,
  Coffee,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { DAYS, formatDate, formatTime, toDateInput, todayStr } from "@/lib/utils";
import { LeavesWorkspace } from "@/components/portal/leave-workspace";
import type { Branch, Doctor, DoctorSchedule, ScheduleException } from "@/types";

interface BranchOption {
  id: string;
  name: string;
  code: string;
  openTime?: string;
  closeTime?: string;
}

interface WindowFormState {
  id?: string;
  branchId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  slotDuration: number;
  breakStart: string;
  breakEnd: string;
  isActive: boolean;
}

export function DoctorSchedulePanel({
  doctorId,
  doctorName,
  branches,
  lockedBranchId,
}: {
  doctorId: string;
  doctorName: string;
  branches: BranchOption[];
  lockedBranchId?: string | null;
}) {
  const queryClient = useQueryClient();
  const [branchId, setBranchId] = useState(lockedBranchId || branches[0]?.id || "");
  const activeBranchId = lockedBranchId || branchId || branches[0]?.id || "";
  const activeBranch = branches.find((b) => b.id === activeBranchId);

  const [windowModal, setWindowModal] = useState<WindowFormState | null>(null);
  const [deleteWindow, setDeleteWindow] = useState<DoctorSchedule | null>(null);
  const [exceptionModal, setExceptionModal] = useState<{
    date: string;
    isClosed: boolean;
    startTime: string;
    endTime: string;
    note: string;
  } | null>(null);
  const [deleteException, setDeleteException] = useState<ScheduleException | null>(null);

  const schedulesQuery = useQuery({
    queryKey: ["schedules", doctorId, activeBranchId],
    queryFn: () => apiFetch<DoctorSchedule[]>(`/doctors/${doctorId}/schedules`, { query: { branchId: activeBranchId } }).then((r) => r.data),
    enabled: Boolean(doctorId && activeBranchId),
  });

  const exceptionsQuery = useQuery({
    queryKey: ["schedule-exceptions", doctorId, activeBranchId],
    queryFn: () => apiFetch<ScheduleException[]>(`/doctors/${doctorId}/exceptions`, { query: { branchId: activeBranchId } }).then((r) => r.data),
    enabled: Boolean(doctorId && activeBranchId),
  });

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["schedules"] });
    queryClient.invalidateQueries({ queryKey: ["schedule-exceptions"] });
    queryClient.invalidateQueries({ queryKey: ["availability"] });
  }

  const saveWindowMutation = useMutation({
    mutationFn: (form: WindowFormState) => {
      if (form.endTime <= form.startTime) throw new Error("End time must be after the start time");
      if (Boolean(form.breakStart) !== Boolean(form.breakEnd)) throw new Error("Provide both break start and break end, or leave both blank");
      if (form.breakStart && form.breakEnd) {
        if (form.breakEnd <= form.breakStart) throw new Error("Break end must be after break start");
        if (form.breakStart < form.startTime || form.breakEnd > form.endTime) throw new Error("Break must fall within the schedule window");
      }
      const body = {
        dayOfWeek: Number(form.dayOfWeek),
        startTime: form.startTime,
        endTime: form.endTime,
        slotDuration: Number(form.slotDuration),
        breakStart: form.breakStart || null,
        breakEnd: form.breakEnd || null,
        isActive: form.isActive,
      };
      if (form.id) {
        return api(`/doctors/${doctorId}/schedules/${form.id}`, { method: "PATCH", body });
      }
      return api(`/doctors/${doctorId}/schedules`, { method: "POST", body: { ...body, branchId: activeBranchId } });
    },
    onSuccess: () => {
      toast.success(windowModal?.id ? "Schedule window updated" : "Schedule window added");
      setWindowModal(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteWindowMutation = useMutation({
    mutationFn: (scheduleId: string) => api(`/doctors/${doctorId}/schedules/${scheduleId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Schedule window deleted");
      setDeleteWindow(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const saveExceptionMutation = useMutation({
    mutationFn: (form: NonNullable<typeof exceptionModal>) => {
      if (!form.date) throw new Error("Choose a date for the exception");
      if (!form.isClosed) {
        if (!form.startTime || !form.endTime) throw new Error("Start and end times are required for custom hours");
        if (form.endTime <= form.startTime) throw new Error("End time must be after the start time");
      }
      return api(`/doctors/${doctorId}/exceptions`, {
        method: "POST",
        body: {
          branchId: activeBranchId,
          date: form.date,
          isClosed: form.isClosed,
          ...(form.isClosed ? {} : { startTime: form.startTime, endTime: form.endTime }),
          note: form.note.trim(),
        },
      });
    },
    onSuccess: () => {
      toast.success("Schedule exception added");
      setExceptionModal(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const deleteExceptionMutation = useMutation({
    mutationFn: (exceptionId: string) => api(`/doctors/${doctorId}/exceptions/${exceptionId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Schedule exception removed");
      setDeleteException(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const schedules = useMemo(
    () => [...(schedulesQuery.data || [])].sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime)),
    [schedulesQuery.data]
  );
  const exceptions = exceptionsQuery.data || [];
  const byDay = DAYS.map((day, index) => ({ day, index, windows: schedules.filter((s) => s.dayOfWeek === index) }));
  const activeWindowCount = schedules.filter((s) => s.isActive).length;

  return (
    <div className="space-y-5">
      <Card className="p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex-1">
            {lockedBranchId ? (
              <div>
                <p className="text-xs font-semibold text-slate-700">Branch</p>
                <p className="mt-1 text-sm text-slate-900">{activeBranch?.name || "Your branch"}</p>
                {activeBranch?.openTime && activeBranch?.closeTime ? (
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Opening hours {formatTime(activeBranch.openTime)} – {formatTime(activeBranch.closeTime)}
                  </p>
                ) : null}
              </div>
            ) : (
              <Field label="Branch" htmlFor="schedule-branch" hint="Weekly windows and exceptions are configured per branch. Times must fall inside branch opening hours.">
                <Select id="schedule-branch" value={activeBranchId} onChange={(event) => setBranchId(event.target.value)} className="sm:w-80">
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </Select>
              </Field>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() =>
                setExceptionModal({
                  date: todayStr(),
                  isClosed: true,
                  startTime: activeBranch?.openTime || "09:00",
                  endTime: activeBranch?.closeTime || "13:00",
                  note: "",
                })
              }
              disabled={!activeBranchId}
            >
              <CalendarX2 /> Add exception
            </Button>
            <Button
              onClick={() =>
                setWindowModal({
                  branchId: activeBranchId,
                  dayOfWeek: 1,
                  startTime: "09:00",
                  endTime: "13:00",
                  slotDuration: 30,
                  breakStart: "",
                  breakEnd: "",
                  isActive: true,
                })
              }
              disabled={!activeBranchId}
            >
              <Plus /> Add schedule window
            </Button>
          </div>
        </div>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Weekly schedule</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {doctorName} · {activeWindowCount} active window{activeWindowCount === 1 ? "" : "s"} at {activeBranch?.name || "this branch"}
            </p>
          </div>
          <Badge tone="teal" dot>
            {formatTime(activeBranch?.openTime || "08:00")} – {formatTime(activeBranch?.closeTime || "22:00")} branch hours
          </Badge>
        </div>
        <QueryState
          isLoading={schedulesQuery.isLoading}
          error={schedulesQuery.error}
          onRetry={() => schedulesQuery.refetch()}
          skeleton={
            <div className="space-y-2 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {schedules.length === 0 ? (
            <EmptyState
              icon={CalendarClock}
              title="No schedule windows yet"
              description="Add recurring weekly windows so patients can see and book available slots at this branch. Slots are generated automatically from each window and its slot duration."
              action={
                <Button
                  onClick={() =>
                    setWindowModal({
                      branchId: activeBranchId,
                      dayOfWeek: 1,
                      startTime: "09:00",
                      endTime: "13:00",
                      slotDuration: 30,
                      breakStart: "",
                      breakEnd: "",
                      isActive: true,
                    })
                  }
                >
                  <Plus /> Add schedule window
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {byDay.map(({ day, index, windows }) => (
                <div key={day} className="flex flex-col gap-3 px-5 py-4 sm:flex-row">
                  <div className="w-32 shrink-0">
                    <p className="text-sm font-semibold text-slate-900">{day}</p>
                    {windows.length === 0 ? <p className="mt-0.5 text-[11px] text-slate-400">Not available</p> : null}
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    {windows.length === 0 ? (
                      <span className="inline-flex h-9 items-center text-xs text-slate-400">No consulting hours</span>
                    ) : (
                      windows.map((schedule) => (
                        <div
                          key={schedule.id}
                          className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                            <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                              <Clock className="h-3.5 w-3.5 text-teal-600" />
                              {formatTime(schedule.startTime)} – {formatTime(schedule.endTime)}
                            </span>
                            <Badge tone="slate">{schedule.slotDuration} min slots</Badge>
                            {schedule.breakStart && schedule.breakEnd ? (
                              <Badge tone="amber">
                                <Coffee className="h-3 w-3" /> Break {formatTime(schedule.breakStart)} – {formatTime(schedule.breakEnd)}
                              </Badge>
                            ) : null}
                            <Badge tone={schedule.isActive ? "green" : "slate"}>{schedule.isActive ? "Active" : "Paused"}</Badge>
                          </div>
                          <div className="flex shrink-0 gap-1.5">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setWindowModal({
                                  id: schedule.id,
                                  branchId: activeBranchId,
                                  dayOfWeek: index,
                                  startTime: schedule.startTime,
                                  endTime: schedule.endTime,
                                  slotDuration: schedule.slotDuration,
                                  breakStart: schedule.breakStart || "",
                                  breakEnd: schedule.breakEnd || "",
                                  isActive: schedule.isActive,
                                })
                              }
                            >
                              <Pencil /> Edit
                            </Button>
                            <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50 hover:text-red-700" onClick={() => setDeleteWindow(schedule)}>
                              <Trash2 /> Delete
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </Card>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Date-specific exceptions</h2>
            <p className="mt-0.5 text-xs text-slate-500">Close a specific date or override it with custom hours. Exceptions override the weekly schedule for that day.</p>
          </div>
          <Badge tone={exceptions.length ? "amber" : "slate"}>{exceptions.length} upcoming / recorded</Badge>
        </div>
        <QueryState
          isLoading={exceptionsQuery.isLoading}
          error={exceptionsQuery.error}
          onRetry={() => exceptionsQuery.refetch()}
          skeleton={<div className="m-5 h-24 animate-pulse rounded-xl bg-slate-100" />}
        >
          {exceptions.length === 0 ? (
            <EmptyState
              icon={CalendarOff}
              title="No exceptions for this branch"
              description="Add a closed day for holidays or maintenance, or set custom opening hours for a specific date."
              action={
                <Button
                  variant="outline"
                  onClick={() =>
                    setExceptionModal({
                      date: todayStr(),
                      isClosed: true,
                      startTime: activeBranch?.openTime || "09:00",
                      endTime: activeBranch?.closeTime || "13:00",
                      note: "",
                    })
                  }
                >
                  <CalendarX2 /> Add exception
                </Button>
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {exceptions.map((exception) => (
                <div key={exception.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900">{formatDate(exception.date, { weekday: "short" })}</p>
                      {exception.isClosed ? (
                        <Badge tone="red">Closed all day</Badge>
                      ) : (
                        <Badge tone="amber">
                          Custom hours {formatTime(exception.startTime)} – {formatTime(exception.endTime)}
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-500">{exception.note || "No note added"}</p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="self-start text-red-600 hover:bg-red-50 hover:text-red-700 sm:self-auto"
                    onClick={() => setDeleteException(exception)}
                  >
                    <Trash2 /> Remove
                  </Button>
                </div>
              ))}
            </div>
          )}
        </QueryState>
      </Card>

      {/* Window modal */}
      <Modal
        open={Boolean(windowModal)}
        onClose={() => setWindowModal(null)}
        title={windowModal?.id ? "Edit schedule window" : "Add schedule window"}
        description={`${doctorName} · ${activeBranch?.name || "Branch"}`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setWindowModal(null)} disabled={saveWindowMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveWindowMutation.isPending} onClick={() => windowModal && saveWindowMutation.mutate(windowModal)}>
              {windowModal?.id ? "Save changes" : "Add window"}
            </Button>
          </>
        }
      >
        {windowModal ? (
          <div className="space-y-4">
            <Field label="Day of week" htmlFor="window-day" required>
              <Select
                id="window-day"
                value={String(windowModal.dayOfWeek)}
                onChange={(event) => setWindowModal({ ...windowModal, dayOfWeek: Number(event.target.value) })}
              >
                {DAYS.map((day, index) => (
                  <option key={day} value={index}>
                    {day}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Start time" htmlFor="window-start" required>
                <Input id="window-start" type="time" value={windowModal.startTime} onChange={(event) => setWindowModal({ ...windowModal, startTime: event.target.value })} />
              </Field>
              <Field label="End time" htmlFor="window-end" required>
                <Input id="window-end" type="time" value={windowModal.endTime} onChange={(event) => setWindowModal({ ...windowModal, endTime: event.target.value })} />
              </Field>
            </div>
            <Field label="Slot duration (minutes)" htmlFor="window-duration" required hint="Between 5 and 240 minutes. Each patient appointment occupies one slot.">
              <Input
                id="window-duration"
                type="number"
                min={5}
                max={240}
                step={5}
                value={windowModal.slotDuration}
                onChange={(event) => setWindowModal({ ...windowModal, slotDuration: Number(event.target.value) || 30 })}
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Break start (optional)" htmlFor="window-break-start">
                <Input id="window-break-start" type="time" value={windowModal.breakStart} onChange={(event) => setWindowModal({ ...windowModal, breakStart: event.target.value })} />
              </Field>
              <Field label="Break end (optional)" htmlFor="window-break-end">
                <Input id="window-break-end" type="time" value={windowModal.breakEnd} onChange={(event) => setWindowModal({ ...windowModal, breakEnd: event.target.value })} />
              </Field>
            </div>
            {windowModal.breakStart && !windowModal.breakEnd ? <p className="-mt-2 text-[11px] text-amber-700">Add a break end time, or clear the break start to remove the break.</p> : null}
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600"
                checked={windowModal.isActive}
                onChange={(event) => setWindowModal({ ...windowModal, isActive: event.target.checked })}
              />
              <span>
                <span className="block text-xs font-semibold text-slate-800">Window is active</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">Paused windows are kept for reference but produce no bookable slots.</span>
              </span>
            </label>
            <p className="rounded-xl bg-teal-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-teal-800">
              Windows must fall within branch hours ({formatTime(activeBranch?.openTime || "08:00")} – {formatTime(activeBranch?.closeTime || "22:00")}) and must not overlap another active window on the same day. Changes apply to future slot availability immediately.
            </p>
          </div>
        ) : null}
      </Modal>

      {/* Exception modal */}
      <Modal
        open={Boolean(exceptionModal)}
        onClose={() => setExceptionModal(null)}
        title="Add schedule exception"
        description={`${doctorName} · ${activeBranch?.name || "Branch"}`}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setExceptionModal(null)} disabled={saveExceptionMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveExceptionMutation.isPending} onClick={() => exceptionModal && saveExceptionMutation.mutate(exceptionModal)}>
              Save exception
            </Button>
          </>
        }
      >
        {exceptionModal ? (
          <div className="space-y-4">
            <Field label="Date" htmlFor="exception-date" required hint="Only one exception per doctor, branch and date is allowed.">
              <Input id="exception-date" type="date" min={toDateInput(new Date())} value={exceptionModal.date} onChange={(event) => setExceptionModal({ ...exceptionModal, date: event.target.value })} />
            </Field>
            <div className="grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setExceptionModal({ ...exceptionModal, isClosed: true })}
                className={`rounded-xl border px-3.5 py-3 text-left transition ${
                  exceptionModal.isClosed ? "border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/15" : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className="block text-xs font-semibold text-slate-900">Closed all day</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">No slots are offered on this date.</span>
              </button>
              <button
                type="button"
                onClick={() => setExceptionModal({ ...exceptionModal, isClosed: false })}
                className={`rounded-xl border px-3.5 py-3 text-left transition ${
                  !exceptionModal.isClosed ? "border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/15" : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <span className="block text-xs font-semibold text-slate-900">Custom hours</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">Replace the weekly schedule for this date only.</span>
              </button>
            </div>
            {!exceptionModal.isClosed ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Start time" htmlFor="exception-start" required>
                  <Input id="exception-start" type="time" value={exceptionModal.startTime} onChange={(event) => setExceptionModal({ ...exceptionModal, startTime: event.target.value })} />
                </Field>
                <Field label="End time" htmlFor="exception-end" required>
                  <Input id="exception-end" type="time" value={exceptionModal.endTime} onChange={(event) => setExceptionModal({ ...exceptionModal, endTime: event.target.value })} />
                </Field>
              </div>
            ) : null}
            <Field label="Note (optional)" htmlFor="exception-note" hint="Visible to staff managing schedules, e.g. holiday, maintenance or conference.">
              <Textarea id="exception-note" value={exceptionModal.note} onChange={(event) => setExceptionModal({ ...exceptionModal, note: event.target.value })} placeholder="e.g. Public holiday – clinic closed" />
            </Field>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteWindow)}
        onClose={() => setDeleteWindow(null)}
        onConfirm={() => deleteWindow && deleteWindowMutation.mutate(deleteWindow.id)}
        title="Delete schedule window"
        description={`Delete the ${deleteWindow ? DAYS[deleteWindow.dayOfWeek] : ""} window ${deleteWindow ? `${formatTime(deleteWindow.startTime)} – ${formatTime(deleteWindow.endTime)}` : ""}? Existing appointments are kept, but no new slots will be offered for this window.`}
        confirmLabel="Delete window"
        loading={deleteWindowMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deleteException)}
        onClose={() => setDeleteException(null)}
        onConfirm={() => deleteException && deleteExceptionMutation.mutate(deleteException.id)}
        title="Remove schedule exception"
        description={`Remove the exception on ${deleteException ? formatDate(deleteException.date) : ""}? The regular weekly schedule will apply on that date again.`}
        confirmLabel="Remove exception"
        loading={deleteExceptionMutation.isPending}
      />
    </div>
  );
}

/* -------------------------------- Workspace -------------------------------- */

export function DoctorScheduleWorkspace({ mode }: { mode: "doctor" | "staff" }) {
  const { user } = useAuth();
  const isDoctor = mode === "doctor" || user?.role === "DOCTOR";
  const [selectedDoctorId, setSelectedDoctorId] = useState("");

  const doctorsQuery = useQuery({
    queryKey: ["doctors", "schedule-picker"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 100 } }).then((r) => r.data),
    enabled: !isDoctor,
    staleTime: 2 * 60_000,
  });
  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches").then((r) => r.data),
    enabled: !isDoctor,
    staleTime: 5 * 60_000,
  });

  if (isDoctor) {
    const doctorId = user?.doctorId || user?.doctor?.id || "";
    const assignments = (user?.doctor?.assignments || []).filter((a) => a.isActive);
    const branches: BranchOption[] = assignments.map((a) => ({
      id: a.branchId,
      name: a.branch?.name || "Branch",
      code: a.branch?.code || "",
      openTime: a.branch?.openTime,
      closeTime: a.branch?.closeTime,
    }));
    const name = user?.doctor?.user?.fullName ? `Dr. ${user.doctor.user.fullName}` : user?.fullName || "Doctor";
    if (!doctorId) {
      return (
        <Card className="p-6">
          <EmptyState icon={CalendarClock} title="No doctor profile linked" description="Your account is not linked to a doctor profile yet. Contact a super admin to complete your onboarding." />
        </Card>
      );
    }
    return (
      <div>
        <PageHeader
          eyebrow="Availability"
          title="Schedule & leave"
          description="Configure your weekly consulting windows, date-specific exceptions and leave requests. Patients can only book slots generated from active windows."
        />
        <DoctorSchedulePanel doctorId={doctorId} doctorName={name} branches={branches} lockedBranchId={user?.branchId || branches[0]?.id || null} />
      </div>
    );
  }

  const allDoctors = doctorsQuery.data || [];
  const scopedDoctors = user?.role === "BRANCH_MANAGER" ? allDoctors.filter((d) => d.assignments.some((a) => a.isActive && a.branchId === user.branchId)) : allDoctors;
  const selectedDoctor = scopedDoctors.find((d) => d.id === selectedDoctorId) || null;
  const allBranches = (branchesQuery.data || []).map((b) => ({ id: b.id, name: b.name, code: b.code, openTime: b.openTime, closeTime: b.closeTime }));
  const doctorBranches = selectedDoctor
    ? allBranches.filter((b) => selectedDoctor.assignments.some((a) => a.isActive && a.branchId === b.id))
    : [];
  const lockedBranchId = user?.role === "BRANCH_MANAGER" ? user.branchId : null;

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Doctor schedule"
        description="Review and edit weekly consulting windows and date-specific exceptions for doctors in your scope."
      />
      <Card className="mb-5 p-4">
        <Field label="Doctor" htmlFor="schedule-doctor" hint="Choose a doctor to view their schedule at each assigned branch.">
          <QueryState
            isLoading={doctorsQuery.isLoading || branchesQuery.isLoading}
            error={doctorsQuery.error || branchesQuery.error}
            onRetry={() => {
              doctorsQuery.refetch();
              branchesQuery.refetch();
            }}
            skeleton={<div className="h-10 w-full max-w-md animate-pulse rounded-xl bg-slate-100" />}
          >
            <Select
              id="schedule-doctor"
              value={selectedDoctorId}
              onChange={(event) => setSelectedDoctorId(event.target.value)}
              className="sm:w-96"
            >
              <option value="">Select a doctor…</option>
              {scopedDoctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  Dr. {doctor.user.fullName} · {doctor.specialization?.name || "Specialist"}
                </option>
              ))}
            </Select>
          </QueryState>
        </Field>
      </Card>

      {selectedDoctor ? (
        <DoctorSchedulePanel
          key={selectedDoctor.id}
          doctorId={selectedDoctor.id}
          doctorName={`Dr. ${selectedDoctor.user.fullName}`}
          branches={doctorBranches}
          lockedBranchId={lockedBranchId}
        />
      ) : (
        <Card>
          <EmptyState
            icon={CalendarClock}
            title="Select a doctor"
            description="Pick a doctor above to manage their weekly schedule windows and date-specific exceptions."
          />
        </Card>
      )}
    </div>
  );
}

/* --------------------------- Doctor: schedule + leave ---------------------- */

export function DoctorSchedulePage() {
  const [tab, setTab] = useState("schedule");
  return (
    <div>
      <div className="mb-5">
        <Tabs
          items={[
            { value: "schedule", label: "Weekly schedule & exceptions" },
            { value: "leave", label: "Leave requests" },
          ]}
          value={tab}
          onChange={setTab}
        />
      </div>
      {tab === "schedule" ? <DoctorScheduleWorkspace mode="doctor" /> : <LeavesWorkspace title="My leave requests" description="Request time off and track approval status. Approved leave blocks new bookings for those dates." />}
    </div>
  );
}
