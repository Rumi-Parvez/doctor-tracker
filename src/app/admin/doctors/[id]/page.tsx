"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  GraduationCap,
  Heart,
  Mail,
  Phone,
  Stethoscope,
  Users,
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
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Tabs,
} from "@/components/ui-kit";
import { AccountStatusBadge, CareStatusBadge } from "@/components/status-badges";
import { api, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { Article, Doctor, User } from "@/types";

export default function AdminDoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [tab, setTab] = useState("patients");

  const doctorQuery = useQuery({
    queryKey: ["doctor", id, "admin"],
    queryFn: () => api<Doctor>(`/doctors/${id}`),
    enabled: Boolean(id),
  });

  const patientsQuery = useQuery({
    queryKey: ["doctor", id, "patients"],
    queryFn: () => apiFetch<User[]>(`/doctors/${id}/patients`, { query: { limit: 50 } }),
    enabled: Boolean(id),
  });

  const followersQuery = useQuery({
    queryKey: ["doctor", id, "followers"],
    queryFn: () => apiFetch<User[]>(`/doctors/${id}/followers`, { query: { limit: 50 } }),
    enabled: Boolean(id),
  });

  const articlesQuery = useQuery({
    queryKey: ["doctor", id, "articles", "admin"],
    queryFn: () => apiFetch<Article[]>(`/doctors/${id}/articles`, { query: { limit: 50 } }),
    enabled: Boolean(id),
  });

  const doctor = doctorQuery.data;
  const patients = patientsQuery.data?.data || [];
  const followers = followersQuery.data?.data || [];
  const articles = articlesQuery.data?.data || [];

  if (doctorQuery.isLoading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-64" /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  }

  if (!doctor) {
    return (
      <Card>
        <EmptyState
          icon={Stethoscope}
          title="Doctor not found"
          description="This profile may have been archived."
          action={<Link href="/admin/doctors" className={buttonClasses("primary", "md")}>Back to doctors</Link>}
        />
      </Card>
    );
  }

  return (
    <div>
      <Link href="/admin/doctors" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to doctors
      </Link>

      <PageHeader
        eyebrow="Doctor profile"
        title={doctor.fullName}
        description={`${doctor.doctorProfile?.specialization || "General Medicine"} · ${doctor.doctorProfile?.hospital || "Independent practice"}`}
        icon={Stethoscope}
        actions={
          <>
            <AccountStatusBadge status={doctor.status} />
            <Link href={`/doctors/${doctor._id}`} className={buttonClasses("outline", "md")}>View public page</Link>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Card>
          <div className="green-gradient relative overflow-hidden p-6 text-white">
            <div className="dot-grid absolute inset-0 opacity-10" />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar src={doctor.avatar} name={doctor.fullName} size={84} className="ring-4 ring-white/30" />
              <div>
                <h2 className="text-xl font-semibold">{doctor.fullName}</h2>
                <p className="text-sm text-teal-50/80">{doctor.doctorProfile?.specialization}</p>
                <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-teal-50/70">
                  <span className="flex items-center gap-1"><Mail className="h-3 w-3" />{doctor.email}</span>
                  <span className="flex items-center gap-1"><Phone className="h-3 w-3" />{doctor.phone || "No phone"}</span>
                </div>
              </div>
            </div>
          </div>
          <CardContent>
            <h3 className="text-sm font-semibold text-slate-900">About</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {doctor.doctorProfile?.bio || "No biography has been added yet."}
            </p>
            <div className="mt-5 grid gap-3 sm:grid-cols-2">
              {[
                { icon: GraduationCap, label: "Qualification", value: doctor.doctorProfile?.qualification || "—" },
                { icon: Building2, label: "Hospital", value: doctor.doctorProfile?.hospital || "—" },
                { icon: Users, label: "Experience", value: `${doctor.doctorProfile?.experienceYears || 0} years` },
                { icon: Heart, label: "Followers", value: String(doctor.stats?.followerCount ?? 0) },
              ].map((item) => (
                <div key={item.label} className="flex items-start gap-2.5 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal-600 ring-1 ring-slate-100">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">{item.label}</p>
                    <p className="mt-0.5 text-xs font-semibold text-slate-700">{item.value}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Snapshot</p>
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Assigned patients</span>
                <span className="font-semibold text-slate-900">{doctor.stats?.patientCount ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Followers</span>
                <span className="font-semibold text-slate-900">{doctor.stats?.followerCount ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Published articles</span>
                <span className="font-semibold text-slate-900">{doctor.stats?.publishedArticles ?? 0}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Joined</span>
                <span className="font-semibold text-slate-900">{formatDate(doctor.createdAt)}</span>
              </div>
            </div>
          </Card>
          <Card className="p-5">
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Demo note</p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Doctor accounts are provisioned by administrators. Suspending an account blocks API access immediately on
              the next request.
            </p>
          </Card>
        </div>
      </div>

      <Card className="mt-4">
        <CardHeader className="items-center">
          <Tabs
            value={tab}
            onChange={setTab}
            items={[
              { value: "patients", label: "Assigned patients", count: patients.length },
              { value: "followers", label: "Followers", count: followers.length },
              { value: "articles", label: "Articles", count: articles.length },
            ]}
          />
        </CardHeader>
        <CardContent className="p-0 pt-4">
          {tab === "patients" ? (
            patients.length ? (
              <Table>
                <THead><TR><TH>Patient</TH><TH>Care status</TH><TH>Assigned since</TH><TH>Open</TH></TR></THead>
                <TBody>
                  {patients.map((patient) => (
                    <TR key={patient._id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar src={patient.avatar} name={patient.fullName} size={32} />
                          <div>
                            <p className="text-sm font-semibold text-slate-800">{patient.fullName}</p>
                            <p className="text-[11px] text-slate-400">{patient.email}</p>
                          </div>
                        </div>
                      </TD>
                      <TD><CareStatusBadge status={patient.patientProfile?.careStatus} /></TD>
                      <TD>{formatDate(patient.createdAt)}</TD>
                      <TD className="text-right">
                        <Link href={`/admin/patients/${patient._id}`} className="text-xs font-semibold text-teal-700 hover:text-teal-900">Open</Link>
                      </TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            ) : (
              <EmptyState icon={Users} title="No assigned patients" description="Assign patients from the patient management screen." />
            )
          ) : null}

          {tab === "followers" ? (
            followers.length ? (
              <Table>
                <THead><TR><TH>Patient</TH><TH>Email</TH><TH>Following since</TH></TR></THead>
                <TBody>
                  {followers.map((follower) => (
                    <TR key={follower._id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar src={follower.avatar} name={follower.fullName} size={32} />
                          <span className="text-sm font-semibold text-slate-800">{follower.fullName}</span>
                        </div>
                      </TD>
                      <TD>{follower.email}</TD>
                      <TD>{formatDate(follower.followedAt)}</TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            ) : (
              <EmptyState icon={Heart} title="No followers yet" description="Patients can follow this doctor from the public profile." />
            )
          ) : null}

          {tab === "articles" ? (
            articles.length ? (
              <Table>
                <THead><TR><TH>Article</TH><TH>Category</TH><TH>Status</TH><TH>Views</TH></TR></THead>
                <TBody>
                  {articles.map((article) => {
                    const category = typeof article.categoryId === "object" ? article.categoryId : undefined;
                    return (
                      <TR key={article._id}>
                        <TD className="max-w-[280px]"><span className="line-clamp-1 font-medium text-slate-800">{article.title}</span></TD>
                        <TD>{category ? <Badge tone="teal">{category.name}</Badge> : "—"}</TD>
                        <TD><Badge tone={article.status === "published" ? "green" : "amber"}>{article.status}</Badge></TD>
                        <TD>{article.views}</TD>
                      </TR>
                    );
                  })}
                </TBody>
              </Table>
            ) : (
              <EmptyState icon={BookOpen} title="No articles yet" description="This doctor has not written any articles." />
            )
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
