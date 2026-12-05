"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { BiSolidBadgeCheck } from "react-icons/bi";

import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarCheck,
  CheckCircle2,
  GraduationCap,
  Heart,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { ArticleCard } from "@/components/article-card";
import { FollowButton } from "@/components/follow-button";
import { Avatar, Badge, buttonClasses, Card, EmptyState, Skeleton } from "@/components/ui-kit";
import { useAuth } from "@/components/auth-provider";
import { api, apiFetch } from "@/lib/api";
import type { Article, Doctor } from "@/types";

export default function DoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { user } = useAuth();

  const { data: doctor, isLoading, isError } = useQuery({
    queryKey: ["doctor", id],
    queryFn: () => api<Doctor>(`/doctors/${id}`),
    enabled: Boolean(id),
  });

  const { data: articleResponse, isLoading: articlesLoading } = useQuery({
    queryKey: ["doctor-articles", id],
    queryFn: () => apiFetch<Article[]>(`/doctors/${id}/articles`, { query: { limit: 6 } }),
    enabled: Boolean(id),
  });

  const articles = articleResponse?.data || [];
  const isSelf = user?.role === "doctor" && user._id === id;

  return (
    <div className="min-h-screen bg-[#f7fbfa]">
      <PublicNavbar />

      <div className="page-shell py-6">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all doctors
        </Link>

        {isLoading ? (
          <div className="mt-6 grid gap-5 lg:grid-cols-[1fr_340px]">
            <div className="card-surface p-6">
              <div className="flex gap-4">
                <Skeleton className="h-28 w-28 rounded-full" />
                <div className="flex-1 space-y-3">
                  <Skeleton className="h-7 w-1/2" />
                  <Skeleton className="h-4 w-1/3" />
                  <Skeleton className="h-3 w-2/3" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
              <Skeleton className="mt-6 h-24 w-full" />
            </div>
            <Skeleton className="h-72 w-full rounded-2xl" />
          </div>
        ) : isError || !doctor ? (
          <div className="card-surface mt-6">
            <EmptyState
              icon={Stethoscope}
              title="Doctor not found"
              description="This profile may have been archived or is no longer available."
              action={<Link href="/doctors" className={buttonClasses("primary", "md")}>Browse doctors</Link>}
            />
          </div>
        ) : (
          <>
            <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_340px]">
              <div className="min-w-0 space-y-5">
                <Card className="relative overflow-hidden">
                  <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-r from-teal-600 via-teal-500 to-emerald-400" />
                  <div className="dot-grid absolute inset-x-0 top-0 h-24 opacity-20" />
                  <div className="relative p-6 pt-12 sm:p-7 sm:pt-14">
                    <div className="flex flex-col gap-5 sm:flex-row sm:items-end">
                      <Avatar src={doctor.avatar} name={doctor.fullName} size={104} className="ring-4 ring-white shadow-xl" />
                      <div className="min-w-0 flex-1 pb-1">
                        <div className="flex flex-wrap  items-center gap-2">
                          <h1 className="text-2xl font-semibold md:mt-20 tracking-tight text-slate-900 sm:text-3xl">{doctor.fullName}</h1>
                          <BiSolidBadgeCheck className="text-green-600 text-xl font-semibold md:mt-20 tracking-tight  sm:text-2xl" />

                        </div>
                        <p className="mt-1 text-sm font-semibold text-teal-700">{doctor.doctorProfile?.specialization || "General Medicine"}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Building2 className="h-3.5 w-3.5" />{doctor.doctorProfile?.hospital || "Independent practice"}</span>
                          <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />San Francisco, CA</span>
                          <span className="flex items-center gap-1"><CalendarCheck className="h-3.5 w-3.5" />{doctor.doctorProfile?.experienceYears || 0} years experience</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid grid-cols-3 gap-2 border-t border-slate-100 pt-5 sm:gap-3">
                      <div className="rounded-xl bg-teal-50/60 p-2 text-center sm:p-3">
                        <p className="text-lg font-semibold text-slate-900 sm:text-xl">{doctor.stats?.patientCount ?? doctor.patientCount ?? 0}</p>
                        <p className="text-[10px] text-slate-500">Assigned patients</p>
                      </div>
                      <div className="rounded-xl bg-lime-50/70 p-2 text-center sm:p-3">
                        <p className="text-lg font-semibold text-slate-900 sm:text-xl">{doctor.stats?.followerCount ?? doctor.followerCount ?? 0}</p>
                        <p className="text-[10px] text-slate-500">Followers</p>
                      </div>
                      <div className="rounded-xl bg-sky-50/70 p-2 text-center sm:p-3">
                        <p className="text-lg font-semibold text-slate-900 sm:text-xl">{doctor.stats?.publishedArticles ?? 0}</p>
                        <p className="text-[10px] text-slate-500">Published articles</p>
                      </div>
                    </div>

                    <div className="mt-6">
                      <h2 className="text-sm font-semibold text-slate-900">About</h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {doctor.doctorProfile?.bio || "This doctor has not added a biography yet. You can still view their published health education below."}
                      </p>
                    </div>

                    <div className="mt-6 grid gap-3 sm:grid-cols-2">
                      {[
                        { icon: GraduationCap, label: "Qualification", value: doctor.doctorProfile?.qualification || "Not provided" },
                        { icon: Building2, label: "Hospital", value: doctor.doctorProfile?.hospital || "Independent practice" },
                        { icon: Phone, label: "Clinic phone", value: doctor.phone || "Available on request" },
                        { icon: Mail, label: "Contact", value: doctor.email },
                      ].map((item) => (
                        <div key={item.label} className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal-600 ring-1 ring-slate-100">
                            <item.icon className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">{item.label}</p>
                            <p className="mt-0.5 truncate text-xs font-semibold text-slate-700">{item.value}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </Card>

                <div>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-lg font-semibold text-slate-900">
                      <BookOpen className="h-4 w-4 text-teal-600" /> Published articles
                    </h2>
                    <Badge tone="slate">{articles.length}</Badge>
                  </div>
                  {articlesLoading ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <Skeleton className="h-72 w-full rounded-2xl" />
                      <Skeleton className="h-72 w-full rounded-2xl" />
                    </div>
                  ) : articles.length ? (
                    <div className="grid gap-4 sm:grid-cols-2">
                      {articles.map((article) => (
                        <ArticleCard key={article._id} article={article} compact />
                      ))}
                    </div>
                  ) : (
                    <Card>
                      <EmptyState
                        icon={BookOpen}
                        title="No published articles yet"
                        description="This doctor has not published any health education articles."
                      />
                    </Card>
                  )}
                </div>
              </div>

              <aside className="min-w-0 space-y-4">
                <Card className="overflow-hidden">
                  <div className="green-gradient p-5 text-white">
                    <p className="text-[10px] font-semibold tracking-[0.16em] text-teal-100/70 uppercase">Care connection</p>
                    <h3 className="mt-1 text-lg font-semibold">Follow this doctor</h3>
                    <p className="mt-1 text-xs leading-relaxed text-teal-50/80">
                      Get their latest published guidance in your patient feed. Following never grants access to private patient records.
                    </p>
                  </div>
                  <div className="space-y-3 p-5">
                    {user?.role === "admin" ? (
                      <Link href={`/admin/doctors/${doctor._id}`} className={buttonClasses("primary", "md", "w-full")}>
                        <ShieldCheck /> Manage doctor
                      </Link>
                    ) : isSelf ? (
                      <Link href="/doctor/profile" className={buttonClasses("primary", "md", "w-full")}>
                        <Stethoscope /> Edit my profile
                      </Link>
                    ) : (
                      <FollowButton doctorId={doctor._id} initialFollowing={Boolean(doctor.isFollowing)} size="md" className="w-full" />
                    )}

                    <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">
                      <p className="flex items-center gap-1.5 font-semibold text-slate-700"><Heart className="h-3.5 w-3.5 text-rose-500" /> {doctor.stats?.followerCount ?? doctor.followerCount ?? 0} people follow this doctor</p>
                      <p className="mt-1 leading-relaxed">Patients can follow any active doctor. Assignment is handled separately by the clinic admin.</p>
                    </div>
                  </div>
                </Card>

                <Card className="p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <CheckCircle2 className="h-4 w-4 text-teal-600" /> What you can do
                  </h3>
                  <ul className="mt-3 space-y-2.5 text-xs text-slate-500">
                    {[
                      "Read their reviewed health articles",
                      "Follow their future publications",
                      "Contact the clinic for an appointment",
                      "Keep your private records private",
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-teal-500" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-4 rounded-xl bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
                    Doctor Tracker does not provide emergency care. If you have an urgent medical concern, contact local emergency services.
                  </div>
                </Card>

                <Card className="p-5">
                  <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <Users className="h-4 w-4 text-teal-600" /> Patient privacy
                  </div>
                  <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
                    Following a doctor does not make you their assigned patient and does not expose any private health record.
                  </p>
                </Card>
              </aside>
            </div>
          </>
        )}
      </div>

      <PublicFooter />
    </div>
  );
}
