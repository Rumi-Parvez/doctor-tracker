"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, HeartOff, MapPin, Search, Stethoscope, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { QueryState } from "@/components/feedback";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  PageHeader,
  buttonClasses,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatMoney } from "@/lib/utils";
import type { Doctor } from "@/types";
import { useState } from "react";

interface FollowedDoctor {
  id: string;
  followedAt: string;
  doctor: Doctor & { consultationFee: number };
}

export function FollowingWorkspace() {
  const queryClient = useQueryClient();
  const [unfollowTarget, setUnfollowTarget] = useState<FollowedDoctor | null>(null);

  const query = useQuery({
    queryKey: ["following"],
    queryFn: () => apiFetch<FollowedDoctor[]>("/patients/me/following").then((r) => r.data),
  });

  const unfollowMutation = useMutation({
    mutationFn: (doctorId: string) => api(`/doctors/${doctorId}/follow`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Doctor removed from your following list");
      setUnfollowTarget(null);
      queryClient.invalidateQueries({ queryKey: ["following"] });
    },
    onError: (error) => {
      setUnfollowTarget(null);
      toast.error(errorMessage(error));
    },
  });

  const following = query.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Health record"
        title="Following doctors"
        description="Doctors you follow for quick access to their profile and booking. Following is private and does not affect your care."
        actions={
          <Link href="/doctors" className={buttonClasses("outline")}>
            <Search /> Find doctors
          </Link>
        }
      />

      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {following.length === 0 ? (
          <Card>
            <EmptyState
              icon={Stethoscope}
              title="You are not following any doctors yet"
              description="Browse our specialists and follow the doctors you trust to see them here and book faster next time."
              action={
                <Link href="/doctors" className={buttonClasses("primary")}>
                  <Search /> Browse doctors
                </Link>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {following.map((follow) => {
              const doctor = follow.doctor;
              const activeAssignments = (doctor.assignments || []).filter((a) => a.isActive);
              return (
                <Card key={follow.id} className="flex flex-col p-5">
                  <div className="flex items-start gap-3.5">
                    <Avatar src={doctor.user?.avatar} name={doctor.user?.fullName} size={52} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900">Dr. {doctor.user?.fullName || "Doctor"}</h3>
                      <p className="mt-0.5 truncate text-xs font-medium text-teal-700">{doctor.specialization?.name || "Specialist"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {doctor.experienceYears} yr{doctor.experienceYears === 1 ? "" : "s"} experience
                        {doctor.qualifications ? ` · ${doctor.qualifications}` : ""}
                      </p>
                    </div>
                  </div>

                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">{doctor.bio || "No profile summary available."}</p>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {activeAssignments.slice(0, 3).map((assignment) => (
                      <Badge key={assignment.id} tone="slate">
                        <MapPin className="h-3 w-3" /> {assignment.branch?.name || "Branch"}
                      </Badge>
                    ))}
                    {activeAssignments.length > 3 ? <Badge tone="slate">+{activeAssignments.length - 3} more</Badge> : null}
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-800">Fee {formatMoney(doctor.consultationFee)}</span>
                    <span>Following since {formatDate(follow.followedAt)}</span>
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <Link href={`/patient/book?doctorId=${doctor.id}`} className={buttonClasses("primary", "sm")}>
                      <CalendarPlus /> Book
                    </Link>
                    <Link href={`/doctors/${doctor.id}`} className={buttonClasses("outline", "sm")}>
                      <Stethoscope /> Profile
                    </Link>
                    <Button size="sm" variant="ghost" className="col-span-2 text-slate-500 hover:bg-red-50 hover:text-red-700" onClick={() => setUnfollowTarget(follow)}>
                      <UserMinus /> Unfollow
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      <ConfirmDialog
        open={Boolean(unfollowTarget)}
        onClose={() => setUnfollowTarget(null)}
        onConfirm={() => unfollowTarget && unfollowMutation.mutate(unfollowTarget.doctor.id)}
        title="Unfollow doctor"
        description={`Remove Dr. ${unfollowTarget?.doctor.user?.fullName || "this doctor"} from your following list? You can follow them again any time from their profile. Your appointments and records are not affected.`}
        confirmLabel="Unfollow"
        loading={unfollowMutation.isPending}
      />

      {following.length > 0 ? (
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <HeartOff className="h-3.5 w-3.5" /> Following only affects your shortcuts and reminders — it never changes your medical records.
        </p>
      ) : null}
    </div>
  );
}
