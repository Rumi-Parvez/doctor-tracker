"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  ArrowLeft,
  CalendarDays,
  History,
  Mail,
  Phone,
  Save,
  Stethoscope,
  UserRound,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Field,
  Input,
  PageHeader,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui-kit";
import { AccountStatusBadge, CareStatusBadge } from "@/components/status-badges";
import { api } from "@/lib/api";
import { CARE_STATUSES, COMMON_CONDITIONS } from "@/lib/constants";
import { ageFromDob, formatDate, formatDateTime, titleCase } from "@/lib/utils";
import type { CareStatus, User } from "@/types";

export default function AdminPatientDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const queryClient = useQueryClient();
  const [selectedCareStatus, setSelectedCareStatus] = useState<CareStatus | null>(null);
  const [editedCondition, setEditedCondition] = useState<string | null>(null);
  const [note, setNote] = useState("");

  const patientQuery = useQuery({
    queryKey: ["patient", id],
    queryFn: () => api<User>(`/patients/${id}`),
    enabled: Boolean(id),
  });

  const patient = patientQuery.data;
  const careStatus = selectedCareStatus ?? patient?.patientProfile?.careStatus ?? "active";
  const condition = editedCondition ?? patient?.patientProfile?.condition ?? "";

  const statusMutation = useMutation({
    mutationFn: () =>
      api(`/patients/${id}/care-status`, { method: "PATCH", body: { careStatus, condition, note } }),
    onSuccess: () => {
      toast.success("Care details updated");
      setNote("");
      setSelectedCareStatus(null);
      setEditedCondition(null);
      queryClient.invalidateQueries({ queryKey: ["patient", id] });
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  if (patientQuery.isLoading) {
    return <div className="space-y-4"><Skeleton className="h-12 w-64" /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  }

  if (!patient) {
    return (
      <Card>
        <EmptyState
          icon={UserRound}
          title="Patient not found"
          description="This record may have been archived."
          action={<Link href="/admin/patients" className={buttonClasses("primary", "md")}>Back to patients</Link>}
        />
      </Card>
    );
  }

  const assigned = patient.assignedDoctors || [];
  const age = ageFromDob(patient.patientProfile?.dateOfBirth);
  const history = patient.careHistory || [];

  return (
    <div>
      <Link href="/admin/patients" className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-teal-700">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to patients
      </Link>

      <PageHeader
        eyebrow="Patient record"
        title={patient.fullName}
        description={`${age !== null ? `${age} years old` : "Age unknown"} · ${titleCase(patient.patientProfile?.gender || "Not specified")}`}
        icon={UserRound}
        actions={
          <>
            <AccountStatusBadge status={patient.status} />
            <CareStatusBadge status={patient.patientProfile?.careStatus} />
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardContent>
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <Avatar src={patient.avatar} name={patient.fullName} size={72} ring />
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-semibold text-slate-900">{patient.fullName}</h2>
                  <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{patient.email}</span>
                    <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{patient.phone || "No phone"}</span>
                    <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />Joined {formatDate(patient.createdAt)}</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl bg-teal-50/60 p-3">
                  <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">Care status</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{titleCase(patient.patientProfile?.careStatus)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">Condition</p>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-800">{patient.patientProfile?.condition || "—"}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">Date of birth</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{formatDate(patient.patientProfile?.dateOfBirth)}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[10px] font-medium tracking-wide text-slate-400 uppercase">Assigned doctors</p>
                  <p className="mt-1 text-sm font-semibold text-slate-800">{assigned.length}</p>
                </div>
              </div>

              <div className="mt-5">
                <h3 className="text-sm font-semibold text-slate-900">Care team</h3>
                {assigned.length ? (
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {assigned.map((doctor) => (
                      <Link
                        key={doctor._id}
                        href={`/admin/doctors/${doctor._id}`}
                        className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-2.5 transition hover:border-teal-200 hover:bg-teal-50/30"
                      >
                        <Avatar src={doctor.avatar} name={doctor.fullName} size={32} />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">{doctor.fullName}</p>
                          <p className="truncate text-[10px] text-slate-400">{doctor.doctorProfile?.specialization}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 text-xs text-slate-400">No doctors assigned yet.</p>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Care status history</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Every status change is recorded in the audit trail.</p>
              </div>
              <Badge tone="slate">{history.length}</Badge>
            </CardHeader>
            <CardContent className="pt-4">
              {history.length ? (
                <div className="relative space-y-4 before:absolute before:top-2 before:bottom-2 before:left-[13px] before:w-px before:bg-slate-200">
                  {history.map((entry) => {
                    const changedBy = entry.changedBy;
                    return (
                      <div key={entry._id} className="relative flex gap-3 pl-1">
                        <span className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                          <History className="h-3 w-3" />
                        </span>
                        <div className="min-w-0 flex-1 rounded-xl border border-slate-100 bg-slate-50/60 p-3">
                          <div className="flex flex-wrap items-center gap-1.5 text-xs">
                            <Badge tone="slate">{titleCase(entry.oldStatus)}</Badge>
                            <span className="text-slate-400">→</span>
                            <CareStatusBadge status={entry.newStatus} />
                          </div>
                          {entry.note ? <p className="mt-1.5 text-[11px] text-slate-600">{entry.note}</p> : null}
                          <p className="mt-1.5 text-[10px] text-slate-400">
                            {changedBy?.fullName || "System"} · {formatDateTime(entry.createdAt)}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <EmptyState icon={History} title="No care history yet" description="Status changes will appear here." />
              )}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Update care status</CardTitle>
                <p className="mt-1 text-xs text-slate-500">Recorded with your name and a timestamp.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="New status">
                <Select value={careStatus} onChange={(event) => setSelectedCareStatus(event.target.value as CareStatus)}>
                  {CARE_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                </Select>
              </Field>
              <Field label="Patient condition">
                <Input
                  list="admin-detail-conditions"
                  value={condition}
                  onChange={(event) => setEditedCondition(event.target.value)}
                  placeholder="e.g. Hypertension"
                />
                <datalist id="admin-detail-conditions">
                  {COMMON_CONDITIONS.map((item) => <option key={item} value={item} />)}
                </datalist>
              </Field>
              <Field label="Clinical note (optional)">
                <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Reason for the change..." rows={3} />
              </Field>
              <Button className="w-full" onClick={() => statusMutation.mutate()} loading={statusMutation.isPending}>
                <Save /> Save care status
              </Button>
            </CardContent>
          </Card>

          <Card className="p-5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Stethoscope className="h-4 w-4 text-teal-600" /> Access policy
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Administrators can view and update all patient records. Doctors only see patients assigned to them, and
              patients only ever see their own record.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
