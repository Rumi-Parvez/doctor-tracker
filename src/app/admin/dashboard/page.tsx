"use client";

import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  Activity as ActivityIcon,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock,
  FolderTree,
  HeartPulse,
  Stethoscope,
  TrendingUp,
  UserCog,
  UserPlus,
  Users,
} from "lucide-react";
import {
  ArticleStatusChart,
  PatientsPerDoctorChart,
  RegistrationTrendChart,
  SpecializationDonut,
} from "@/components/charts";
import {
  Avatar,
  Badge,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Select,
  Skeleton,
  StatCard,
} from "@/components/ui-kit";
import { ArticleStatusBadge, RoleBadge } from "@/components/status-badges";
import { useAuth } from "@/components/auth-provider";
import { api, apiFetch } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/utils";
import type {
  Activity,
  AnalyticsAdminOverview,
  Article,
  Doctor,
  RegistrationPoint,
  User,
} from "@/types";

interface RecentPayload {
  recentUsers: User[];
  recentDoctors: Doctor[];
  recentPatients: User[];
  pendingArticles: Article[];
  recentActivities: Activity[];
}

export default function AdminDashboardPage() {
  const { user } = useAuth();
  const [range, setRange] = useState("30d");

  const overviewQuery = useQuery({
    queryKey: ["analytics", "admin", "overview", range],
    queryFn: () => api<AnalyticsAdminOverview>("/analytics/admin/overview", { query: { range } }),
  });

  const registrationsQuery = useQuery({
    queryKey: ["analytics", "admin", "registrations", range],
    queryFn: () => api<RegistrationPoint[]>("/analytics/admin/registrations", { query: { range } }),
  });

  const perDoctorQuery = useQuery({
    queryKey: ["analytics", "admin", "patients-per-doctor"],
    queryFn: () => api<{ doctorId: string; doctorName: string; patientCount: number }[]>("/analytics/admin/patients-per-doctor"),
  });

  const specializationsQuery = useQuery({
    queryKey: ["analytics", "admin", "specializations"],
    queryFn: () => api<{ specialization: string; count: number }[]>("/analytics/admin/specializations"),
  });

  const recentQuery = useQuery({
    queryKey: ["analytics", "admin", "recent"],
    queryFn: () => api<RecentPayload>("/analytics/admin/recent"),
  });

  const overview = overviewQuery.data;
  const recent = recentQuery.data;
  const isLoading = overviewQuery.isLoading;

  const articleChart = overview
    ? [
        { name: "Draft", value: overview.draftArticles, color: "#94a3b8" },
        { name: "Pending", value: overview.pendingArticles, color: "#f59e0b" },
        { name: "Published", value: overview.publishedArticles, color: "#0f766e" },
        { name: "Rejected", value: overview.rejectedArticles, color: "#ef4444" },
        { name: "Unpublished", value: overview.unpublishedArticles, color: "#8b5cf6" },
      ]
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Platform overview"
        title={`Good to see you, ${user?.fullName?.split(" ")[0] || "Admin"}`}
        description="Live platform metrics, moderation queue, and recent care activity — powered by MongoDB aggregation."
        icon={HeartPulse}
        actions={
          <Select value={range} onChange={(event) => setRange(event.target.value)} className="h-10 w-40">
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="1y">Last 12 months</option>
          </Select>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !overview ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[104px] w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Total doctors" value={overview.totalDoctors} icon={Stethoscope} tone="teal" hint={`${overview.newDoctorsInRange} joined in range`} />
            <StatCard label="Total patients" value={overview.totalPatients} icon={Users} tone="green" hint={`${overview.newPatientsInRange} joined in range`} />
            <StatCard label="Pending review" value={overview.pendingArticles} icon={Clock} tone="amber" hint="Articles awaiting moderation" />
            <StatCard label="Care connections" value={overview.totalFollows} icon={HeartPulse} tone="blue" hint="Patient → doctor follows" />
          </>
        )}
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !overview ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[80px] w-full rounded-2xl" />)
        ) : (
          <>
            <div className="card-surface flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700"><CheckCircle2 className="h-5 w-5" /></span>
              <div><p className="text-lg font-semibold text-slate-900">{overview.activeUsers}</p><p className="text-[11px] text-slate-500">Active accounts</p></div>
            </div>
            <div className="card-surface flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700"><BookOpen className="h-5 w-5" /></span>
              <div><p className="text-lg font-semibold text-slate-900">{overview.publishedArticles}</p><p className="text-[11px] text-slate-500">Published articles</p></div>
            </div>
            <div className="card-surface flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700"><FolderTree className="h-5 w-5" /></span>
              <div><p className="text-lg font-semibold text-slate-900">{overview.totalCategories}</p><p className="text-[11px] text-slate-500">Article categories</p></div>
            </div>
            <div className="card-surface flex items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-rose-50 text-rose-700"><UserCog className="h-5 w-5" /></span>
              <div><p className="text-lg font-semibold text-slate-900">{overview.suspendedUsers}</p><p className="text-[11px] text-slate-500">Suspended accounts</p></div>
            </div>
          </>
        )}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Registration trend</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Doctors and patients joining over time</p>
            </div>
            <Badge tone="teal" dot>{range}</Badge>
          </CardHeader>
          <CardContent>
            {registrationsQuery.isLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <RegistrationTrendChart data={registrationsQuery.data || []} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Specializations</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Doctor coverage by specialty</p>
            </div>
          </CardHeader>
          <CardContent>
            {specializationsQuery.isLoading ? (
              <Skeleton className="h-[240px] w-full" />
            ) : (
              <SpecializationDonut data={specializationsQuery.data || []} />
            )}
            <div className="mt-2 space-y-1.5">
              {(specializationsQuery.data || []).slice(0, 4).map((item, index) => (
                <div key={item.specialization} className="flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <span className="h-2 w-2 rounded-full" style={{ background: ["#0f766e", "#14b8a6", "#84cc16", "#f59e0b", "#6366f1"][index % 5] }} />
                    {item.specialization}
                  </span>
                  <span className="font-semibold text-slate-700">{item.count}</span>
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
              <CardTitle>Patients per doctor</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Top 10 clinicians by assigned caseload</p>
            </div>
            <Link href="/admin/doctors" className="text-xs font-semibold text-teal-700 hover:text-teal-900">View doctors</Link>
          </CardHeader>
          <CardContent>
            {perDoctorQuery.isLoading ? (
              <Skeleton className="h-[260px] w-full" />
            ) : (
              <PatientsPerDoctorChart data={perDoctorQuery.data || []} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Article pipeline</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Moderation status breakdown</p>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? <Skeleton className="h-[250px] w-full" /> : <ArticleStatusChart data={articleChart} />}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Moderation queue</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Articles waiting for approval</p>
            </div>
            <Link href="/admin/articles" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Open articles</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {recentQuery.isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
              </div>
            ) : recent?.pendingArticles?.length ? (
              <div className="space-y-2">
                {recent.pendingArticles.map((article) => {
                  const author = typeof article.authorId === "object" ? article.authorId : undefined;
                  return (
                    <div key={article._id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{article.title}</p>
                        <p className="mt-0.5 truncate text-[11px] text-slate-500">
                          {author?.fullName || "Doctor"} · submitted {timeAgo(article.submittedAt)}
                        </p>
                      </div>
                      <ArticleStatusBadge status={article.status} />
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={CheckCircle2} title="Queue is clear" description="No articles are waiting for review." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Recent activity</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Platform audit trail</p>
            </div>
            <Link href="/admin/activities" className="text-xs font-semibold text-teal-700 hover:text-teal-900">All</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {recentQuery.isLoading ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}
              </div>
            ) : recent?.recentActivities?.length ? (
              <div className="space-y-3">
                {recent.recentActivities.slice(0, 6).map((activity) => {
                  const actor = typeof activity.actorId === "object" ? activity.actorId : undefined;
                  return (
                    <div key={activity._id} className="flex gap-2.5">
                      <Avatar src={actor?.avatar} name={actor?.fullName} size={28} />
                      <div className="min-w-0">
                        <p className="line-clamp-2 text-[11px] leading-snug text-slate-600">{activity.description}</p>
                        <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(activity.createdAt)}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon={ActivityIcon} title="No activity yet" />
            )}
          </CardContent>
        </Card>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Newest accounts</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Latest registrations across all roles</p>
            </div>
            <Link href="/admin/users" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Manage</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {recentQuery.isLoading ? (
              <div className="space-y-2">{Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : (
              <div className="space-y-2">
                {(recent?.recentUsers || []).map((account) => (
                  <div key={account._id} className="flex items-center gap-3 rounded-xl border border-slate-100 p-2.5">
                    <Avatar src={account.avatar} name={account.fullName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{account.fullName}</p>
                      <p className="truncate text-[10px] text-slate-400">{account.email}</p>
                    </div>
                    <RoleBadge role={account.role} />
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Quick actions</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Common administrator tasks</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="grid gap-2 sm:grid-cols-2">
              {[
                { href: "/admin/doctors", label: "Add a doctor", icon: Stethoscope, tone: "bg-teal-50 text-teal-700" },
                { href: "/admin/patients", label: "Add a patient", icon: UserPlus, tone: "bg-emerald-50 text-emerald-700" },
                { href: "/admin/articles", label: "Review articles", icon: BookOpen, tone: "bg-amber-50 text-amber-700" },
                { href: "/admin/categories", label: "Manage categories", icon: FolderTree, tone: "bg-sky-50 text-sky-700" },
                { href: "/admin/users", label: "Manage accounts", icon: UserCog, tone: "bg-violet-50 text-violet-700" },
                { href: "/admin/activities", label: "Audit activity", icon: TrendingUp, tone: "bg-rose-50 text-rose-700" },
              ].map((action) => (
                <Link
                  key={action.href}
                  href={action.href}
                  className="group flex items-center gap-2.5 rounded-xl border border-slate-100 p-3 transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-teal-50/30"
                >
                  <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${action.tone}`}>
                    <action.icon className="h-4 w-4" />
                  </span>
                  <span className="flex-1 text-xs font-semibold text-slate-700">{action.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 text-slate-300 transition group-hover:text-teal-600" />
                </Link>
              ))}
            </div>
            <div className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
              Data refreshed {formatDate(new Date())}. All metrics are computed live from the database — no cached demo numbers.
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
