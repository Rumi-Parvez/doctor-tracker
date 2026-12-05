"use client";

import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Heart, Search, UserMinus } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  buttonClasses,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
} from "@/components/ui-kit";
import { api, apiFetch } from "@/lib/api";
import { formatDate } from "@/lib/utils";
import type { User } from "@/types";

export default function PatientFollowingPage() {
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["following"],
    queryFn: () => apiFetch<User[]>("/patients/me/following"),
  });

  const unfollowMutation = useMutation({
    mutationFn: (doctorId: string) => api(`/doctors/${doctorId}/follow`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Removed from your following list");
      queryClient.invalidateQueries({ queryKey: ["following"] });
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "patient"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const doctors = data?.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="Discover"
        title="Following"
        description="Doctors you follow. Their published articles appear in your personal feed."
        icon={Heart}
        actions={
          <Link href="/patient/doctors" className={buttonClasses("outline", "md")}>
            <Search /> Find more doctors
          </Link>
        }
      />

      {isLoading ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => <Skeleton key={index} className="h-24 w-full rounded-2xl" />)}
        </div>
      ) : doctors.length ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {doctors.map((doctor) => (
            <Card key={doctor._id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <Avatar src={doctor.avatar} name={doctor.fullName} size={52} ring />
                <div className="min-w-0 flex-1">
                  <Link href={`/doctors/${doctor._id}`} className="block truncate text-sm font-semibold text-slate-800 hover:text-teal-700">
                    {doctor.fullName}
                  </Link>
                  <p className="truncate text-[11px] font-medium text-teal-700">{doctor.doctorProfile?.specialization}</p>
                  <p className="truncate text-[10px] text-slate-400">
                    {doctor.doctorProfile?.hospital || "Independent practice"}
                    {doctor.followedAt ? ` · following since ${formatDate(doctor.followedAt)}` : ""}
                  </p>
                </div>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="w-full sm:w-auto"
                onClick={() => unfollowMutation.mutate(doctor._id)}
                loading={unfollowMutation.isPending && unfollowMutation.variables === doctor._id}
              >
                <UserMinus /> Unfollow
              </Button>
            </Card>
          ))}
        </div>
      ) : (
        <Card>
          <EmptyState
            icon={Heart}
            title="You are not following any doctors yet"
            description="Follow specialists to see their latest reviewed articles in your feed."
            action={<Link href="/patient/doctors" className={buttonClasses("primary", "md")}>Discover doctors</Link>}
          />
        </Card>
      )}

      <div className="mt-5 flex items-start gap-2.5 rounded-2xl border border-teal-100 bg-teal-50/40 p-4">
        <Badge tone="teal">Privacy</Badge>
        <p className="text-[11px] leading-relaxed text-teal-900/70">
          Following a doctor only affects your article feed. It does not make you their assigned patient and never exposes
          private medical records in either direction.
        </p>
      </div>
    </div>
  );
}
