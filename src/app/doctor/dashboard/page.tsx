"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Heart,
  History,
  Stethoscope,
  TrendingUp,
  Users,
} from "lucide-react";
import { CareStatusDonut, PatientTrendChart } from "@/components/charts";
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
} from "@/components/ui-kit";
import { ArticleStatusBadge, CareStatusBadge } from "@/components/status-badges";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/utils";
import type { DoctorOverview } from "@/types";

const careColors: Record<string, string> = {
  active: "#0f766e",
  follow_up_required: "#f59e0b",
  completed: "#0ea5e9",
  archived: "#94a3b8",
};

export default function DoctorDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", "doctor", "overview"],
    queryFn: () => api<DoctorOverview>("/analytics/doctor/overview"),
  });

  const careChart = data
    ? Object.entries(data.careStatus).map(([name, value]) => ({
        name: name.replace(/_/g, " "),
        value,
        color: careColors[name] || "#94a3b8",
      }))
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Doctor workspace"
        title={`Welcome, ${user?.fullName || "Doctor"}`}
        description="Your assigned patients, care follow-ups, and article performance at a glance."
        icon={Stethoscope}
        actions={
          <Link href="/doctor/articles" className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-teal-800">
            <BookOpen className="h-4 w-4" /> Write an article
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !data ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[104px] w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Assigned patients" value={data.totalAssignedPatients} icon={Users} tone="teal" hint={`${data.activePatients} currently active`} />
            <StatCard label="Follow-ups due" value={data.followUpRequired} icon={AlertTriangle} tone="amber" hint="Patients needing attention" />
            <StatCard label="Published articles" value={data.totalPublishedArticles} icon={BookOpen} tone="green" hint={`${data.articleStats.pending || 0} awaiting review`} />
            <StatCard label="Followers" value={data.totalFollowers} icon={Heart} tone="rose" hint="Patients following your guidance" />
          </>
        )}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Patient assignment trend</CardTitle>
              <p className="mt-1 text-xs text-slate-500">New patients assigned to you over the last 6 months</p>
            </div>
            <Badge tone="teal" dot>6 months</Badge>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-[250px] w-full" /> : <PatientTrendChart data={data?.patientTrend || []} />}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Care status mix</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Across your assigned caseload</p>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-[240px] w-full" /> : <CareStatusDonut data={careChart} />}
            <div className="mt-2 grid grid-cols-2 gap-1.5">
              {careChart.map((item) => (
                <div key={item.name} className="flex items-center gap-1.5 text-[10px] text-slate-500">
                  <span className="h-2 w-2 rounded-full" style={{ background: item.color }} />
                  <span className="capitalize">{item.name}</span>
                  <span className="ml-auto font-semibold text-slate-700">{item.value}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Follow-ups needing attention</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Patients currently marked as follow-up required</p>
            </div>
            <Link href="/doctor/patients?careStatus=follow_up_required" className="text-xs font-semibold text-teal-700 hover:text-teal-900">View all</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>
            ) : data?.followUpPatients?.length ? (
              <div className="space-y-2">
                {data.followUpPatients.map((patient) => (
                  <Link
                    key={patient._id}
                    href={`/doctor/patients/${patient._id}`}
                    className="flex items-center gap-3 rounded-xl border border-amber-100 bg-amber-50/40 p-3 transition hover:border-amber-200 hover:bg-amber-50"
                  >
                    <Avatar src={patient.avatar} name={patient.fullName} size={34} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{patient.fullName}</p>
                      <p className="truncate text-[11px] text-slate-500">Updated {timeAgo(patient.updatedAt)}</p>
                    </div>
                    <CareStatusBadge status={patient.patientProfile?.careStatus} />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={CheckCircle2} title="No follow-ups due" description="All assigned patients are up to date." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent care updates</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Latest status changes</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
            ) : data?.recentHistory?.length ? (
              <div className="space-y-3">
                {data.recentHistory.map((entry) => {
                  const patient = typeof entry.patientId === "object" ? entry.patientId : undefined;
                  return (
                    <div key={entry._id} className="flex gap-2.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                        <History className="h-3 w-3" />
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[11px] font-semibold text-slate-700">{patient?.fullName || "Patient"}</p>
                        <p className="text-[10px] text-slate-500">
                          {entry.oldStatus.replace(/_/g, " ")} → {entry.newStatus.replace(/_/g, " ")}
                        </p>
                        <p className="text-[10px] text-slate-400">{timeAgo(entry.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={History} title="No updates yet" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent patients</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Your most recently updated records</p>
            </div>
            <Link href="/doctor/patients" className="text-xs font-semibold text-teal-700 hover:text-teal-900">All patients</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : data?.recentPatients?.length ? (
              <div className="space-y-2">
                {data.recentPatients.map((patient) => (
                  <Link key={patient._id} href={`/doctor/patients/${patient._id}`} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-teal-200 hover:bg-teal-50/30">
                    <Avatar src={patient.avatar} name={patient.fullName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{patient.fullName}</p>
                      <p className="truncate text-[10px] text-slate-400">{patient.email}</p>
                    </div>
                    <CareStatusBadge status={patient.patientProfile?.careStatus} />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={Users} title="No patients assigned" description="The administrator will assign patients to you." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>My recent articles</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Drafts, submissions, and published pieces</p>
            </div>
            <Link href="/doctor/articles" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Manage</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}</div>
            ) : data?.recentArticles?.length ? (
              <div className="space-y-2">
                {data.recentArticles.map((article) => (
                  <div key={article._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800">{article.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {formatDate(article.publishedAt || article.createdAt)} · {article.views} views
                      </p>
                    </div>
                    <ArticleStatusBadge status={article.status} />
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={BookOpen}
                title="No articles yet"
                description="Share your expertise with a reviewed article."
                action={<Link href="/doctor/articles" className="text-sm font-semibold text-teal-700 hover:text-teal-900">Write your first article</Link>}
              />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
        <div className="flex items-center gap-2 text-xs text-teal-900/80">
          <CalendarClock className="h-4 w-4 text-teal-700" />
          Review your follow-up list each morning to keep care statuses accurate.
        </div>
        <Link href="/doctor/patients?careStatus=follow_up_required" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
          Open follow-up list <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </div>
  );
}
