"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BarChart3,
  Bell,
  BookOpen,
  Building2,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock,
  FilePlus2,
  FileText,
  FlaskConical,
  ListOrdered,
  Microscope,
  ReceiptText,
  ShieldCheck,
  Stethoscope,
  Undo2,
  UserCog,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Badge,
  Card,
  buttonClasses,
} from "@/components/ui-kit";
import { useSocketEvents } from "@/hooks/use-socket";
import { apiFetch } from "@/lib/api";
import {
  formatDate,
  formatDateTime,
  formatMoney,
  formatTime,
  roleHome,
  roleLabel,
  timeAgo,
  todayStr,
} from "@/lib/utils";
import type {
  AnalyticsSummary,
  Appointment,
  DiagnosticOrder,
  MedicalReport,
  NotificationItem,
  QueueEntry,
  Role,
} from "@/types";

interface QuickLink {
  href: string;
  label: string;
  description: string;
  icon: LucideIcon;
}

const QUICK_LINKS: Record<Role, QuickLink[]> = {
  SUPER_ADMIN: [
    { href: "/admin/branches", label: "Branches", description: "Add branches and manage opening hours", icon: Building2 },
    { href: "/admin/users", label: "Staff & users", description: "Provision staff accounts and roles", icon: UserCog },
    { href: "/admin/doctors", label: "Doctors", description: "Manage doctors and branch assignments", icon: Stethoscope },
    { href: "/admin/analytics", label: "Analytics", description: "Organization-wide performance", icon: BarChart3 },
    { href: "/admin/audit", label: "Audit logs", description: "Trace every sensitive action", icon: ShieldCheck },
    { href: "/admin/catalog", label: "Diagnostic catalog", description: "Tests, prices and turnaround times", icon: FlaskConical },
  ],
  BRANCH_MANAGER: [
    { href: "/manager/appointments", label: "Appointments", description: "Today's schedule and bookings", icon: CalendarDays },
    { href: "/manager/queue", label: "Queue console", description: "Manage patient flow live", icon: ListOrdered },
    { href: "/manager/leaves", label: "Doctor leaves", description: "Review pending leave requests", icon: CalendarDays },
    { href: "/manager/staff", label: "Staff accounts", description: "Manage branch team members", icon: UserCog },
    { href: "/manager/invoices", label: "Billing", description: "Invoices, payments and balances", icon: ReceiptText },
    { href: "/manager/settings", label: "Branch settings", description: "Contact details and opening hours", icon: Building2 },
  ],
  DOCTOR: [
    { href: "/doctor/appointments", label: "Appointments", description: "Today's patients and consultations", icon: CalendarDays },
    { href: "/doctor/queue", label: "Queue console", description: "Call and start patient consultations", icon: ListOrdered },
    { href: "/doctor/consultations", label: "Consultations", description: "Past clinical notes and diagnoses", icon: ClipboardList },
    { href: "/doctor/schedule", label: "Schedule & leave", description: "Weekly availability and time off", icon: Clock },
    { href: "/doctor/articles", label: "My articles", description: "Write and submit health articles", icon: BookOpen },
    { href: "/doctor/analytics", label: "My analytics", description: "Your practice performance", icon: BarChart3 },
  ],
  RECEPTIONIST: [
    { href: "/reception/book", label: "Book appointment", description: "Reserve a slot for a patient", icon: CalendarPlus },
    { href: "/reception/queue", label: "Queue console", description: "Check in and call patients", icon: ListOrdered },
    { href: "/reception/patients", label: "Patients", description: "Register and update patient records", icon: Users },
    { href: "/reception/invoices", label: "Invoices & payments", description: "Bill patients and record payments", icon: ReceiptText },
    { href: "/reception/lab-orders", label: "Lab orders", description: "Raise and authorize diagnostic orders", icon: FlaskConical },
    { href: "/reception/display", label: "Waiting-room display", description: "Privacy-friendly queue screen", icon: Microscope },
  ],
  LAB_TECHNICIAN: [
    { href: "/lab-technician/orders", label: "Sample & result worklist", description: "Collect samples and enter results", icon: Microscope },
    { href: "/lab-technician/reports", label: "Reports", description: "Track submitted reports and review feedback", icon: FileText },
  ],
  LAB_REVIEWER: [
    { href: "/lab-reviewer/review", label: "Report review", description: "Approve, reject and publish reports", icon: FileText },
    { href: "/lab-reviewer/orders", label: "Lab orders", description: "See the diagnostic order pipeline", icon: Microscope },
  ],
  ACCOUNTANT: [
    { href: "/accountant/invoices", label: "Invoices & payments", description: "Create invoices and record payments", icon: ReceiptText },
    { href: "/accountant/refunds", label: "Refunds", description: "Review pending refund requests", icon: Undo2 },
    { href: "/accountant/analytics", label: "Revenue analytics", description: "Collections and outstanding balances", icon: BarChart3 },
  ],
  PATIENT: [
    { href: "/patient/book", label: "Book appointment", description: "Find a doctor and reserve a slot", icon: CalendarPlus },
    { href: "/patient/appointments", label: "My appointments", description: "Upcoming and past visits", icon: CalendarDays },
    { href: "/patient/reports", label: "Lab reports", description: "Published diagnostic reports", icon: FileText },
    { href: "/patient/invoices", label: "Invoices", description: "Bills, payments and refunds", icon: ReceiptText },
    { href: "/patient/queue", label: "Queue status", description: "Live token position on visit day", icon: ListOrdered },
    { href: "/patient/following", label: "Following doctors", description: "Doctors you follow", icon: Stethoscope },
  ],
};

