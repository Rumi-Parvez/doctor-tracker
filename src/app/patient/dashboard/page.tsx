"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  BookOpen,
  CalendarDays,
  Heart,
  HeartPulse,
  History,
  Search,
  Sparkles,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  Avatar,
  Badge,
  buttonClasses,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  PageHeader,
  Skeleton,
  StatCard,
} from "@/components/ui-kit";
import { ArticleCard } from "@/components/article-card";
import { DoctorCard } from "@/components/doctor-card";
import { CareStatusBadge } from "@/components/status-badges";
import { useAuth } from "@/components/auth-provider";
import { api } from "@/lib/api";
import { formatDate, timeAgo, titleCase } from "@/lib/utils";
import type { PatientOverview } from "@/types";

export default function PatientDashboardPage() {
  const { user } = useAuth();
  const { data, isLoading } = useQuery({
    queryKey: ["analytics", "patient", "overview"],
    queryFn: () => api<PatientOverview>("/analytics/patient/overview"),
  });

  const assignedDoctors = data?.assignedDoctors || [];
  const following = data?.following || [];
  const followingArticles = data?.followingArticles || [];
  const recommended = data?.recommendedDoctors || [];
  const latest = data?.latestArticles || [];
  const history = data?.careHistory || [];

  return (
    <div>
      <PageHeader
        eyebrow="Patient workspace"
        title={`Hello, ${user?.fullName?.split(" ")[0] || "there"}`}
        description="Your care team, the doctors you follow, and reviewed health reading — all in one place."
        icon={HeartPulse}
        actions={
          <Link href="/patient/doctors" className={buttonClasses("primary", "md")}>
            <Search /> Find a doctor
          </Link>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {isLoading || !data ? (
          Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-[104px] w-full rounded-2xl" />)
        ) : (
          <>
            <StatCard label="Care status" value={titleCase(data.careStatus)} icon={HeartPulse} tone="teal" hint="Updated by your care team" />
            <StatCard label="Assigned doctors" value={assignedDoctors.length} icon={Stethoscope} tone="green" hint="Your clinical care team" />
            <StatCard label="Following" value={data.followingCount} icon={Heart} tone="rose" hint="Doctors in your feed" />
            <StatCard label="Care updates" value={history.length} icon={History} tone="blue" hint="Status changes on record" />
          </>
        )}
      </div>

      <div className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Your care team</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Doctors assigned to you by the clinic administrator</p>
            </div>
            <Badge tone="teal">{assignedDoctors.length}</Badge>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 2 }).map((_, index) => <Skeleton key={index} className="h-20 w-full" />)}</div>
            ) : assignedDoctors.length ? (
              <div className="space-y-2">
                {assignedDoctors.map((doctor) => (
                  <Link
                    key={doctor._id}
                    href={`/doctors/${doctor._id}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 p-3 transition hover:border-teal-200 hover:bg-teal-50/30"
                  >
                    <Avatar src={doctor.avatar} name={doctor.fullName} size={44} ring />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">{doctor.fullName}</p>
                      <p className="truncate text-[11px] text-teal-700">{doctor.doctorProfile?.specialization}</p>
                      <p className="truncate text-[10px] text-slate-400">{doctor.doctorProfile?.hospital}</p>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-slate-300" />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState
                icon={Stethoscope}
                title="No doctor assigned yet"
                description="An administrator will assign your care team. You can still explore and follow doctors."
                action={<Link href="/patient/doctors" className={buttonClasses("outline", "sm")}>Browse doctors</Link>}
              />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Care timeline</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Your recent status updates</p>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-3">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-10 w-full" />)}</div>
            ) : history.length ? (
              <div className="relative space-y-3 before:absolute before:top-2 before:bottom-2 before:left-[11px] before:w-px before:bg-slate-200">
                {history.map((entry) => (
                  <div key={entry._id} className="relative flex gap-2.5 pl-0.5">
                    <span className="relative z-10 mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-50 ring-1 ring-teal-100">
                      <span className="h-1.5 w-1.5 rounded-full bg-teal-500" />
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CareStatusBadge status={entry.newStatus} />
                      </div>
                      {entry.note ? <p className="mt-1 text-[10px] text-slate-500">{entry.note}</p> : null}
                      <p className="mt-0.5 text-[10px] text-slate-400">{timeAgo(entry.createdAt)}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState icon={History} title="No updates yet" />
            )}
          </CardContent>
        </Card>
      </div>

      {followingArticles.length ? (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">From doctors you follow</h2>
              <p className="text-xs text-slate-500">The latest published guidance from your feed</p>
            </div>
            <Link href="/patient/following" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Manage following</Link>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {followingArticles.slice(0, 3).map((article) => <ArticleCard key={article._id} article={article} compact />)}
          </div>
        </section>
      ) : null}

      <div className="mt-6 grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Doctors you follow</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Following never grants access to your private records</p>
            </div>
            <Link href="/patient/following" className="text-xs font-semibold text-teal-700 hover:text-teal-900">All</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : following.length ? (
              <div className="space-y-2">
                {following.slice(0, 5).map((doctor) => (
                  <Link key={doctor._id} href={`/doctors/${doctor._id}`} className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 transition hover:border-teal-200 hover:bg-teal-50/30">
                    <Avatar src={doctor.avatar} name={doctor.fullName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{doctor.fullName}</p>
                      <p className="truncate text-[10px] text-slate-400">{doctor.doctorProfile?.specialization}</p>
                    </div>
                    <Heart className="h-3.5 w-3.5 fill-rose-500 text-rose-500" />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={Heart} title="Not following anyone yet" description="Follow doctors to build your personal article feed." />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div>
              <CardTitle>Discover new doctors</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Specialists you might want to follow</p>
            </div>
            <Link href="/patient/doctors" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Browse</Link>
          </CardHeader>
          <CardContent className="pt-4">
            {isLoading ? (
              <div className="space-y-2">{Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-12 w-full" />)}</div>
            ) : recommended.length ? (
              <div className="space-y-2">
                {recommended.slice(0, 4).map((doctor) => (
                  <Link key={doctor._id} href={`/doctors/${doctor._id}`} className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 transition hover:border-teal-200 hover:bg-teal-50/30">
                    <Avatar src={doctor.avatar} name={doctor.fullName} size={32} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-800">{doctor.fullName}</p>
                      <p className="truncate text-[10px] text-slate-400">{doctor.doctorProfile?.specialization}</p>
                    </div>
                    <Sparkles className="h-3.5 w-3.5 text-lime-500" />
                  </Link>
                ))}
              </div>
            ) : (
              <EmptyState icon={Sparkles} title="No suggestions right now" />
            )}
          </CardContent>
        </Card>
      </div>

      <section className="mt-6">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Latest health reading</h2>
            <p className="text-xs text-slate-500">Reviewed articles from across the platform</p>
          </div>
          <Link href="/patient/articles" className="text-xs font-semibold text-teal-700 hover:text-teal-900">Open library</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {isLoading
            ? Array.from({ length: 3 }).map((_, index) => <Skeleton key={index} className="h-72 w-full rounded-2xl" />)
            : latest.slice(0, 3).map((article) => <ArticleCard key={article._id} article={article} compact />)}
        </div>
      </section>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
        <div className="flex items-center gap-2 text-xs text-teal-900/80">
          <CalendarDays className="h-4 w-4 text-teal-700" />
          Your record was last updated {formatDate(user?.updatedAt)}. Contact the clinic if anything looks out of date.
        </div>
        <Link href="/patient/profile" className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-900">
          <UserRound className="h-3.5 w-3.5" /> Update my profile
        </Link>
      </div>
    </div>
  );
}
