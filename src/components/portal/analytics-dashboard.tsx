"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  CalendarClock,
  CircleDollarSign,
  ClipboardList,
  FlaskConical,
  ListOrdered,
  ReceiptText,
  RefreshCw,
  Stethoscope,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Select,
  StatCard,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui-kit";
import { api, apiFetch } from "@/lib/api";
import { formatDate, formatDateTime, formatMoney, formatTime, statusTone, timeAgo, titleCase } from "@/lib/utils";
import { useSocketEvents } from "@/hooks/use-socket";
import { useQueryClient } from "@tanstack/react-query";
import type { AnalyticsSummary, Branch } from "@/types";

const CHART_COLORS = ["#0f766e", "#14b8a6", "#84cc16", "#f59e0b", "#6366f1", "#ec4899", "#0ea5e9"];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e2e8f0",
  boxShadow: "0 12px 30px -18px rgba(15,23,42,0.35)",
  fontSize: 12,
  padding: "8px 12px",
};

const axisProps = {
  tick: { fontSize: 10, fill: "#94a3b8" },
  axisLine: false,
  tickLine: false,
};

export function AnalyticsDashboard({
  showBranchFilter = false,
  title,
  description,
}: {
  showBranchFilter?: boolean;
  title?: string;
  description?: string;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [days, setDays] = useState(14);
  const [branchId, setBranchId] = useState("");

  const role = user?.role || "PATIENT";
  const isDoctor = role === "DOCTOR";

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: showBranchFilter,
  });

  const summaryQuery = useQuery({
    queryKey: ["analytics", "summary", branchId, days],
    queryFn: () => api<AnalyticsSummary>("/analytics/summary", { query: { branchId: branchId || undefined, days } }),
    enabled: Boolean(user),
  });

  useSocketEvents(
    useMemo(
      () => ({
        "queue:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        "invoice:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
        "lab:report:updated": () => queryClient.invalidateQueries({ queryKey: ["analytics"] }),
      }),
      [queryClient]
    )
  );

  const summary = summaryQuery.data;
  const kpis = summary?.kpis;
  const statusData = (summary?.appointmentStatus || []).map((s) => ({ name: titleCase(s.status), value: s.count }));

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{title || "Analytics"}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {description ||
              (summary?.scope.branchName
                ? `Performance overview for ${summary.scope.branchName} branch.`
                : "Live operational and revenue overview across the organization.")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {showBranchFilter ? (
            <Select value={branchId} onChange={(event) => setBranchId(event.target.value)} className="w-44">
              <option value="">All branches</option>
              {(branchesQuery.data?.data || []).map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
          ) : null}
          <Select value={String(days)} onChange={(event) => setDays(Number(event.target.value))} className="w-32">
            <option value="7">Last 7 days</option>
            <option value="14">Last 14 days</option>
            <option value="30">Last 30 days</option>
            <option value="60">Last 60 days</option>
            <option value="90">Last 90 days</option>
          </Select>
          <Button variant="outline" size="md" onClick={() => summaryQuery.refetch()}>
            <RefreshCw /> Refresh
          </Button>
        </div>
      </div>

      <QueryState
        isLoading={summaryQuery.isLoading}
        error={summaryQuery.error}
        onRetry={() => summaryQuery.refetch()}
        skeleton={
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {summary && kpis ? (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {isDoctor ? (
                <>
                  <StatCard label="Today's appointments" value={kpis.todayAppointments} icon={CalendarClock} tone="teal" hint={`${kpis.completedToday} completed today`} />
                  <StatCard label="Upcoming appointments" value={kpis.upcomingAppointments} icon={ClipboardList} tone="blue" hint="Confirmed or pending" />
                  <StatCard label="Patients treated" value={kpis.totalPatients} icon={Users} tone="green" hint="Distinct patients" />
                  <StatCard label="Revenue this month" value={formatMoney(kpis.revenueThisMonth)} icon={Wallet} tone="violet" hint={`${formatMoney(kpis.revenueToday)} today`} />
                </>
              ) : role === "ACCOUNTANT" ? (
                <>
                  <StatCard label="Revenue this month" value={formatMoney(kpis.revenueThisMonth)} icon={CircleDollarSign} tone="teal" hint={`${kpis.paymentsToday} payment${kpis.paymentsToday === 1 ? "" : "s"} today`} />
                  <StatCard label="Revenue today" value={formatMoney(kpis.revenueToday)} icon={Wallet} tone="green" hint={`${formatMoney(kpis.consultationRevenueTotal)} consultation fees`} />
                  <StatCard label="Outstanding balance" value={formatMoney(kpis.outstandingBalance)} icon={ReceiptText} tone="amber" hint={`${kpis.outstandingInvoices} open invoice${kpis.outstandingInvoices === 1 ? "" : "s"}`} />
                  <StatCard label="Total appointments" value={kpis.totalAppointments} icon={CalendarClock} tone="blue" hint={`${kpis.completionRate}% completion rate`} />
                </>
              ) : (
                <>
                  <StatCard label="Revenue this month" value={formatMoney(kpis.revenueThisMonth)} icon={Wallet} tone="teal" hint={`${formatMoney(kpis.revenueToday)} collected today`} />
                  <StatCard label="Today's appointments" value={kpis.todayAppointments} icon={CalendarClock} tone="blue" hint={`${kpis.completedToday} completed · ${kpis.waitingQueue} waiting`} />
                  <StatCard label="Active patients" value={kpis.totalPatients} icon={Users} tone="green" hint={`${kpis.activeDoctors} active doctor${kpis.activeDoctors === 1 ? "" : "s"}`} />
                  <StatCard label="Outstanding balance" value={formatMoney(kpis.outstandingBalance)} icon={ReceiptText} tone="amber" hint={`${kpis.outstandingInvoices} open invoice${kpis.outstandingInvoices === 1 ? "" : "s"}`} />
                </>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <MiniStat icon={TrendingUp} label="Upcoming appointments" value={kpis.upcomingAppointments} tone="text-sky-700" />
              <MiniStat icon={ListOrdered} label="Waiting in queue today" value={kpis.waitingQueue} tone="text-amber-700" />
              <MiniStat icon={FlaskConical} label="Pending lab orders" value={kpis.pendingLabOrders} tone="text-violet-700" />
              <MiniStat icon={BarChart3} label="Reports awaiting review" value={kpis.pendingReports} tone="text-teal-700" />
              {!isDoctor ? (
                <MiniStat icon={Activity} label="Total appointments" value={kpis.totalAppointments} tone="text-teal-700" />
              ) : null}
              {!isDoctor ? (
                <MiniStat icon={Stethoscope} label="Completion rate" value={`${kpis.completionRate}%`} tone="text-emerald-700" />
              ) : null}
              {isDoctor ? (
                <MiniStat icon={CircleDollarSign} label="Consultation revenue (all time)" value={formatMoney(kpis.consultationRevenueTotal)} tone="text-emerald-700" />
              ) : null}
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Appointment activity</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">Daily booked vs completed appointments ({summary.scope.days} days)</p>
                  </div>
                  <Badge tone="teal">{summary.scope.days} days</Badge>
                </CardHeader>
                <CardContent>
                  <div className="h-[260px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={summary.trends} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                        <defs>
                          <linearGradient id="apptFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#14b8a6" stopOpacity={0.35} />
                            <stop offset="100%" stopColor="#14b8a6" stopOpacity={0.02} />
                          </linearGradient>
                          <linearGradient id="completedFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#84cc16" stopOpacity={0.3} />
                            <stop offset="100%" stopColor="#84cc16" stopOpacity={0.02} />
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" vertical={false} />
                        <XAxis dataKey="date" {...axisProps} tickFormatter={(v: string) => formatDate(v, { month: "short", day: "numeric" })} minTickGap={24} />
                        <YAxis {...axisProps} allowDecimals={false} width={34} />
                        <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => formatDate(v as string)} formatter={(value, name) => [String(value), name === "appointments" ? "Booked" : "Completed"]} />
                        <Area type="monotone" dataKey="appointments" stroke="#0d9488" strokeWidth={2.4} fill="url(#apptFill)" activeDot={{ r: 4 }} />
                        <Area type="monotone" dataKey="completed" stroke="#84cc16" strokeWidth={2} fill="url(#completedFill)" activeDot={{ r: 3 }} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Appointment status mix</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">All-time distribution</p>
                  </div>
                </CardHeader>
                <CardContent>
                  {statusData.length ? (
                    <>
                      <div className="h-[190px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={80} paddingAngle={3} strokeWidth={2} stroke="#fff">
                              {statusData.map((entry, index) => (
                                <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [String(value), String(name)]} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      <div className="mt-2 flex flex-wrap justify-center gap-x-3 gap-y-1.5">
                        {statusData.map((entry, index) => (
                          <span key={entry.name} className="inline-flex items-center gap-1.5 text-[11px] text-slate-600">
                            <span className="h-2 w-2 rounded-full" style={{ background: CHART_COLORS[index % CHART_COLORS.length] }} />
                            {entry.name} <span className="font-semibold text-slate-800">{entry.value}</span>
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <EmptyState icon={BarChart3} title="No appointment data yet" description="Status distribution appears once appointments are booked." className="py-8" />
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="grid gap-4 lg:grid-cols-[1.5fr_1fr]">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Revenue trend</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">Completed payments per day (BDT)</p>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={summary.trends} margin={{ top: 10, right: 6, left: -14, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="4 6" stroke="#eef2f1" vertical={false} />
                        <XAxis dataKey="date" {...axisProps} tickFormatter={(v: string) => formatDate(v, { month: "short", day: "numeric" })} minTickGap={24} />
                        <YAxis {...axisProps} width={52} tickFormatter={(v: number) => `${Math.round(v / 1000) > 0 ? `${Math.round(v / 1000)}k` : v}`} />
                        <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => formatDate(v as string)} formatter={(value) => [formatMoney(Number(value)), "Revenue"]} cursor={{ fill: "#f0fdfa" }} />
                        <Bar dataKey="revenue" fill="#0f766e" radius={[6, 6, 0, 0]} barSize={18} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Top doctors</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">By completed consultations</p>
                  </div>
                </CardHeader>
                <CardContent className="p-5 pt-3">
                  {summary.topDoctors.length ? (
                    <div className="space-y-3">
                      {summary.topDoctors.map((doc, index) => (
                        <div key={doc.doctorId} className="flex items-center gap-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[11px] font-bold text-teal-700">{index + 1}</span>
                          <Avatar src={doc.avatar} name={doc.fullName} size={32} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">Dr. {doc.fullName}</p>
                            <p className="truncate text-[11px] text-slate-500">{doc.specialization || "Specialist"}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-xs font-semibold text-slate-800">{doc.completedAppointments} done</p>
                            <p className="text-[10px] text-slate-400">{formatMoney(doc.consultationRevenue)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={Stethoscope} title="No completed consultations yet" className="py-8" />
                  )}
                </CardContent>
              </Card>
            </div>

            {summary.branchPerformance.length ? (
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Branch performance</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">Organization-wide comparison for the current month</p>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <Table>
                    <THead>
                      <TR>
                        <TH>Branch</TH>
                        <TH>Appointments</TH>
                        <TH>Completed</TH>
                        <TH>Revenue (month)</TH>
                        <TH>Outstanding</TH>
                        <TH>Pending labs</TH>
                        <TH>Status</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {summary.branchPerformance.map((b) => (
                        <TR key={b.branchId}>
                          <TD>
                            <p className="font-semibold text-slate-800">{b.name}</p>
                            <p className="text-[11px] text-slate-400">{b.code} · {b.city}</p>
                          </TD>
                          <TD>{b.appointments}</TD>
                          <TD>{b.completed}</TD>
                          <TD className="font-medium text-slate-800">{formatMoney(b.revenueThisMonth)}</TD>
                          <TD>{formatMoney(b.outstanding)}</TD>
                          <TD>{b.pendingLabOrders}</TD>
                          <TD>
                            <Badge tone={b.isActive ? "green" : "slate"} dot>{b.isActive ? "Active" : "Inactive"}</Badge>
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                </CardContent>
              </Card>
            ) : null}

            <div className="grid gap-4 lg:grid-cols-2">
              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>Recent appointments</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">Latest bookings in scope</p>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {summary.recentAppointments.length ? (
                    <div className="divide-y divide-slate-100">
                      {summary.recentAppointments.map((a) => (
                        <div key={a.id} className="flex items-center justify-between gap-3 px-5 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">{a.patientName} <span className="font-normal text-slate-400">with</span> Dr. {a.doctorName}</p>
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              <span className="font-mono">{a.appointmentCode}</span> · {a.branchName} · {formatDate(a.startsAt)} {formatTime(a.startsAt)}
                            </p>
                          </div>
                          <StatusBadge status={a.status} />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={CalendarClock} title="No appointments yet" className="py-8" />
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div>
                    <CardTitle>{summary.recentActivity.length ? "Recent activity" : "Top diagnostic tests"}</CardTitle>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {summary.recentActivity.length ? "Latest audit events in scope" : "Most ordered tests in scope"}
                    </p>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  {summary.recentActivity.length ? (
                    <div className="divide-y divide-slate-100">
                      {summary.recentActivity.map((log) => (
                        <div key={log.id} className="flex items-start justify-between gap-3 px-5 py-3">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-800">{titleCase(log.action)}</p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-500">{log.description}</p>
                            <p className="mt-0.5 text-[10px] text-slate-400">{log.actorName} · {timeAgo(log.createdAt)}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : summary.topTests.length ? (
                    <div className="divide-y divide-slate-100">
                      {summary.topTests.map((t, i) => (
                        <div key={t.testId} className="flex items-center gap-3 px-5 py-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[11px] font-bold text-teal-700">{i + 1}</span>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-slate-800">{t.name}</p>
                            <p className="text-[11px] text-slate-500">{t.code} · {t.timesOrdered} ordered</p>
                          </div>
                          <span className="text-xs font-semibold text-slate-700">{formatMoney(t.revenue)}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <EmptyState icon={FlaskConical} title="No lab activity yet" className="py-8" />
                  )}
                </CardContent>
              </Card>
            </div>

            <p className="text-[11px] text-slate-400">Last updated {formatDateTime(new Date().toISOString())} · Scope: {titleCase(role)}{summary.scope.branchName ? ` · ${summary.scope.branchName}` : ""}</p>
          </>
        ) : null}
      </QueryState>
    </div>
  );
}

function MiniStat({ icon: Icon, label, value, tone }: { icon: typeof Activity; label: string; value: string | number; tone: string }) {
  return (
    <div className="card-surface flex items-center gap-3 p-4">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50">
        <Icon className={`h-4 w-4 ${tone}`} />
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] text-slate-500">{label}</p>
        <p className="text-lg font-semibold tracking-tight text-slate-900">{value}</p>
      </div>
    </div>
  );
}

export function statusToneForChart(status: string) {
  return statusTone(status);
}