function greeting() {
  const hour = Number(new Intl.DateTimeFormat("en-US", { hour: "numeric", hour12: false, timeZone: "Asia/Dhaka" }).format(new Date()));
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/* ------------------------------- Portal home ------------------------------- */

export function PortalHome({ role }: { role: Role }) {
  const { user } = useAuth();
  const isAnalyticsRole = ["SUPER_ADMIN", "BRANCH_MANAGER", "DOCTOR", "ACCOUNTANT"].includes(role);
  const links = QUICK_LINKS[role] || [];
  const firstName = (user?.fullName || "").split(" ")[0] || "there";

  if (role === "PATIENT") return <PatientHome />;
  if (role === "RECEPTIONIST") return <ReceptionHome links={links} />;
  if (role === "LAB_TECHNICIAN" || role === "LAB_REVIEWER") return <LabHome role={role} links={links} />;
  if (isAnalyticsRole) return <OperationsHome role={role} links={links} />;

  return (
    <div>
      <WelcomeBanner greeting={greeting()} firstName={firstName} role={role} />
    </div>
  );
}

function WelcomeBanner({
  greeting: hello,
  firstName,
  role,
  actions,
}: {
  greeting: string;
  firstName: string;
  role: Role;
  actions?: React.ReactNode;
}) {
  return (
    <div className="green-gradient relative mb-6 overflow-hidden rounded-3xl p-6 text-white sm:p-8">
      <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" />
      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-50/80 uppercase">{roleLabel(role)} workspace</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight sm:text-3xl">
            {hello}, {firstName}
          </h1>
          <p className="mt-1.5 max-w-xl text-sm text-teal-50/85">
            {formatDate(new Date(), { weekday: "long", month: "long", day: "numeric" })} · Here is what needs your attention today.
          </p>
        </div>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

function QuickLinks({ links }: { links: QuickLink[] }) {
  if (!links.length) return null;
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <Link
            key={link.href}
            href={link.href}
            className="group flex items-start gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-teal-200 hover:shadow-md hover:shadow-teal-900/5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100 transition group-hover:bg-teal-600 group-hover:text-white">
              <Icon className="h-4.5 w-4.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-slate-900">{link.label}</span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
              </span>
              <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{link.description}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  href?: string;
}) {
  const inner = (
    <Card className="h-full p-4 transition hover:shadow-md hover:shadow-slate-900/5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{label}</p>
          <p className="mt-1.5 truncate text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
          {hint ? <p className="mt-1 text-[11px] text-slate-400">{hint}</p> : null}
        </div>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <Icon className="h-4 w-4" />
        </span>
      </div>
    </Card>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

/* --------------------------- Operations dashboards ------------------------- */

function OperationsHome({ role, links }: { role: Role; links: QuickLink[] }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const firstName = (user?.fullName || "").split(" ")[0] || "there";

  const summaryQuery = useQuery({
    queryKey: ["analytics", "summary", "home", role],
    queryFn: () => apiFetch<AnalyticsSummary>("/analytics/summary", { query: { days: 14 } }).then((r) => r.data),
    refetchInterval: 60_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "appointment:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        "invoice:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        "lab:report:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      }),
      [queryClient]
    )
  );

  const summary = summaryQuery.data;
  const kpis = summary?.kpis;

  const cards: { label: string; value: string | number; hint?: string; icon: LucideIcon; href?: string }[] = [];
  if (role === "ACCOUNTANT") {
    cards.push(
      { label: "Revenue today", value: formatMoney(kpis?.revenueToday ?? 0), hint: `${kpis?.paymentsToday ?? 0} payment(s) recorded`, icon: Wallet },
      { label: "Revenue this month", value: formatMoney(kpis?.revenueThisMonth ?? 0), hint: "Payments received this month", icon: ReceiptText, href: "/accountant/analytics" },
      { label: "Outstanding balance", value: formatMoney(kpis?.outstandingBalance ?? 0), hint: `${kpis?.outstandingInvoices ?? 0} unpaid / partial invoice(s)`, icon: FileText, href: "/accountant/invoices" },
      { label: "Pending lab orders", value: kpis?.pendingLabOrders ?? 0, hint: "Not yet resulted or published", icon: FlaskConical }
    );
  } else if (role === "DOCTOR") {
    cards.push(
      { label: "Today's appointments", value: kpis?.todayAppointments ?? 0, hint: `${kpis?.upcomingAppointments ?? 0} upcoming`, icon: CalendarDays, href: "/doctor/appointments" },
      { label: "Completed today", value: kpis?.completedToday ?? 0, hint: `${kpis?.completionRate ?? 0}% completion rate`, icon: CheckCircle2 },
      { label: "Waiting in queue", value: kpis?.waitingQueue ?? 0, hint: "Patients waiting to be seen", icon: Users, href: "/doctor/queue" },
      { label: "Pending lab orders", value: kpis?.pendingLabOrders ?? 0, hint: "Ordered tests still in progress", icon: FlaskConical, href: "/doctor/lab-orders" }
    );
  } else {
    cards.push(
      { label: "Total appointments", value: kpis?.totalAppointments ?? 0, hint: `${kpis?.todayAppointments ?? 0} today · ${kpis?.upcomingAppointments ?? 0} upcoming`, icon: CalendarDays, href: `/${role === "SUPER_ADMIN" ? "admin" : "manager"}/appointments` },
      { label: "Revenue this month", value: formatMoney(kpis?.revenueThisMonth ?? 0), hint: `${formatMoney(kpis?.revenueToday ?? 0)} today`, icon: Wallet },
      { label: "Outstanding balance", value: formatMoney(kpis?.outstandingBalance ?? 0), hint: `${kpis?.outstandingInvoices ?? 0} invoice(s) with balance`, icon: ReceiptText },
      { label: "Pending reports", value: kpis?.pendingReports ?? 0, hint: `${kpis?.pendingLabOrders ?? 0} pending lab order(s)`, icon: FlaskConical }
    );
  }

  const base = role === "SUPER_ADMIN" ? "admin" : role === "BRANCH_MANAGER" ? "manager" : role === "ACCOUNTANT" ? "accountant" : "doctor";

  return (
    <div>
      <WelcomeBanner
        greeting={greeting()}
        firstName={firstName}
        role={role}
        actions={
          <>
            <Link href={`/${base}/analytics`} className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}>
              <BarChart3 /> View analytics
            </Link>
            {role === "DOCTOR" ? (
              <Link href="/doctor/queue" className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}>
                <ListOrdered /> Open queue
              </Link>
            ) : null}
          </>
        }
      />

      <QueryState
        isLoading={summaryQuery.isLoading}
        error={summaryQuery.error}
        onRetry={() => summaryQuery.refetch()}
        skeleton={
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-2xl bg-white" />
          </div>
        }
      >
        {summary ? (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {cards.map((card) => (
                <KpiCard key={card.label} {...card} />
              ))}
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
              <Card>
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Recent appointments</h2>
                    <p className="mt-0.5 text-xs text-slate-500">{summary.scope.branchName || "All branches"} · latest bookings and visits</p>
                  </div>
                  <Link href={`/${base}/appointments`} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                    View all <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
                {summary.recentAppointments.length === 0 ? (
                  <p className="px-5 py-10 text-center text-xs text-slate-500">No appointments recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {summary.recentAppointments.slice(0, 6).map((appointment) => (
                      <div key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                            <CalendarDays className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900">{appointment.patientName || "Patient"}</p>
                            <p className="truncate text-[11px] text-slate-500">
                              {appointment.doctorName ? `Dr. ${appointment.doctorName}` : "Doctor"} · {appointment.branchName || "Branch"}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <div className="text-right">
                            <p className="text-[11px] font-medium text-slate-700">{formatDate(appointment.startsAt)}</p>
                            <p className="text-[10px] text-slate-400">{formatTime(appointment.startsAt)} · {appointment.appointmentCode}</p>
                          </div>
                          <StatusBadge status={appointment.status} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card>
                <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                  <div>
                    <h2 className="text-sm font-semibold text-slate-900">Recent activity</h2>
                    <p className="mt-0.5 text-xs text-slate-500">Audit trail highlights</p>
                  </div>
                  {["SUPER_ADMIN", "BRANCH_MANAGER"].includes(role) ? (
                    <Link href={`/${base}/audit`} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                      Audit logs <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
                {summary.recentActivity.length === 0 ? (
                  <p className="px-5 py-10 text-center text-xs text-slate-500">No activity recorded yet.</p>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {summary.recentActivity.slice(0, 6).map((activity) => (
                      <div key={activity.id} className="px-5 py-3">
                        <p className="text-xs font-medium leading-relaxed text-slate-800">{activity.description}</p>
                        <p className="mt-1 text-[10px] text-slate-400">
                          {activity.actorName || "System"} · {timeAgo(activity.createdAt)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            </div>

            <div>
              <h2 className="mb-3 text-sm font-semibold text-slate-900">Quick actions</h2>
              <QuickLinks links={links} />
            </div>
          </div>
        ) : null}
      </QueryState>
    </div>
  );
}

/* ------------------------------ Reception home ----------------------------- */

function ReceptionHome({ links }: { links: QuickLink[] }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const today = todayStr();
  const firstName = (user?.fullName || "").split(" ")[0] || "there";

  const queueQuery = useQuery({
    queryKey: ["queue", "home", today],
    queryFn: () => apiFetch<QueueEntry[]>("/queue", { query: { date: today, limit: 100 } }),
    refetchInterval: 20_000,
  });
  const appointmentsQuery = useQuery({
    queryKey: ["appointments", "home", today],
    queryFn: () => apiFetch<Appointment[]>("/appointments", { query: { date: today, limit: 5 } }),
    refetchInterval: 30_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["queue"] }),
        "appointment:updated": () => {
          queryClient.invalidateQueries({ queryKey: ["queue"] });
          queryClient.invalidateQueries({ queryKey: ["appointments"] });
        },
      }),
      [queryClient]
    )
  );

  const queue = queueQuery.data?.data || [];
  const counts = (queueQuery.data?.meta?.counts as Record<string, number> | undefined) || {};
  const appointments = appointmentsQuery.data?.data || [];
  const waiting = queue.filter((e) => e.status === "WAITING" || e.status === "CALLED").length;
  const inConsultation = queue.filter((e) => e.status === "IN_CONSULTATION").length;
  const completed = counts.COMPLETED ?? queue.filter((e) => e.status === "COMPLETED").length;

  return (
    <div>
      <WelcomeBanner
        greeting={greeting()}
        firstName={firstName}
        role="RECEPTIONIST"
        actions={
          <>
            <Link href="/reception/book" className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}>
              <CalendarPlus /> Book appointment
            </Link>
            <Link href="/reception/queue" className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}>
              <ListOrdered /> Queue console
            </Link>
          </>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Today's appointments" value={appointmentsQuery.data?.meta?.total ?? "—"} icon={CalendarDays} href="/reception/appointments" hint={formatDate(today)} />
        <KpiCard label="Waiting in queue" value={waiting} icon={Users} href="/reception/queue" hint="Waiting or called" />
        <KpiCard label="In consultation" value={inConsultation} icon={Stethoscope} href="/reception/queue" hint="With a doctor now" />
        <KpiCard label="Completed today" value={completed} icon={CheckCircle2} hint="Visits finished" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Today&apos;s appointments</h2>
              <p className="mt-0.5 text-xs text-slate-500">{user?.branch?.name || "Your branch"} · {formatDate(today)}</p>
            </div>
            <Link href="/reception/appointments" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <QueryState
            isLoading={appointmentsQuery.isLoading}
            error={appointmentsQuery.error}
            onRetry={() => appointmentsQuery.refetch()}
            skeleton={<div className="h-52 animate-pulse rounded-xl bg-slate-50 m-5" />}
          >
            {appointments.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500">No appointments scheduled for today.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {appointments.map((appointment) => (
                  <div key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-10 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                        <span className="text-[11px] font-bold">{formatTime(appointment.startsAt)}</span>
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-slate-900">{appointment.patient?.user?.fullName || "Patient"}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {appointment.doctor?.user?.fullName ? `Dr. ${appointment.doctor.user.fullName}` : "Doctor"} · {appointment.appointmentCode}
                        </p>
                      </div>
                    </div>
                    <StatusBadge status={appointment.status} />
                  </div>
                ))}
              </div>
            )}
          </QueryState>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Live queue</h2>
              <p className="mt-0.5 text-xs text-slate-500">Currently waiting or being served</p>
            </div>
            <Link href="/reception/queue" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
              Open <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {queue.filter((e) => ["WAITING", "CALLED", "IN_CONSULTATION"].includes(e.status)).length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">Queue is clear right now.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {queue
                .filter((e) => ["WAITING", "CALLED", "IN_CONSULTATION"].includes(e.status))
                .slice(0, 6)
                .map((entry) => (
                  <div key={entry.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-xs font-bold text-slate-700">
                      #{entry.queueNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900">{entry.patient?.user?.fullName || "Patient"}</p>
                      <p className="truncate text-[11px] text-slate-500">
                        {entry.doctor?.user?.fullName ? `Dr. ${entry.doctor.user.fullName}` : "Doctor"}
                      </p>
                    </div>
                    <StatusBadge status={entry.status} />
                  </div>
                ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Quick actions</h2>
        <QuickLinks links={links} />
      </div>
    </div>
  );
}

/* --------------------------------- Lab home -------------------------------- */

function LabHome({ role, links }: { role: "LAB_TECHNICIAN" | "LAB_REVIEWER"; links: QuickLink[] }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const firstName = (user?.fullName || "").split(" ")[0] || "there";
  const isTech = role === "LAB_TECHNICIAN";

  const ordersQuery = useQuery({
    queryKey: ["lab-orders", "home", role],
    queryFn: () => apiFetch<DiagnosticOrder[]>("/diagnostic-orders", { query: { limit: 6 } }),
    refetchInterval: 30_000,
  });
  const pendingReportsQuery = useQuery({
    queryKey: ["lab-reports", "home", "pending"],
    queryFn: () => apiFetch<MedicalReport[]>("/reports", { query: { status: "UNDER_REVIEW", limit: 6 } }),
    refetchInterval: 30_000,
  });
  const approvedCountQuery = useQuery({
    queryKey: ["lab-reports", "home", "approved-total"],
    queryFn: () => apiFetch<MedicalReport[]>("/reports", { query: { status: "APPROVED", limit: 1 } }),
    refetchInterval: 60_000,
  });
  const publishedCountQuery = useQuery({
    queryKey: ["lab-reports", "home", "published-total"],
    queryFn: () => apiFetch<MedicalReport[]>("/reports", { query: { status: "PUBLISHED", limit: 1 } }),
    refetchInterval: 60_000,
  });

  useSocketEvents(
    useMemo(
      () => ({
        "lab:order:updated": () => queryClient.invalidateQueries({ queryKey: ["lab-orders"] }),
        "lab:order:created": () => queryClient.invalidateQueries({ queryKey: ["lab-orders"] }),
        "lab:report:updated": () => {
          queryClient.invalidateQueries({ queryKey: ["lab-reports"] });
          queryClient.invalidateQueries({ queryKey: ["lab-orders"] });
        },
      }),
      [queryClient]
    )
  );

  const orders = ordersQuery.data?.data || [];
  const pendingReports = pendingReportsQuery.data?.data || [];
  const sampleStage = orders.filter((o) => ["AUTHORIZED", "SAMPLE_COLLECTED", "PROCESSING", "RESULT_ENTERED"].includes(o.status)).length;

  return (
    <div>
      <WelcomeBanner
        greeting={greeting()}
        firstName={firstName}
        role={role}
        actions={
          <Link
            href={isTech ? "/lab-technician/orders" : "/lab-reviewer/review"}
            className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}
          >
            {isTech ? (
              <>
                <Microscope /> Open worklist
              </>
            ) : (
              <>
                <FileText /> Open review queue
              </>
            )}
          </Link>
        }
      />

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label={isTech ? "Orders in lab" : "Reports under review"}
          value={isTech ? sampleStage : pendingReportsQuery.data?.meta?.total ?? pendingReports.length}
          icon={isTech ? Microscope : FileText}
          hint={isTech ? "Awaiting samples, results or report" : "Waiting for your decision"}
          href={isTech ? "/lab-technician/orders" : "/lab-reviewer/review"}
        />
        <KpiCard label="Recent orders" value={ordersQuery.data?.meta?.total ?? orders.length} icon={FlaskConical} hint="All statuses" href={isTech ? "/lab-technician/orders" : "/lab-reviewer/orders"} />
        <KpiCard label="Approved reports" value={approvedCountQuery.data?.meta?.total ?? "—"} icon={CheckCircle2} hint="Ready to publish" href={isTech ? "/lab-technician/reports" : "/lab-reviewer/review"} />
        <KpiCard label="Published reports" value={publishedCountQuery.data?.meta?.total ?? "—"} icon={ShieldCheck} hint="Released to patients" href={isTech ? "/lab-technician/reports" : "/lab-reviewer/orders"} />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">{isTech ? "Latest diagnostic orders" : "Orders pipeline"}</h2>
              <p className="mt-0.5 text-xs text-slate-500">{user?.branch?.name || "Your branch"} · newest first</p>
            </div>
            <Link href={isTech ? "/lab-technician/orders" : "/lab-reviewer/orders"} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <QueryState
            isLoading={ordersQuery.isLoading}
            error={ordersQuery.error}
            onRetry={() => ordersQuery.refetch()}
            skeleton={<div className="m-5 h-52 animate-pulse rounded-xl bg-slate-50" />}
          >
            {orders.length === 0 ? (
              <p className="px-5 py-10 text-center text-xs text-slate-500">No diagnostic orders yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <div key={order.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">
                        <span className="font-mono text-teal-700">{order.orderCode}</span> · {order.patient?.user?.fullName || "Patient"}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">
                        {order.items.map((item) => item.test?.name).join(", ") || "Tests"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-[11px] text-slate-400">{timeAgo(order.createdAt)}</span>
                      <StatusBadge status={order.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </QueryState>
        </Card>

        <Card>
          <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Reports under review</h2>
              <p className="mt-0.5 text-xs text-slate-500">Submitted by the laboratory bench</p>
            </div>
            <Link href={isTech ? "/lab-technician/reports" : "/lab-reviewer/review"} className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
              Open <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {pendingReports.length === 0 ? (
            <p className="px-5 py-10 text-center text-xs text-slate-500">No reports waiting for review.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {pendingReports.map((report) => (
                <div key={report.id} className="flex items-center gap-3 px-5 py-3">
                  <Avatar src={report.patient?.user?.avatar} name={report.patient?.user?.fullName} size={32} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-slate-900">{report.patient?.user?.fullName || "Patient"}</p>
                    <p className="truncate text-[11px] text-slate-500">
                      <span className="font-mono">{report.reportCode}</span> · {timeAgo(report.createdAt)}
                    </p>
                  </div>
                  <StatusBadge status={report.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="mt-8">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">Quick actions</h2>
        <QuickLinks links={links} />
      </div>
    </div>
  );
}

/* -------------------------------- Patient home ----------------------------- */

function PatientHome() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const today = todayStr();
  const firstName = (user?.fullName || "").split(" ")[0] || "there";

  const appointmentsQuery = useQuery({
    queryKey: ["appointments", "home", "upcoming"],
    queryFn: () => apiFetch<Appointment[]>("/appointments", { query: { status: "PENDING,CONFIRMED,CHECKED_IN,WAITING,IN_CONSULTATION", limit: 5 } }),
    refetchInterval: 30_000,
  });
  const queueQuery = useQuery({
    queryKey: ["queue", "my"],
    queryFn: () => apiFetch<QueueEntry[]>("/queue/my"),
    refetchInterval: 15_000,
  });
  const reportsQuery = useQuery({
    queryKey: ["lab-reports", "home", "patient"],
    queryFn: () => apiFetch<MedicalReport[]>("/reports", { query: { status: "PUBLISHED", limit: 3 } }),
  });
  const invoicesQuery = useQuery({
    queryKey: ["invoices", "home", "patient"],
    queryFn: () => apiFetch<Invoice[]>("/invoices", { query: { limit: 5 } }),
  });
  const notificationsQuery = useQuery({
    queryKey: ["notifications", "home", "patient"],
    queryFn: () => apiFetch<NotificationItem[]>("/notifications", { query: { limit: 5 } }),
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["queue", "my"] }),
        "appointment:updated": () => queryClient.invalidateQueries({ queryKey: ["appointments"] }),
        "lab:report:updated": () => queryClient.invalidateQueries({ queryKey: ["lab-reports"] }),
        "invoice:updated": () => queryClient.invalidateQueries({ queryKey: ["invoices"] }),
      }),
      [queryClient]
    )
  );

  const upcoming = appointmentsQuery.data?.data || [];
  const next = upcoming[0];
  const activeQueue = (queueQuery.data?.data || []).find((e) => ["WAITING", "CALLED", "IN_CONSULTATION"].includes(e.status));
  const reports = reportsQuery.data?.data || [];
  const invoices = invoicesQuery.data?.data || [];
  const outstanding = invoices.filter((i) => Number(i.balance) > 0 && i.status !== "CANCELLED");
  const unread = Number(notificationsQuery.data?.meta?.unreadCount || 0);

  return (
    <div>
      <WelcomeBanner
        greeting={greeting()}
        firstName={firstName}
        role="PATIENT"
        actions={
          <Link href="/patient/book" className={buttonClasses("outline", "sm", "border-white/20 bg-white/10 text-white hover:border-white/40 hover:bg-white/20 hover:text-white")}>
            <CalendarPlus /> Book appointment
          </Link>
        }
      />

      {activeQueue ? (
        <Link href="/patient/queue" className="mb-6 block">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-teal-50/70 p-4 transition hover:border-teal-300 hover:bg-teal-50">
            <div className="flex items-center gap-3.5">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-600 text-lg font-bold text-white">#{activeQueue.queueNumber}</span>
              <div>
                <p className="text-sm font-semibold text-teal-900">You are in the queue right now</p>
                <p className="mt-0.5 text-xs text-teal-800/80">
                  Token #{activeQueue.queueNumber} · {activeQueue.status.replace(/_/g, " ").toLowerCase()} ·{" "}
                  {activeQueue.doctor?.user?.fullName ? `Dr. ${activeQueue.doctor.user.fullName}` : "Doctor"}
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
              Track live status <ArrowRight className="h-3.5 w-3.5" />
            </span>
          </div>
        </Link>
      ) : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Upcoming appointments" value={appointmentsQuery.data?.meta?.total ?? upcoming.length} icon={CalendarDays} hint={next ? `Next: ${formatDate(next.startsAt)} at ${formatTime(next.startsAt)}` : "Nothing scheduled"} href="/patient/appointments" />
        <KpiCard label="Published lab reports" value={reportsQuery.data?.meta?.total ?? reports.length} icon={FileText} hint="Latest results available" href="/patient/reports" />
        <KpiCard label="Outstanding balance" value={formatMoney(outstanding.reduce((sum, inv) => sum + Number(inv.balance || 0), 0))} icon={ReceiptText} hint={`${outstanding.length} invoice(s) with balance`} href="/patient/invoices" />
        <KpiCard label="Unread notifications" value={unread} icon={Bell} hint="Updates about your care" href="/patient/notifications" />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.35fr_1fr]">
        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Upcoming appointments</h2>
                <p className="mt-0.5 text-xs text-slate-500">Your next visits at CareGuid</p>
              </div>
              <Link href="/patient/appointments" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                View all <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <QueryState
              isLoading={appointmentsQuery.isLoading}
              error={appointmentsQuery.error}
              onRetry={() => appointmentsQuery.refetch()}
              skeleton={<div className="m-5 h-40 animate-pulse rounded-xl bg-slate-50" />}
            >
              {upcoming.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <p className="text-sm font-semibold text-slate-900">No upcoming appointments</p>
                  <p className="mx-auto mt-1 max-w-sm text-xs text-slate-500">
                    Find a doctor across our branches and reserve a slot that fits your schedule.
                  </p>
                  <Link href="/patient/book" className={buttonClasses("primary", "sm", "mt-4")}>
                    <CalendarPlus /> Book appointment
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {upcoming.map((appointment) => (
                    <div key={appointment.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
                      <div className="flex min-w-0 items-center gap-3.5">
                        <div className="flex h-12 w-16 shrink-0 flex-col items-center justify-center rounded-xl bg-teal-50 text-teal-800">
                          <span className="text-[10px] font-semibold tracking-wide uppercase">{formatDate(appointment.startsAt, { month: "short", day: "numeric", year: undefined })}</span>
                          <span className="text-xs font-bold">{formatTime(appointment.startsAt)}</span>
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {appointment.doctor?.user?.fullName ? `Dr. ${appointment.doctor.user.fullName}` : "Doctor"}
                          </p>
                          <p className="truncate text-[11px] text-slate-500">
                            {appointment.doctor?.specialization?.name ? `${appointment.doctor.specialization.name} · ` : ""}
                            {appointment.branch?.name || "Branch"} · {appointment.appointmentCode}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={appointment.status} />
                    </div>
                  ))}
                </div>
              )}
            </QueryState>
          </Card>

          <div>
            <h2 className="mb-3 text-sm font-semibold text-slate-900">Quick actions</h2>
            <QuickLinks links={QUICK_LINKS.PATIENT} />
          </div>
        </div>

        <div className="space-y-5">
          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Latest lab reports</h2>
              <Link href="/patient/reports" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                All reports <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {reports.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">No published reports yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {reports.map((report) => (
                  <div key={report.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-slate-900">{report.summary}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        <span className="font-mono">{report.reportCode}</span> · {formatDate(report.publishedAt || report.createdAt)}
                      </p>
                    </div>
                    <Badge tone="green">Published</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card>
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <h2 className="text-sm font-semibold text-slate-900">Recent invoices</h2>
              <Link href="/patient/invoices" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
                All invoices <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {invoicesQuery.isLoading ? (
              <div className="m-5 h-28 animate-pulse rounded-xl bg-slate-50" />
            ) : invoices.length === 0 ? (
              <p className="px-5 py-8 text-center text-xs text-slate-500">No invoices yet.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {invoices.slice(0, 4).map((invoice) => (
                  <div key={invoice.id} className="flex items-center justify-between gap-3 px-5 py-3">
                    <div className="min-w-0">
                      <p className="font-mono text-xs font-semibold text-teal-700">{invoice.invoiceNumber}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {formatDate(invoice.createdAt)} · {formatMoney(invoice.total)}
                        {Number(invoice.balance) > 0 ? ` · due ${formatMoney(invoice.balance)}` : ""}
                      </p>
                    </div>
                    <StatusBadge status={invoice.status} />
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                <UserRound className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-slate-900">Keep your profile current</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {user?.patient?.patientCode ? `Patient ID ${user.patient.patientCode} · ` : ""}Update contact and emergency details.
                </p>
              </div>
              <Link href="/patient/profile" className={buttonClasses("outline", "sm")}>
                Edit
              </Link>
            </div>
          </Card>
        </div>
      </div>

      <p className="mt-6 text-center text-[11px] text-slate-400">
        Signed in as {user?.email} · Today is {formatDate(today)} ({today})
      </p>
    </div>
  );
}

type Invoice = import("@/types").Invoice;
