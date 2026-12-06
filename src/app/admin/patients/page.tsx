"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Eye, Pencil, Plus, Trash2, UserPlus, Users } from "lucide-react";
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
} from "@/components/ui-kit";
import { AccountStatusBadge, CareStatusBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch } from "@/lib/api";
import { CARE_STATUSES, COMMON_CONDITIONS, DATE_FILTER_OPTIONS } from "@/lib/constants";
import { ageFromDob, formatDate, titleCase } from "@/lib/utils";
import type { Doctor, User } from "@/types";

const patientSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  password: z.string().optional(),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other", ""]).optional(),
  condition: z.string().max(120).optional(),
  careStatus: z.enum(["active", "follow_up_required", "completed", "archived"]),
  status: z.enum(["active", "suspended", "pending"]),
});

type PatientValues = z.infer<typeof patientSchema>;

function PatientFormBody({
  onClose,
  patient,
  doctors,
}: {
  onClose: () => void;
  patient: User | null;
  doctors: Doctor[];
}) {
  const queryClient = useQueryClient();
  const isEdit = Boolean(patient);
  const [selectedDoctors, setSelectedDoctors] = useState<string[]>(() =>
    (patient?.patientProfile?.assignedDoctorIds || []).map((d) => (typeof d === "string" ? d : d._id))
  );

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<PatientValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: patient
      ? {
          fullName: patient.fullName,
          email: patient.email,
          phone: patient.phone || "",
          password: "",
          dateOfBirth: patient.patientProfile?.dateOfBirth ? String(patient.patientProfile.dateOfBirth).slice(0, 10) : "",
          gender: (patient.patientProfile?.gender as PatientValues["gender"]) || "",
          condition: patient.patientProfile?.condition || "",
          careStatus: patient.patientProfile?.careStatus || "active",
          status: patient.status,
        }
      : {
          fullName: "",
          email: "",
          phone: "",
          password: "",
          dateOfBirth: "",
          gender: "",
          condition: "",
          careStatus: "active",
          status: "active",
        },
  });

  function toggleDoctor(id: string) {
    setSelectedDoctors((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id]
    );
  }

  const mutation = useMutation({
    mutationFn: async (values: PatientValues) => {
      const base = {
        fullName: values.fullName,
        email: values.email,
        phone: values.phone,
        dateOfBirth: values.dateOfBirth || undefined,
        gender: values.gender,
        condition: values.condition || "",
        assignedDoctorIds: selectedDoctors,
        careStatus: values.careStatus,
        status: values.status,
      };
      if (patient) {
        return api(`/patients/${patient._id}`, { method: "PATCH", body: base });
      }
      return api("/patients", {
        method: "POST",
        body: { ...base, password: values.password || undefined },
      });
    },
    onSuccess: () => {
      toast.success(patient ? "Patient record updated" : "Patient account created");
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["doctors"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const submit = handleSubmit((values) => {
    if (!patient && (!values.password || values.password.length < 8)) {
      setError("password", { message: "Use at least 8 characters" });
      return;
    }
    mutation.mutate(values);
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Edit patient" : "Add patient"}
      description={isEdit ? "Update demographics, doctor assignments, and care status." : "Create a patient record and assign care doctors."}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={mutation.isPending}>Cancel</Button>
          <Button onClick={submit} loading={mutation.isPending}>
            {isEdit ? "Save changes" : "Create patient"}
          </Button>
        </>
      }
    >
      <form className="space-y-4" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" error={errors.fullName?.message} required>
            <Input placeholder="Alex Morgan" {...register("fullName")} />
          </Field>
          <Field label="Email" error={errors.email?.message} required>
            <Input type="email" placeholder="alex@example.com" {...register("email")} />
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
          <Field label="Date of birth" error={errors.dateOfBirth?.message}>
            <Input type="date" {...register("dateOfBirth")} />
          </Field>
          <Field label="Gender" error={errors.gender?.message}>
            <Select {...register("gender")}>
              <option value="">Not specified</option>
              <option value="female">Female</option>
              <option value="male">Male</option>
              <option value="other">Other</option>
            </Select>
          </Field>
          <Field label="Patient condition" error={errors.condition?.message}>
            <Input list="admin-patient-conditions" placeholder="e.g. Hypertension" {...register("condition")} />
            <datalist id="admin-patient-conditions">
              {COMMON_CONDITIONS.map((item) => <option key={item} value={item} />)}
            </datalist>
          </Field>
          <Field label="Care status">
            <Select {...register("careStatus")}>
              {CARE_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
            </Select>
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

        <Field label="Assigned doctors" hint="Doctors can only access patients assigned to them.">
          <div className="max-h-48 space-y-1.5 overflow-y-auto rounded-xl border border-slate-200 p-2">
            {doctors.length ? (
              doctors.map((doctor) => (
                <label
                  key={doctor._id}
                  className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 transition hover:bg-teal-50/50"
                >
                  <input
                    type="checkbox"
                    checked={selectedDoctors.includes(doctor._id)}
                    onChange={() => toggleDoctor(doctor._id)}
                    className="h-4 w-4 rounded border-slate-300 accent-teal-600"
                  />
                  <Avatar src={doctor.avatar} name={doctor.fullName} size={26} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-700">{doctor.fullName}</span>
                    <span className="block truncate text-[10px] text-slate-400">{doctor.doctorProfile?.specialization}</span>
                  </span>
                </label>
              ))
            ) : (
              <p className="px-2 py-3 text-xs text-slate-400">No active doctors available.</p>
            )}
          </div>
        </Field>
      </form>
    </Modal>
  );
}

function PatientForm({
  open,
  onClose,
  patient,
  doctors,
}: {
  open: boolean;
  onClose: () => void;
  patient: User | null;
  doctors: Doctor[];
}) {
  if (!open) return null;
  return <PatientFormBody key={patient?._id || "new"} onClose={onClose} patient={patient} doctors={doctors} />;
}

export default function AdminPatientsPage() {
  const [search, setSearch] = useState("");
  const [careStatus, setCareStatus] = useState("");
  const [condition, setCondition] = useState("");
  const [doctorId, setDoctorId] = useState("");
  const [gender, setGender] = useState("");
  const [status, setStatus] = useState("");
  const [dateRange, setDateRange] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleting, setDeleting] = useState<User | null>(null);
  const debouncedSearch = useDebounce(search);
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: [
      "patients",
      "admin",
      { page, search: debouncedSearch, careStatus, condition, doctorId, gender, status, dateRange, dateFrom, dateTo },
    ],
    queryFn: () =>
      apiFetch<User[]>("/patients", {
        query: {
          page,
          limit: 8,
          search: debouncedSearch,
          careStatus,
          condition: condition || undefined,
          doctorId: doctorId || undefined,
          gender: gender || undefined,
          status,
          dateRange: dateRange && dateRange !== "custom" ? dateRange : undefined,
          dateFrom: dateRange === "custom" ? dateFrom || undefined : undefined,
          dateTo: dateRange === "custom" ? dateTo || undefined : undefined,
        },
      }),
  });

  const doctorsQuery = useQuery({
    queryKey: ["doctors", "all-active"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 100, status: "active" } }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api(`/patients/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Patient archived");
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      setDeleting(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const patients = data?.data || [];
  const meta = data?.meta;
  const doctors = doctorsQuery.data?.data || [];

  return (
    <div>
      <PageHeader
        eyebrow="People"
        title="Patients"
        description="Manage patient records, care status, and doctor assignments."
        icon={Users}
        actions={
          <Button onClick={() => { setEditing(null); setFormOpen(true); }}>
            <Plus /> Add patient
          </Button>
        }
      />

      <div className="mb-4 flex flex-col gap-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search name, email, phone, or condition..." className="sm:max-w-xs" />
          <Select value={careStatus} onChange={(event) => { setCareStatus(event.target.value); setPage(1); }} className="sm:w-44">
            <option value="">All care statuses</option>
            {CARE_STATUSES.map((value) => <option key={value} value={value}>{titleCase(value)}</option>)}
          </Select>
          <Select aria-label="Filter by condition" value={condition} onChange={(event) => { setCondition(event.target.value); setPage(1); }} className="sm:w-48">
            <option value="">All conditions</option>
            {COMMON_CONDITIONS.map((value) => <option key={value} value={value}>{value}</option>)}
          </Select>
          <Select aria-label="Filter by doctor" value={doctorId} onChange={(event) => { setDoctorId(event.target.value); setPage(1); }} className="sm:w-48">
            <option value="">All doctors</option>
            {doctors.map((doctor) => <option key={doctor._id} value={doctor._id}>{doctor.fullName}</option>)}
          </Select>
          <Select aria-label="Filter by gender" value={gender} onChange={(event) => { setGender(event.target.value); setPage(1); }} className="sm:w-36">
            <option value="">All genders</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
          </Select>
          <Select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }} className="sm:w-40">
            <option value="">Any account status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
            <option value="pending">Pending</option>
          </Select>
          <Select
            aria-label="Filter patients by date"
            value={dateRange}
            onChange={(event) => { setDateRange(event.target.value); setPage(1); }}
            className="sm:w-40"
          >
            {DATE_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value || "all"} value={opt.value}>{opt.label}</option>
            ))}
          </Select>
        </div>
        {dateRange === "custom" ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input type="date" aria-label="Registered from" value={dateFrom} onChange={(event) => { setDateFrom(event.target.value); setPage(1); }} className="sm:w-44" />
            <span className="text-xs text-slate-400">to</span>
            <Input type="date" aria-label="Registered to" value={dateTo} onChange={(event) => { setDateTo(event.target.value); setPage(1); }} className="sm:w-44" />
          </div>
        ) : null}
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 6 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : patients.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Patient</TH>
                  <TH>Age / Gender</TH>
                  <TH>Condition</TH>
                  <TH>Assigned doctors</TH>
                  <TH>Care status</TH>
                  <TH>Joined</TH>
                  <TH>Account</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {patients.map((patient) => {
                  const assigned = patient.assignedDoctors || [];
                  const age = ageFromDob(patient.patientProfile?.dateOfBirth);
                  return (
                    <TR key={patient._id}>
                      <TD>
                        <div className="flex items-center gap-2.5">
                          <Avatar src={patient.avatar} name={patient.fullName} size={36} />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-slate-800">{patient.fullName}</p>
                            <p className="truncate text-[11px] text-slate-400">{patient.email}</p>
                          </div>
                        </div>
                      </TD>
                      <TD>
                        <span className="text-xs text-slate-600">
                          {age !== null ? `${age} yrs` : "—"} · {titleCase(patient.patientProfile?.gender || "—")}
                        </span>
                      </TD>
                      <TD>
                        {patient.patientProfile?.condition ? (
                          <Badge tone="slate">{patient.patientProfile.condition}</Badge>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </TD>
                      <TD>
                        {assigned.length ? (
                          <div className="flex -space-x-1.5">
                            {assigned.slice(0, 3).map((doctor) => (
                              <Avatar key={doctor._id} src={doctor.avatar} name={doctor.fullName} size={24} className="ring-2 ring-white" />
                            ))}
                            {assigned.length > 3 ? (
                              <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-[9px] font-semibold text-slate-600">
                                +{assigned.length - 3}
                              </span>
                            ) : null}
                          </div>
                        ) : (
                          <Badge tone="slate">Unassigned</Badge>
                        )}
                      </TD>
                      <TD><CareStatusBadge status={patient.patientProfile?.careStatus} /></TD>
                      <TD><span className="text-xs text-slate-500">{formatDate(patient.createdAt)}</span></TD>
                      <TD><AccountStatusBadge status={patient.status} /></TD>
                      <TD>
                        <div className="flex items-center justify-end gap-1">
                          <Link href={`/admin/patients/${patient._id}`} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="View patient">
                            <Eye className="h-4 w-4" />
                          </Link>
                          <button type="button" onClick={() => { setEditing(patient); setFormOpen(true); }} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700" aria-label="Edit patient">
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button type="button" onClick={() => setDeleting(patient)} className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600" aria-label="Archive patient">
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
            {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} /> : null}
          </>
        ) : (
          <EmptyState
            icon={UserPlus}
            title="No patients found"
            description="Try clearing filters, or add a new patient record."
            action={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus /> Add patient</Button>}
          />
        )}
      </Card>

      <PatientForm open={formOpen} onClose={() => setFormOpen(false)} patient={editing} doctors={doctors} />

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={() => deleting && deleteMutation.mutate(deleting._id)}
        title="Archive patient?"
        description={`${deleting?.fullName || "This patient"} will be soft-deleted and their follow relationships removed. This does not delete historical care notes.`}
        confirmLabel="Archive patient"
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
