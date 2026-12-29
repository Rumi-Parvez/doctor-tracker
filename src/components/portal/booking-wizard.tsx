"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Stethoscope,
  Timer,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage, ApiError } from "@/lib/api";
import {
  cn,
  formatDate,
  formatMoney,
  formatTime,
  monthLabel,
  roleHome,
  shiftMonth,
  todayStr,
  uniqueId,
} from "@/lib/utils";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  ProgressBar,
  Select,
  Textarea,
  buttonClasses,
} from "@/components/ui-kit";
import type {
  Appointment,
  Branch,
  DayAvailability,
  Doctor,
  MonthAvailability,
  PatientProfile,
  Slot,
  SlotHold,
} from "@/types";

const DISABLED_REASON: Record<string, string> = {
  LEAVE: "Doctor is on approved leave on this date",
  CLOSED: "Doctor is unavailable on this date (schedule closed)",
  NO_SCHEDULE: "Doctor has no schedule at this branch on this date",
  FULL: "All slots for this date are taken",
  PAST: "This date is in the past",
};

const HOLD_TTL_SECONDS = 300;

export function BookingWizard({
  mode = "patient",
  lockedBranchId,
  initialBranchId,
  initialDoctorId,
  onBooked,
}: {
  mode?: "patient" | "staff";
  lockedBranchId?: string | null;
  initialBranchId?: string | null;
  initialDoctorId?: string | null;
  onBooked?: (appointment: Appointment) => void;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const today = todayStr();
  const [branchId, setBranchId] = useState(initialBranchId || lockedBranchId || "");
  const [doctorId, setDoctorId] = useState(initialDoctorId || "");
  const [month, setMonth] = useState(today.slice(0, 7));
  const [date, setDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState<Slot | null>(null);
  const [hold, setHold] = useState<SlotHold | null>(null);
  const [holdKey, setHoldKey] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [notes, setNotes] = useState("");
  const [booked, setBooked] = useState<Appointment | null>(null);
  const [holdLoading, setHoldLoading] = useState(false);
  const [bookLoading, setBookLoading] = useState(false);
  const [patient, setPatient] = useState<PatientProfile | null>(null);
  const [patientSearch, setPatientSearch] = useState("");
  const debouncedSearch = useDebounce(patientSearch, 300);

  const holdRef = useRef<SlotHold | null>(null);
  const bookedRef = useRef<Appointment | null>(null);
  const initialisedDoctor = useRef(false);

  useEffect(() => {
    holdRef.current = hold;
  }, [hold]);
  useEffect(() => {
    bookedRef.current = booked;
  }, [booked]);

  /* ----------------------------- Data queries ----------------------------- */

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    staleTime: 5 * 60_000,
  });
  const branches = useMemo(() => {
    const all = branchesQuery.data?.data || [];
    if (lockedBranchId) return all.filter((b) => b.id === lockedBranchId);
    return all;
  }, [branchesQuery.data, lockedBranchId]);

  useEffect(() => {
    if (!branchId && branches.length) {
      // Default to the last branch the visitor viewed, falling back to the first active branch.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBranchId(localStorage.getItem("cg_branch_hint") && branches.some((b) => b.id === localStorage.getItem("cg_branch_hint")) ? (localStorage.getItem("cg_branch_hint") as string) : branches[0].id);
    }
  }, [branches, branchId]);

  const doctorsQuery = useQuery({
    queryKey: ["booking", "doctors", branchId],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { branchId, limit: 100 } }),
    enabled: Boolean(branchId),
    staleTime: 60_000,
  });
  const doctors = doctorsQuery.data?.data || [];

  useEffect(() => {
    if (!doctors.length) return;
    if (initialDoctorId && !initialisedDoctor.current) {
      initialisedDoctor.current = true;
      if (doctors.some((d) => d.id === initialDoctorId)) {
        // Pre-select the doctor passed via ?doctorId= once the branch's doctors have loaded.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDoctorId(initialDoctorId);
        return;
      }
    }
    if (doctorId && !doctors.some((d) => d.id === doctorId)) {
      setDoctorId("");
      setDate("");
      setSelectedSlot(null);
    }
  }, [doctors, initialDoctorId, doctorId]);

  const selectedDoctor = doctors.find((d) => d.id === doctorId);
  const selectedBranch = branches.find((b) => b.id === branchId);
  const fee = selectedDoctor
    ? selectedDoctor.assignments?.find((a) => a.branchId === branchId)?.consultationFee ?? selectedDoctor.consultationFee
    : 0;

  const monthQuery = useQuery({
    queryKey: ["booking", "month", doctorId, branchId, month],
    queryFn: () => apiFetch<MonthAvailability>(`/doctors/${doctorId}/availability/month`, { query: { month, branchId } }),
    enabled: Boolean(doctorId && branchId && !booked),
    staleTime: 10_000,
  });

  const dayQuery = useQuery({
    queryKey: ["booking", "day", doctorId, branchId, date],
    queryFn: () => apiFetch<DayAvailability>(`/doctors/${doctorId}/availability`, { query: { date, branchId } }),
    enabled: Boolean(doctorId && branchId && date && !booked),
    refetchInterval: hold ? false : 12_000,
  });
  const day = dayQuery.data?.data;

  const patientsQuery = useQuery({
    queryKey: ["booking", "patients", mode === "staff" ? branchId : "none", debouncedSearch],
    queryFn: () => apiFetch<PatientProfile[]>("/patients", { query: { search: debouncedSearch || undefined, limit: 8 } }),
    enabled: mode === "staff" && !patient && Boolean(branchId),
    staleTime: 15_000,
  });

  /* ------------------------------- Hold timer ------------------------------ */

  useEffect(() => {
    if (!hold) return;
    if (secondsLeft <= 0) {
      holdRef.current = null;
      // The hold timer reached zero; clear the locally held slot so the user picks another.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHold(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setHoldKey(null);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelectedSlot(null);
      toast.error("Your slot hold expired. Please choose a time again.");
      queryClient.invalidateQueries({ queryKey: ["booking", "day"] });
      return;
    }
    const timer = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [hold, secondsLeft, queryClient]);

  // Release any active hold when leaving the wizard without completing a booking.
  useEffect(() => {
    return () => {
      const active = holdRef.current;
      if (active && !bookedRef.current) {
        fetch(`${process.env.NEXT_PUBLIC_API_URL || "/api/v1"}/appointments/holds/${active.id}`, {
          method: "DELETE",
          credentials: "include",
          keepalive: true,
        }).catch(() => {});
      }
    };
  }, []);

  /* ------------------------------- Handlers -------------------------------- */

  async function releaseHold(silent = true) {
    const active = holdRef.current;
    if (!active || bookedRef.current) return;
    holdRef.current = null;
    setHold(null);
    setHoldKey(null);
    setSecondsLeft(0);
    setSelectedSlot(null);
    try {
      await api(`/appointments/holds/${active.id}`, { method: "DELETE" });
    } catch {
      // Hold may already be expired/released; ignore.
    }
    if (!silent) toast.info("Slot released");
  }

  async function chooseBranch(next: string) {
    if (next === branchId) return;
    await releaseHold();
    setBranchId(next);
    setDoctorId("");
    setDate("");
    setPatient(null);
    setPatientSearch("");
    try {
      localStorage.setItem("cg_branch_hint", next);
    } catch {
      // Ignore storage restrictions.
    }
  }

  async function chooseDoctor(next: string) {
    if (next === doctorId) return;
    await releaseHold();
    setDoctorId(next);
    setDate("");
  }

  async function chooseDate(next: string) {
    if (next === date) return;
    await releaseHold();
    setDate(next);
  }

  async function selectSlot(slot: Slot) {
    if (slot.status !== "available" || holdLoading || bookLoading) return;
    if (mode === "staff" && !patient) {
      toast.error("Select a patient first before holding a slot.");
      return;
    }
    if (hold && selectedSlot?.startTime === slot.startTime) return;
    setHoldLoading(true);
    try {
      await releaseHold();
      const key = uniqueId("hold");
      const created = await api<SlotHold>("/appointments/holds", {
        method: "POST",
        headers: { "Idempotency-Key": key },
        body: {
          doctorId,
          branchId,
          date,
          startTime: slot.startTime,
          ...(mode === "staff" ? { patientId: patient?.id } : {}),
        },
      });
      holdRef.current = created;
      setHold(created);
      setHoldKey(`book-${created.id}`);
      setSelectedSlot(slot);
      setSecondsLeft(created.expiresInSeconds || HOLD_TTL_SECONDS);
      toast.success("Slot held for you. Confirm before the timer runs out.");
    } catch (error) {
      toast.error(errorMessage(error, "Could not hold this slot"));
      queryClient.invalidateQueries({ queryKey: ["booking", "day"] });
    } finally {
      setHoldLoading(false);
    }
  }

  async function confirmBooking() {
    if (!selectedSlot || !doctorId || !branchId || !date) return;
    if (mode === "staff" && !patient) {
      toast.error("Select a patient first.");
      return;
    }
    setBookLoading(true);
    try {
      const appointment = await api<Appointment>("/appointments", {
        method: "POST",
        headers: { "Idempotency-Key": holdKey || `book-${Date.now()}` },
        body: {
          doctorId,
          branchId,
          date,
          startTime: selectedSlot.startTime,
          notes,
          ...(mode === "staff" ? { patientId: patient?.id } : {}),
          ...(hold ? { reservationId: hold.id } : {}),
        },
      });
      holdRef.current = null;
      bookedRef.current = appointment;
      setHold(null);
      setHoldKey(null);
      setSelectedSlot(null);
      setSecondsLeft(0);
      setBooked(appointment);
      toast.success("Appointment confirmed!");
      onBooked?.(appointment);
      queryClient.invalidateQueries({ queryKey: ["booking"] });
      queryClient.invalidateQueries({ queryKey: ["appointments"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    } catch (error) {
      toast.error(errorMessage(error, "Could not complete the booking"));
      if (error instanceof ApiError && [400, 404, 409, 422].includes(error.status)) {
        holdRef.current = null;
        setHold(null);
        setHoldKey(null);
        setSelectedSlot(null);
        setSecondsLeft(0);
        queryClient.invalidateQueries({ queryKey: ["booking", "day"] });
        queryClient.invalidateQueries({ queryKey: ["booking", "month"] });
      }
    } finally {
      setBookLoading(false);
    }
  }

  function resetWizard() {
    setBooked(null);
    bookedRef.current = null;
    setDate("");
    setSelectedSlot(null);
    setHold(null);
    setHoldKey(null);
    setSecondsLeft(0);
    setNotes("");
    setMonth(today.slice(0, 7));
    queryClient.invalidateQueries({ queryKey: ["booking"] });
  }

  /* ------------------------------ Success view ------------------------------ */

  if (booked) {
    const apptDoctor = booked.doctor;
    return (
      <Card className="overflow-visible">
        <CardContent className="p-6 sm:p-8">
          <div className="mx-auto max-w-xl text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-100">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">Appointment confirmed</h2>
            <p className="mt-1 text-sm text-slate-500">
              A confirmation has been sent to your notifications. Please arrive 10 minutes before your scheduled time.
            </p>
            <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Booking reference</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">{booked.appointmentCode}</p>
                </div>
                <Badge tone="green" dot>{booked.status}</Badge>
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-slate-400">Doctor</p>
                  <p className="font-medium text-slate-800">Dr. {apptDoctor?.user?.fullName || selectedDoctor?.user.fullName || "Doctor"}</p>
                  <p className="text-xs text-slate-500">{apptDoctor?.specialization?.name || selectedDoctor?.specialization?.name}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Patient</p>
                  <p className="font-medium text-slate-800">{booked.patient?.user?.fullName || patient?.user?.fullName || user?.fullName}</p>
                  <p className="text-xs text-slate-500">{booked.patient?.patientCode || patient?.patientCode}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Date &amp; time</p>
                  <p className="font-medium text-slate-800">{formatDate(booked.startsAt, { weekday: "short" })}</p>
                  <p className="text-xs text-slate-500">{formatTime(booked.startsAt)} – {formatTime(booked.endsAt)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-400">Branch</p>
                  <p className="font-medium text-slate-800">{booked.branch?.name || selectedBranch?.name}</p>
                  <p className="text-xs text-slate-500">{booked.branch?.address || selectedBranch?.address}</p>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-3 text-sm">
                <span className="text-slate-500">Consultation fee</span>
                <span className="font-semibold text-slate-900">{formatMoney(booked.consultationFee)}</span>
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={
                  mode === "staff"
                    ? `${user ? roleHome(user.role) : "/login"}/appointments`
                    : "/patient/appointments"
                }
                className={buttonClasses("primary", "md")}
              >
                View appointments
              </Link>
              <Button variant="outline" onClick={resetWizard}>
                Book another appointment
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  /* ------------------------------- Main view -------------------------------- */

  const monthData = monthQuery.data?.data;
  const days = monthData?.days || [];
  const firstDow = days.length ? days[0].dayOfWeek : 0;
  const currentMonth = today.slice(0, 7);
  const canGoPrev = month > currentMonth;

  const step1Done = Boolean(branchId && doctorId && (mode === "patient" || patient));
  const step2Done = Boolean(date);
  const step3Done = Boolean(hold && selectedSlot);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0 space-y-5">
        {/* Step 1 */}
        <Card>
          <CardHeader>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-teal-700 uppercase">Step 1</p>
              <CardTitle className="mt-0.5">Branch &amp; doctor</CardTitle>
            </div>
            {step1Done ? <Badge tone="green">Ready</Badge> : null}
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Branch" required>
                <Select
                  value={branchId}
                  onChange={(event) => chooseBranch(event.target.value)}
                  disabled={Boolean(lockedBranchId) && branches.length <= 1}
                >
                  {!branches.length ? <option value="">Loading branches...</option> : null}
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} · {branch.city}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Doctor" required>
                <Select
                  value={doctorId}
                  onChange={(event) => chooseDoctor(event.target.value)}
                  disabled={!branchId || doctorsQuery.isLoading}
                >
                  <option value="">{doctorsQuery.isLoading ? "Loading doctors..." : "Select a doctor"}</option>
                  {doctors.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      Dr. {doc.user.fullName} · {doc.specialization?.name}
                    </option>
                  ))}
                </Select>
                {!doctorsQuery.isLoading && branchId && doctors.length === 0 ? (
                  <p className="mt-1.5 text-xs text-amber-700">No doctors are currently available at this branch.</p>
                ) : null}
              </Field>
            </div>

            {mode === "staff" ? (
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-700">
                  Patient <span className="text-red-500">*</span>
                </p>
                {patient ? (
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/60 p-3">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar src={patient.user?.avatar} name={patient.user?.fullName} size={34} />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{patient.user?.fullName}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {patient.patientCode} · {patient.user?.phone || patient.user?.email}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await releaseHold();
                        setPatient(null);
                        setPatientSearch("");
                      }}
                    >
                      <X /> Change
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Input
                      value={patientSearch}
                      onChange={(event) => setPatientSearch(event.target.value)}
                      placeholder="Search patient by name, phone, email or patient code..."
                    />
                    <div className="max-h-52 overflow-y-auto rounded-xl border border-slate-200">
                      {patientsQuery.isLoading ? (
                        <p className="px-3 py-4 text-center text-xs text-slate-400">Searching patients...</p>
                      ) : (patientsQuery.data?.data || []).length === 0 ? (
                        <p className="px-3 py-4 text-center text-xs text-slate-400">
                          {patientSearch ? "No patients match your search." : "No patients found at this branch."}
                        </p>
                      ) : (
                        (patientsQuery.data?.data || []).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => {
                              setPatient(p);
                              setPatientSearch("");
                            }}
                            className="flex w-full items-center gap-2.5 border-b border-slate-100 px-3 py-2.5 text-left transition last:border-0 hover:bg-teal-50/50"
                          >
                            <Avatar src={p.user?.avatar} name={p.user?.fullName} size={30} />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-xs font-semibold text-slate-800">{p.user?.fullName}</span>
                              <span className="block truncate text-[11px] text-slate-500">
                                {p.patientCode} · {p.user?.phone || p.user?.email}
                              </span>
                            </span>
                            <UserRound className="h-3.5 w-3.5 text-slate-300" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : null}

            {selectedDoctor ? (
              <div className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
                <Avatar src={selectedDoctor.user.avatar} name={selectedDoctor.user.fullName} size={44} ring />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-slate-900">Dr. {selectedDoctor.user.fullName}</p>
                  <p className="text-xs font-medium text-teal-700">
                    {selectedDoctor.specialization?.name} · {selectedDoctor.experienceYears} yrs experience
                  </p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                    {selectedDoctor.qualifications || selectedDoctor.bio}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold text-slate-900">{formatMoney(fee)}</p>
                  <p className="text-[10px] text-slate-400">consultation</p>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Step 2 */}
        <Card className={!selectedDoctor ? "opacity-60" : undefined}>
          <CardHeader>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-teal-700 uppercase">Step 2</p>
              <CardTitle className="mt-0.5">Pick a date</CardTitle>
            </div>
            {selectedDoctor ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="icon-sm"
                  disabled={!canGoPrev}
                  onClick={() => setMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                >
                  ‹
                </Button>
                <span className="min-w-[130px] text-center text-xs font-semibold text-slate-700">{monthLabel(month)}</span>
                <Button variant="outline" size="icon-sm" onClick={() => setMonth((m) => shiftMonth(m, 1))} aria-label="Next month">
                  ›
                </Button>
              </div>
            ) : null}
          </CardHeader>
          <CardContent>
            {!selectedDoctor ? (
              <p className="text-sm text-slate-500">Select a branch and doctor to view the availability calendar.</p>
            ) : monthQuery.isLoading ? (
              <div className="grid grid-cols-7 gap-1.5">
                {Array.from({ length: 35 }).map((_, i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : monthQuery.error ? (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                {errorMessage(monthQuery.error)}
                <Button variant="outline" size="sm" className="ml-2" onClick={() => monthQuery.refetch()}>
                  <RefreshCw /> Retry
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                    <div key={d} className="pb-1 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                      {d}
                    </div>
                  ))}
                  {Array.from({ length: firstDow }).map((_, i) => (
                    <div key={`blank-${i}`} />
                  ))}
                  {days.map((d) => {
                    const isPast = d.date < today;
                    const disabled = d.disabled || isPast;
                    const isSelected = d.date === date;
                    const isToday = d.date === today;
                    return (
                      <button
                        key={d.date}
                        type="button"
                        disabled={disabled}
                        onClick={() => chooseDate(d.date)}
                        title={
                          disabled
                            ? DISABLED_REASON[d.reason || ""] || (isPast ? "This date is in the past" : "Unavailable")
                            : `${d.availableCount} slot${d.availableCount === 1 ? "" : "s"} available`
                        }
                        className={cn(
                          "flex h-14 flex-col items-center justify-center rounded-xl border text-xs transition",
                          isSelected
                            ? "border-primary bg-primary text-white shadow-sm"
                            : disabled
                              ? "cursor-not-allowed border-transparent bg-slate-50 text-slate-300"
                              : "border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/60"
                        )}
                      >
                        <span className={cn("text-sm font-semibold", isToday && !isSelected && "text-teal-700")}>
                          {Number(d.date.slice(8, 10))}
                        </span>
                        <span className={cn("mt-0.5 text-[9px] leading-none", isSelected ? "text-teal-50" : disabled ? "text-slate-300" : "text-emerald-600")}>
                          {disabled ? "—" : `${d.availableCount} open`}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm border border-slate-200 bg-white" /> Available</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Selected</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-100" /> Unavailable / no schedule / leave</span>
                </div>
              </>
            )}
          </CardContent>
        </Card>

        {/* Step 3 */}
        <Card className={!date ? "opacity-60" : undefined}>
          <CardHeader>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-teal-700 uppercase">Step 3</p>
              <CardTitle className="mt-0.5">Pick a time slot</CardTitle>
            </div>
            {date && selectedDoctor ? (
              <Button variant="ghost" size="sm" onClick={() => dayQuery.refetch()}>
                <RefreshCw /> Refresh
              </Button>
            ) : null}
          </CardHeader>
          <CardContent>
            {!date ? (
              <p className="text-sm text-slate-500">Choose a date above to see available time slots.</p>
            ) : dayQuery.isLoading ? (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                {Array.from({ length: 12 }).map((_, i) => (
                  <div key={i} className="h-11 animate-pulse rounded-xl bg-slate-100" />
                ))}
              </div>
            ) : dayQuery.error ? (
              <div className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{errorMessage(dayQuery.error)}</div>
            ) : day?.disabled ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                {DISABLED_REASON[day.reason || ""] || "Doctor is unavailable on this date."}
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium text-slate-700">
                    {formatDate(date, { weekday: "long", month: "long", day: "numeric" })} · {day?.slots.filter((s) => s.status === "available").length || 0} available
                  </p>
                  <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px] text-slate-500">
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-teal-500" /> Available</span>
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-300" /> Booked</span>
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-amber-400" /> Held</span>
                    <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-slate-200" /> Past</span>
                  </div>
                </div>
                {day?.slots.length ? (
                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
                    {day.slots.map((slot) => {
                      const isSelected = selectedSlot?.startTime === slot.startTime;
                      const isAvailable = slot.status === "available";
                      return (
                        <button
                          key={slot.startTime}
                          type="button"
                          disabled={!isAvailable || holdLoading || bookLoading}
                          onClick={() => selectSlot(slot)}
                          title={
                            slot.status === "booked"
                              ? "Already booked"
                              : slot.status === "held"
                                ? "Temporarily held by another patient"
                                : slot.status === "past"
                                  ? "This time has passed"
                                  : "Select this slot"
                          }
                          className={cn(
                            "relative flex h-11 items-center justify-center rounded-xl border text-xs font-semibold transition",
                            isSelected
                              ? "border-primary bg-primary text-white shadow-[0_8px_18px_-10px_rgba(15,118,110,0.9)]"
                              : slot.status === "booked"
                                ? "cursor-not-allowed border-slate-200 bg-slate-100 text-slate-400 line-through"
                                : slot.status === "held"
                                  ? "cursor-not-allowed border-amber-200 bg-amber-50 text-amber-700"
                                  : slot.status === "past"
                                    ? "cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300 line-through"
                                    : "border-teal-200 bg-white text-teal-800 hover:border-teal-400 hover:bg-teal-50"
                          )}
                        >
                          {holdLoading && isSelected ? "Holding..." : formatTime(slot.startTime)}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
                    No slots are configured for this date.
                  </p>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Summary / confirm */}
      <div className="lg:sticky lg:top-24">
        <Card>
          <CardHeader>
            <div>
              <p className="text-[11px] font-semibold tracking-[0.14em] text-teal-700 uppercase">Step 4</p>
              <CardTitle className="mt-0.5">Review &amp; confirm</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">Doctor</p>
                  <p className="truncate font-medium text-slate-800">
                    {selectedDoctor ? `Dr. ${selectedDoctor.user.fullName}` : "Not selected"}
                  </p>
                  {selectedDoctor ? <p className="text-[11px] text-slate-500">{selectedDoctor.specialization?.name}</p> : null}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Building2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div className="min-w-0">
                  <p className="text-[11px] text-slate-400">Branch</p>
                  <p className="truncate font-medium text-slate-800">{selectedBranch ? selectedBranch.name : "Not selected"}</p>
                  {selectedBranch ? (
                    <p className="flex items-start gap-1 text-[11px] leading-snug text-slate-500">
                      <MapPin className="mt-0.5 h-3 w-3 shrink-0" /> {selectedBranch.address}, {selectedBranch.city}
                    </p>
                  ) : null}
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div>
                  <p className="text-[11px] text-slate-400">Date</p>
                  <p className="font-medium text-slate-800">{date ? formatDate(date, { weekday: "long", month: "long", day: "numeric" }) : "Not selected"}</p>
                </div>
              </div>
              <div className="flex items-start gap-2.5">
                <Clock3 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                <div>
                  <p className="text-[11px] text-slate-400">Time</p>
                  <p className="font-medium text-slate-800">
                    {selectedSlot ? `${formatTime(selectedSlot.startTime)} – ${formatTime(selectedSlot.endTime)}` : "Not selected"}
                  </p>
                </div>
              </div>
              {mode === "staff" ? (
                <div className="flex items-start gap-2.5">
                  <UserRound className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <div>
                    <p className="text-[11px] text-slate-400">Patient</p>
                    <p className="font-medium text-slate-800">{patient ? patient.user?.fullName : "Not selected"}</p>
                  </div>
                </div>
              ) : null}
            </div>

            {hold && selectedSlot ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3">
                <div className="flex items-center justify-between gap-2 text-xs font-semibold text-amber-800">
                  <span className="inline-flex items-center gap-1.5">
                    <Timer className="h-3.5 w-3.5" /> Slot held
                  </span>
                  <span className="font-mono tabular-nums">
                    {String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:{String(secondsLeft % 60).padStart(2, "0")}
                  </span>
                </div>
                <div className="mt-2">
                  <ProgressBar value={(secondsLeft / Math.max(1, hold.expiresInSeconds || HOLD_TTL_SECONDS)) * 100} tone={secondsLeft <= 60 ? "rose" : "amber"} />
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-amber-700">
                  This slot is reserved for you until the timer ends. Confirm now to lock it in.
                </p>
              </div>
            ) : null}

            <Field label="Notes for the doctor" hint="Optional – briefly describe your symptoms or reason for visit.">
              <Textarea rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="e.g. Fever and sore throat for 3 days" maxLength={1000} />
            </Field>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
              <span className="text-slate-500">Consultation fee</span>
              <span className="text-base font-semibold text-slate-900">{fee ? formatMoney(fee) : "—"}</span>
            </div>

            <Button
              className="w-full"
              size="lg"
              loading={bookLoading}
              disabled={!selectedSlot || !hold || secondsLeft <= 0 || (mode === "staff" && !patient)}
              onClick={confirmBooking}
            >
              <ShieldCheck className="h-4 w-4" />
              {hold ? "Confirm appointment" : "Select a slot to continue"}
            </Button>
            {hold ? (
              <button
                type="button"
                onClick={() => releaseHold(false)}
                className="w-full text-center text-[11px] font-medium text-slate-400 hover:text-slate-600"
              >
                Release this slot
              </button>
            ) : null}
            <p className="text-center text-[10px] leading-relaxed text-slate-400">
              Slots are validated on the server at hold and confirmation. A slot can only be booked by one patient.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
