"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Stethoscope, Trash2, Users } from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
} from "@/components/ui-kit";
import { AccountStatusBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, type Meta } from "@/lib/api";
import { DATE_FILTER_OPTIONS, SPECIALIZATIONS } from "@/lib/constants";
import { formatDate } from "@/lib/utils";
import type { Doctor } from "@/types";

const doctorSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  password: z.string().optional(),
  specialization: z.string().min(2, "Specialization is required"),
  hospital: z.string().optional(),
  qualification: z.string().optional(),
  experienceYears: z.number().min(0).max(70).optional(),
  bio: z.string().optional(),
  status: z.enum(["active", "suspended", "pending"]),
});

type DoctorValues = z.infer<typeof doctorSchema>;

function DoctorForm({
  open,
  onClose,
  doctor,
}: {
  open: boolean;
  onClose: () => void;
  doctor: Doctor | null;
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(doctor);

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<DoctorValues>({
    resolver: zodResolver(doctorSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      specialization: "General Medicine",
      hospital: "",
      qualification: "",
      experienceYears: 0,
      bio: "",
      status: "active",
    },
  });

  useEffect(() => {
    if (!open) return;
    if (doctor) {
      reset({
        fullName: doctor.fullName,
        email: doctor.email,
        phone: doctor.phone || "",
        password: "",
        specialization: doctor.doctorProfile?.specialization || "General Medicine",
        hospital: doctor.doctorProfile?.hospital || "",
        qualification: doctor.doctorProfile?.qualification || "",
        experienceYears: doctor.doctorProfile?.experienceYears || 0,
        bio: doctor.doctorProfile?.bio || "",
        status: doctor.status,
      });
    } else {
      reset({
        fullName: "",
        email: "",
        phone: "",
        password: "",
        specialization: "General Medicine",
        hospital: "",
        qualification: "",
        experienceYears: 0,
        bio: "",
        status: "active",
      });
    }
  }, [open, doctor, reset]);

  const mutation = useMutation({
    mutationFn: async (values: DoctorValues) => {
      if (doctor) {
        return api(`/doctors/${doctor._id}`, {
          method: "PATCH",
          body: {
            fullName: values.fullName,
            email: values.email,
            phone: values.phone,
            status: values.status,
            doctorProfile: {
              specialization: values.specialization,
              hospital: values.hospital,
              qualification: values.qualification,
              experienceYears: values.experienceYears,
              bio: values.bio,
            },
          },
        });
      }
      return api("/doctors", {
        method: "POST",
        body: {
          fullName: values.fullName,
          email: values.email,
          phone: values.phone,
          password: values.password || undefined,
          specialization: values.specialization,
          hospital: values.hospital,
          qualification: values.qualification,
          experienceYears: values.experienceYears,
          bio: values.bio,
          status: values.status,
        },
      });
    },
    onSuccess: () => {
      toast.success(doctor ? "Doctor profile updated" : "Doctor account created");
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const submit = handleSubmit((values) => {
    if (!doctor && (!values.password || values.password.length < 8)) {
      setError("password", { message: "Use at least 8 characters" });
      return;
    }
    mutation.mutate(values);
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={isEdit ? "Edit doctor" : "Add doctor"}
      description={isEdit ? "Update the clinician profile and account status." : "Create a doctor account and choose a secure password."}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button onClick={submit} loading={mutation.isPending}>
            {isEdit ? "Save changes" : "Create doctor"}
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.fullName?.message} required>
            <Input placeholder="Dr. Jane Doe" {...register("fullName")} />
          </Field>
          <Field label="Email" error={errors.email?.message} required>
            <Input type="email" placeholder="jane@clinic.com" {...register("email")} />
          </Field>
          <Field label="Phone" error={errors.phone?.message}>
            <Input placeholder="+1 415 555 0100" {...register("phone")} />
          </Field>
          {!isEdit ? (
            <Field label="Account password" error={errors.password?.message} hint="Use at least 8 characters.">
              <Input type="password" autoComplete="new-password" {...register("password")} />
            </Field>
          ) : (
            <Field label="Account status">
              <Select {...register("status")}>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
                <option value="pending">Pending</option>
              </Select>
            </Field>
          )}
          <Field label="Specialization" error={errors.specialization?.message} required>
            <Select {...register("specialization")}>
              {SPECIALIZATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
            </Select>
          </Field>
          <Field label="Hospital" error={errors.hospital?.message}>
            <Input placeholder="City Medical Center" {...register("hospital")} />
          </Field>
          <Field label="Qualification" error={errors.qualification?.message}>
            <Input placeholder="MD, FACC" {...register("qualification")} />
          </Field>
          <Field label="Experience (years)" error={errors.experienceYears?.message}>
            <Input type="number" min={0} max={70} {...register("experienceYears", { valueAsNumber: true })} />
          </Field>
          {!isEdit ? (
            <Field label="Account status">
              <Select {...register("status")}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
              </Select>
            </Field>
          ) : null}
        </div>
        <Field label="Biography" error={errors.bio?.message}>
          <Textarea placeholder="Short professional biography..." rows={4} {...register("bio")} />
        </Field>
      </form>
    </Modal>
  );
}

export default function AdminDoctorsPage() {
  const [search, setSearch] = useState("");
  const [specialization, setSpecialization] = useState("");
  const [status, setStatus] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Doctor | null>(null);
  const [deleting, setDeleting] = useState<Doctor | null>(null);
  const debouncedSearch = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["doctors", "admin", { page, search: debouncedSearch, specialization, status, dateRange, dateFrom, dateTo }],
    queryFn: () =>
      apiFetch<Doctor[]>("/doctors", {
        query: {
          page,
          limit: 8,
          search: debouncedSearch,
          specialization,
          status,
          dateRange: dateRange && dateRange !== "custom" ? dateRange : undefined,
          dateFrom: dateRange === "custom" ? dateFrom || undefined : undefined,
          dateTo: dateRange === "custom" ? dateTo || undefined : undefined,
        },
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/doctors/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Doctor archived");
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      setDeleting(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const doctors = data?.data || [];
  const meta: Meta | null = data?.meta || null;

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Doctors"
        description="Create and manage clinician accounts, specializations, and profile details."
        icon={Stethoscope}
        actions={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus /> Add doctor
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search by name, email, or hospital..." className="sm:max-w-xs" />
          <Select value={specialization} onChange={(event) => { setSpecialization(event.target.value); setPage(1); }} className="sm:w-48">
            <option value="">All specializations</option>
            {SPECIALIZATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
          </Select>
          <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="sm:w-40">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </Select>
          <Select
            aria-label="Filter doctors by date"
            value={dateRange}
            onChange={(event) => {
              setDateRange(event.target.value);
              setPage(1);
            }}
            className="sm:w-44"
          >
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
        </div>
        {dateRange === "custom" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input type="date" aria-label="Joined from" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className="sm:w-44" />
            <span className="text-xs text-slate-400">to</span>
            <Input type="date" aria-label="Joined to" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className="sm:w-44" />
          </div>
        ) : null}
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : doctors.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Doctor</TH>
                  <TH>Specialization</TH>
                  <TH>Hospital</TH>
                  <TH>Patients</TH>
                  <TH>Joined</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {doctors.map((doctor) => (
                  <TR key={doctor._id}>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        <Avatar src={doctor.avatar} name={doctor.fullName} size={36} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{doctor.fullName}</p>
                          <p className="truncate text-[11px] text-slate-400">{doctor.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD><Badge tone="teal">{doctor.doctorProfile?.specialization || "—"}</Badge></TD>
                    <TD className="max-w-[180px] truncate">{doctor.doctorProfile?.hospital || "—"}</TD>
                    <TD>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {doctor.patientCount ?? doctor.stats?.patientCount ?? 0}
                      </span>
                    </TD>
                    <TD><span className="text-xs text-slate-500">{formatDate(doctor.createdAt)}</span></TD>
                    <TD><AccountStatusBadge status={doctor.status} /></TD>
                    <TD>
                      <div className="flex items-center justify-end gap-1">
                        <Link href={`/admin/doctors/${doctor._id}`} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="View doctor">
                          <Eye className="h-4 w-4" />
                        </Link>
                        <button type="button" onClick={() => { setEditing(doctor); setFormOpen(true); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Edit doctor">
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button type="button" onClick={() => setDeleting(doctor)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Archive doctor">
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {meta ? (
              <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
            ) : null}
          </>
        ) : (
          <EmptyState
            icon={Stethoscope}
            title="No doctors found"
            description="Try clearing filters, or add the first doctor account."
            action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Add doctor</Button>}
          />
        )}
      </Card>

      <DoctorForm open={formOpen} onClose={() => setFormOpen(false)} doctor={editing} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Archive doctor?"
        description={`${deleting?.fullName || "This doctor"} will be soft-deleted and suspended. Their published articles remain attributed.`}
        confirmLabel="Archive doctor"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
