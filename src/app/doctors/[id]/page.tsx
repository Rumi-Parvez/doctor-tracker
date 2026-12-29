"use client";

import { use, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  BriefcaseMedical,
  Building2,
  CalendarPlus,
  Clock3,
  GraduationCap,
  Heart,
  Languages,
  MapPin,
  Stethoscope,
} from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/public/public-shell";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { Avatar, Badge, buttonClasses } from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { DAYS, formatMoney, formatTime } from "@/lib/utils";
import type { Doctor } from "@/types";

export default function DoctorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [selectedBranch, setSelectedBranch] = useState<string>("");

  const doctorQuery = useQuery({
    queryKey: ["public", "doctor", id],
    queryFn: () => api<Doctor>(`/doctors/${id}`),
  });
  const doctor = doctorQuery.data;

  const isPatient = user?.role === "PATIENT";
  const followQuery = useQuery({
    queryKey: ["patient", "follow-status", id],
    queryFn: () => api<{ following: boolean }>(`/doctors/${id}/follow-status`),
    enabled: isPatient,
  });

  const toggleFollow = useMutation({
    mutationFn: () => {
      const following = followQuery.data?.following;
      return api(`/doctors/${id}/follow`, { method: following ? "DELETE" : "POST" });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["patient", "follow-status", id] });
      queryClient.invalidateQueries({ queryKey: ["patient", "following"] });
      toast.success(followQuery.data?.following ? "Unfollowed doctor" : "Now following this doctor");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const activeBranchId = selectedBranch || doctor?.assignments?.[0]?.branchId || "";
  const schedules = (doctor?.schedules || []).filter((s) => !activeBranchId || s.branchId === activeBranchId);
  const activeAssignment = doctor?.assignments?.find((a) => a.branchId === activeBranchId);
  const fee = activeAssignment?.consultationFee ?? doctor?.consultationFee ?? 0;

  return (
    <PublicShell>
      <main className="page-shell py-8 lg:py-10">
        <Link href="/doctors" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all doctors
        </Link>

        <QueryState
          isLoading={doctorQuery.isLoading}
          error={doctorQuery.error}
          onRetry={() => doctorQuery.refetch()}
          skeleton={<div className="mt-5 h-80 animate-pulse rounded-3xl bg-white" />}
        >
          {doctor ? (
            <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
              <div className="space-y-5">
                <div className="card-surface overflow-hidden">
                  <div className="green-gradient h-28" />
                  <div className="px-5 pb-6 sm:px-7">
                    <div className="-mt-12 flex flex-col gap-4 sm:flex-row sm:items-end">
                      <div className="rounded-full bg-white p-1 shadow-md">
                        <Avatar src={doctor.user.avatar} name={doctor.user.fullName} size={92} />
                      </div>
                      <div className="min-w-0 flex-1 sm:pb-1">
                        <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Dr. {doctor.user.fullName}</h1>
                        <p className="mt-0.5 text-sm font-semibold text-teal-700">{doctor.specialization?.name}</p>
                      </div>
                      <span className="font-mono text-[11px] text-slate-400 sm:pb-2">{doctor.doctorCode}</span>
                    </div>

                    <div className="mt-5 flex flex-wrap gap-2">
                      {doctor.qualifications ? (
                        <Badge tone="teal">
                          <GraduationCap className="mr-1 h-3 w-3" /> {doctor.qualifications}
                        </Badge>
                      ) : null}
                      <Badge tone="blue">
                        <BriefcaseMedical className="mr-1 h-3 w-3" /> {doctor.experienceYears} yrs experience
                      </Badge>
                      {doctor.languages ? (
                        <Badge tone="slate">
                          <Languages className="mr-1 h-3 w-3" /> {doctor.languages}
                        </Badge>
                      ) : null}
                    </div>

                    <div className="mt-5 border-t border-slate-100 pt-5">
                      <h2 className="text-sm font-semibold text-slate-900">About</h2>
                      <p className="mt-2 text-sm leading-relaxed text-slate-600">
                        {doctor.bio || "This doctor has not added a detailed profile yet. Contact the branch for more information."}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="card-surface p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">Branches &amp; weekly schedule</h2>
                      <p className="mt-0.5 text-xs text-slate-500">Choose a branch to see consultation days and hours.</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(doctor.assignments || []).map((a) => (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => setSelectedBranch(a.branchId)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                            activeBranchId === a.branchId
                              ? "bg-teal-600 text-white shadow-sm"
                              : "bg-slate-50 text-slate-600 ring-1 ring-slate-200 hover:bg-teal-50"
                          }`}
                        >
                          {a.branch?.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {activeAssignment ? (
                    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 rounded-2xl bg-slate-50/80 px-4 py-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-teal-600" /> {activeAssignment.branch?.address}, {activeAssignment.branch?.city}
                      </span>
                      {activeAssignment.branch?.phone ? <span>{activeAssignment.branch.phone}</span> : null}
                      <span className="inline-flex items-center gap-1.5">
                        <Clock3 className="h-3.5 w-3.5 text-teal-600" /> {formatTime(activeAssignment.branch?.openTime)} – {formatTime(activeAssignment.branch?.closeTime)}
                      </span>
                    </div>
                  ) : null}

                  {schedules.length ? (
                    <div className="mt-4 grid gap-2 sm:grid-cols-2">
                      {schedules
                        .slice()
                        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
                        .map((s) => (
                          <div key={s.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 px-3.5 py-2.5">
                            <div>
                              <p className="text-xs font-semibold text-slate-800">{DAYS[s.dayOfWeek]}</p>
                              <p className="text-[11px] text-slate-500">
                                {formatTime(s.startTime)} – {formatTime(s.endTime)}
                                {s.breakStart && s.breakEnd ? ` · break ${formatTime(s.breakStart)}–${formatTime(s.breakEnd)}` : ""}
                              </p>
                            </div>
                            <Badge tone={s.isActive ? "green" : "slate"}>{s.isActive ? `${s.slotDuration} min slots` : "Inactive"}</Badge>
                          </div>
                        ))}
                    </div>
                  ) : (
                    <p className="mt-4 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-500">
                      No weekly schedule is published for this branch yet. Use the booking page to check live availability.
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4 lg:sticky lg:top-24">
                <div className="card-surface p-5">
                  <p className="text-[11px] font-semibold tracking-[0.14em] text-teal-700 uppercase">Consultation fee</p>
                  <p className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">{formatMoney(fee)}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {activeAssignment ? `At ${activeAssignment.branch?.name} branch` : "Varies by branch"}
                  </p>
                  <Link
                    href={`/book?doctorId=${doctor.id}${activeBranchId ? `&branchId=${activeBranchId}` : ""}`}
                    className={buttonClasses("primary", "lg", "mt-5 w-full")}
                  >
                    <CalendarPlus className="h-4 w-4" /> Book appointment
                  </Link>
                  {isPatient ? (
                    <button
                      type="button"
                      onClick={() => toggleFollow.mutate()}
                      disabled={toggleFollow.isPending}
                      className={buttonClasses(followQuery.data?.following ? "soft" : "outline", "md", "mt-2 w-full")}
                    >
                      <Heart className={`h-4 w-4 ${followQuery.data?.following ? "fill-current" : ""}`} />
                      {followQuery.data?.following ? "Following this doctor" : "Follow this doctor"}
                    </button>
                  ) : !user ? (
                    <p className="mt-3 text-center text-[11px] text-slate-400">
                      <Link href="/login" className="font-semibold text-teal-700 hover:underline">
                        Sign in
                      </Link>{" "}
                      as a patient to follow this doctor.
                    </p>
                  ) : null}
                </div>

                <div className="card-surface p-5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <Stethoscope className="h-4 w-4 text-teal-600" /> At a glance
                  </h3>
                  <dl className="mt-3 space-y-2.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Specialty</dt>
                      <dd className="font-medium text-slate-800">{doctor.specialization?.name}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Experience</dt>
                      <dd className="font-medium text-slate-800">{doctor.experienceYears} years</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Branches</dt>
                      <dd className="font-medium text-slate-800">{(doctor.assignments || []).map((a) => a.branch?.name).join(", ")}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Languages</dt>
                      <dd className="font-medium text-slate-800">{doctor.languages || "—"}</dd>
                    </div>
                  </dl>
                  <div className="mt-4 flex items-start gap-2 rounded-xl bg-teal-50/70 p-3 text-[11px] leading-relaxed text-teal-800">
                    <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Slot availability is checked live at booking. A held slot is
                    reserved for you for 5 minutes while you confirm.
                  </div>
                </div>
              </div>
            </div>
          ) : null}
        </QueryState>
      </main>
    </PublicShell>
  );
}
