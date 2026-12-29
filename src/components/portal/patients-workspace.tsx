"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarDays, Pencil, Plus, ReceiptText, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
  Textarea,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { ageFromDob, formatDate, formatDateTime, formatMoney, formatTime, toDateInput } from "@/lib/utils";
import type { Branch, PatientProfile } from "@/types";

const GENDERS = [
  { value: "", label: "Not specified" },
  { value: "male", label: "Male" },
  { value: "female", label: "Female" },
  { value: "other", label: "Other" },
];

const BLOOD_GROUPS = ["", "A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];

interface PatientFormState {
  fullName: string;
  email: string;
  password: string;
  phone: string;
  branchId: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  address: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
}

function emptyForm(branchId = ""): PatientFormState {
  return {
    fullName: "",
    email: "",
    password: "",
    phone: "",
    branchId,
    dateOfBirth: "",
    gender: "",
    bloodGroup: "",
    address: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
  };
}

export function PatientsWorkspace({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user, can } = useAuth();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [branchFilter, setBranchFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<PatientProfile | null>(null);
  const [form, setForm] = useState<PatientFormState>(emptyForm());

  const canManage = can("patients.manage");
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const isDoctor = user?.role === "DOCTOR";

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: isSuperAdmin || (canManage && !user?.branchId),
    staleTime: 5 * 60_000,
  });
  const branches = branchesQuery.data?.data || [];

  const patientsQuery = useQuery({
    queryKey: ["patients", { page, search: debouncedSearch, branchId: branchFilter }],
    queryFn: () =>
      apiFetch<PatientProfile[]>("/patients", {
        query: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          branchId: isSuperAdmin ? branchFilter || undefined : undefined,
        },
      }),
  });

  const detailQuery = useQuery({
    queryKey: ["patient-detail", selectedId],
    queryFn: () => api<PatientProfile>(`/patients/${selectedId}`),
    enabled: Boolean(selectedId),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editing) {
        const payload: Record<string, unknown> = {
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          dateOfBirth: form.dateOfBirth || null,
          gender: form.gender,
          bloodGroup: form.bloodGroup.trim(),
          address: form.address.trim(),
          emergencyContactName: form.emergencyContactName.trim(),
          emergencyContactPhone: form.emergencyContactPhone.trim(),
        };
        if (isSuperAdmin && form.branchId) payload.branchId = form.branchId;
        return api(`/patients/${editing.id}`, { method: "PATCH", body: payload });
      }
      const payload: Record<string, unknown> = {
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        password: form.password,
        phone: form.phone.trim(),
        dateOfBirth: form.dateOfBirth || null,
        gender: form.gender,
        bloodGroup: form.bloodGroup.trim(),
        address: form.address.trim(),
        emergencyContactName: form.emergencyContactName.trim(),
        emergencyContactPhone: form.emergencyContactPhone.trim(),
      };
      const branchId = isSuperAdmin ? form.branchId : user?.branchId || form.branchId;
      if (branchId) payload.branchId = branchId;
      return api("/patients", { method: "POST", body: payload });
    },
    onSuccess: () => {
      toast.success(editing ? "Patient profile updated" : "Patient registered successfully");
      setFormOpen(false);
      setEditing(null);
      setForm(emptyForm());
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["patient-detail"] });
      queryClient.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = patientsQuery.data?.data || [];
  const meta = patientsQuery.data?.meta;

  function openCreate() {
    setEditing(null);
    setForm(emptyForm(!isSuperAdmin ? user?.branchId || "" : ""));
    setFormOpen(true);
  }

  function openEdit(patient: PatientProfile) {
    setEditing(patient);
    setForm({
      fullName: patient.user?.fullName || "",
      email: patient.user?.email || "",
      password: "",
      phone: patient.user?.phone || "",
      branchId: patient.branchId || "",
      dateOfBirth: patient.dateOfBirth ? toDateInput(patient.dateOfBirth) : "",
      gender: patient.gender || "",
      bloodGroup: patient.bloodGroup || "",
      address: patient.address || "",
      emergencyContactName: patient.emergencyContactName || "",
      emergencyContactPhone: patient.emergencyContactPhone || "",
    });
    setFormOpen(true);
  }

  function submitForm(event: React.FormEvent) {
    event.preventDefault();
    if (form.fullName.trim().length < 2) return toast.error("Enter the patient's full name");
    if (!editing) {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return toast.error("Enter a valid email address");
      if (form.password.length < 8) return toast.error("Password must be at least 8 characters");
      if (isSuperAdmin && !form.branchId) return toast.error("Choose a branch for this patient");
    }
    saveMutation.mutate();
  }

  const detail = detailQuery.data;
  const selectedPatient = rows.find((p) => p.id === selectedId);

  return (
    <div>
      <PageHeader
        eyebrow={isDoctor ? "Clinical" : "Front desk"}
        title={title || (isDoctor ? "My patients" : "Patients")}
        description={
          description ||
          (isDoctor
            ? "Patients with appointments or consultations linked to your practice."
            : "Register patients, keep their contact and emergency details current, and review their visits.")
        }
        actions={
          canManage ? (
            <Button onClick={openCreate}>
              <UserPlus /> Register patient
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search patients by name, code, email or phone..." className="sm:max-w-md" />
          {isSuperAdmin ? (
            <Select value={branchFilter} onChange={(event) => { setBranchFilter(event.target.value); setPage(1); }} className="sm:w-56" aria-label="Filter by branch">
              <option value="">All branches</option>
              {branches.map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name}
                </option>
              ))}
            </Select>
          ) : null}
        </div>
      </Card>

      <Card>
        <QueryState
          isLoading={patientsQuery.isLoading}
          error={patientsQuery.error}
          onRetry={() => patientsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No patients found"
              description={search ? "Try a different search term." : "Registered patients will appear here."}
              action={canManage ? <Button onClick={openCreate}><Plus /> Register patient</Button> : undefined}
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Patient</TH>
                  <TH>Contact</TH>
                  <TH>Profile</TH>
                  <TH>Branch</TH>
                  <TH>Visits</TH>
                  <TH>Status</TH>
                  <TH className="text-right">Actions</TH>
                </TR>
              </THead>
              <TBody>
                {rows.map((patient) => {
                  const name = patient.user?.fullName || "Patient";
                  const age = ageFromDob(patient.dateOfBirth);
                  return (
                    <TR key={patient.id}>
                      <TD>
                        <button type="button" onClick={() => setSelectedId(patient.id)} className="flex items-center gap-3 text-left">
                          <Avatar src={patient.user?.avatar} name={name} size={38} />
                          <span>
                            <span className="block text-sm font-semibold text-slate-900 hover:text-teal-700">{name}</span>
                            <span className="block font-mono text-[10px] text-slate-400">{patient.patientCode}</span>
                          </span>
                        </button>
                      </TD>
                      <TD>
                        <p className="text-xs text-slate-700">{patient.user?.phone || "—"}</p>
                        <p className="text-[11px] text-slate-400">{patient.user?.email || "—"}</p>
                      </TD>
                      <TD>
                        <div className="flex flex-wrap gap-1">
                          {age !== null ? <Badge tone="slate">{age} yrs</Badge> : null}
                          {patient.gender ? <Badge tone="slate">{patient.gender}</Badge> : null}
                          {patient.bloodGroup ? <Badge tone="red">{patient.bloodGroup}</Badge> : null}
                          {age === null && !patient.gender && !patient.bloodGroup ? <span className="text-xs text-slate-400">—</span> : null}
                        </div>
                      </TD>
                      <TD>{patient.branch?.name || "—"}</TD>
                      <TD>
                        <span className="text-xs text-slate-500">
                          {patient._count?.appointments ?? 0} appt · {patient._count?.invoices ?? 0} bills
                        </span>
                      </TD>
                      <TD>
                        <StatusBadge status={patient.user?.status || "ACTIVE"} />
                      </TD>
                      <TD>
                        <div className="flex justify-end gap-1.5">
                          <Button variant="outline" size="sm" onClick={() => setSelectedId(patient.id)}>
                            View
                          </Button>
                          {canManage ? (
                            <Button variant="ghost" size="icon-sm" onClick={() => openEdit(patient)} aria-label={`Edit ${name}`}>
                              <Pencil />
                            </Button>
                          ) : null}
                        </div>
                      </TD>
                    </TR>
                  );
                })}
              </TBody>
            </Table>
          )}
        </QueryState>
        {meta && rows.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      {/* Detail modal */}
      <Modal
        open={Boolean(selectedId)}
        onClose={() => setSelectedId(null)}
        title="Patient record"
        description={selectedPatient?.user?.fullName || detail?.user?.fullName || "Patient details"}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelectedId(null)}>
              Close
            </Button>
            {canManage && detail ? (
              <Button
                onClick={() => {
                  setSelectedId(null);
                  openEdit(detail);
                }}
              >
                <Pencil /> Edit profile
              </Button>
            ) : null}
          </>
        }
      >
        <QueryState
          isLoading={detailQuery.isLoading}
          error={detailQuery.error}
          onRetry={() => detailQuery.refetch()}
          skeleton={<div className="h-64 animate-pulse rounded-xl bg-slate-100" />}
        >
          {detail ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start gap-4 rounded-2xl bg-slate-50/70 p-4">
                <Avatar src={detail.user?.avatar} name={detail.user?.fullName} size={56} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-slate-900">{detail.user?.fullName}</h3>
                    <StatusBadge status={detail.user?.status || "ACTIVE"} />
                    <Badge tone="teal">{detail.patientCode}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    {detail.user?.email} {detail.user?.phone ? `· ${detail.user.phone}` : ""}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {detail.branch?.name ? `${detail.branch.name} branch · ` : ""}
                    Registered {formatDate(detail.createdAt)}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Info label="Date of birth" value={detail.dateOfBirth ? `${formatDate(detail.dateOfBirth)}${ageFromDob(detail.dateOfBirth) !== null ? ` (${ageFromDob(detail.dateOfBirth)} yrs)` : ""}` : "—"} />
                <Info label="Gender" value={detail.gender || "—"} />
                <Info label="Blood group" value={detail.bloodGroup || "—"} />
                <Info label="Emergency contact" value={detail.emergencyContactName ? `${detail.emergencyContactName}${detail.emergencyContactPhone ? ` · ${detail.emergencyContactPhone}` : ""}` : "—"} />
              </div>
              {detail.address ? <Info label="Address" value={detail.address} /> : null}

              <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <CalendarDays className="h-4 w-4 text-teal-600" /> Recent appointments
                </h4>
                {detail.appointments?.length ? (
                  <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
                    {detail.appointments.slice(0, 8).map((appointment) => (
                      <div key={appointment.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">
                            {formatDate(appointment.startsAt)} · {formatTime(appointment.startsAt)}
                          </p>
                          <p className="text-slate-500">
                            {appointment.doctor?.user?.fullName ? `Dr. ${appointment.doctor.user.fullName}` : "Doctor"} · {appointment.appointmentCode}
                          </p>
                        </div>
                        <StatusBadge status={appointment.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 text-xs text-slate-500">No appointments recorded.</p>
                )}
              </div>

              <div>
                <h4 className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                  <ReceiptText className="h-4 w-4 text-teal-600" /> Recent invoices
                </h4>
                {detail.invoices?.length ? (
                  <div className="mt-2 divide-y divide-slate-100 overflow-hidden rounded-xl border border-slate-100">
                    {detail.invoices.slice(0, 8).map((invoice) => (
                      <div key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                        <div>
                          <p className="font-semibold text-slate-800">{invoice.invoiceNumber}</p>
                          <p className="text-slate-500">
                            {formatDateTime(invoice.createdAt)} · Total {formatMoney(invoice.total)} · Balance {formatMoney(invoice.balance)}
                          </p>
                        </div>
                        <StatusBadge status={invoice.status} />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-3 text-xs text-slate-500">No invoices recorded.</p>
                )}
              </div>
            </div>
          ) : null}
        </QueryState>
      </Modal>

      {/* Create / edit modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        title={editing ? "Edit patient profile" : "Register a new patient"}
        description={editing ? editing.user?.email || undefined : "Creates a patient portal account with the password you set."}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => { setFormOpen(false); setEditing(null); }}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} onClick={submitForm}>
              {editing ? "Save changes" : "Register patient"}
            </Button>
          </>
        }
      >
        <form onSubmit={submitForm} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name" htmlFor="p-name" required>
              <Input id="p-name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="e.g. Rahim Uddin" />
            </Field>
            <Field label="Phone" htmlFor="p-phone">
              <Input id="p-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+880 17xx-xxxxxx" />
            </Field>
            {!editing ? (
              <>
                <Field label="Email address" htmlFor="p-email" required>
                  <Input id="p-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="patient@example.com" />
                </Field>
                <Field label="Temporary password" htmlFor="p-password" hint="Minimum 8 characters. Share it with the patient." required>
                  <Input id="p-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" />
                </Field>
              </>
            ) : null}
            <Field label="Branch" htmlFor="p-branch" required={isSuperAdmin && !editing}>
              {isSuperAdmin && !editing ? (
                <Select id="p-branch" value={form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })}>
                  <option value="">Select branch</option>
                  {branches.map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </Select>
              ) : (
                <Input id="p-branch" value={branches.find((b) => b.id === form.branchId)?.name || user?.branch?.name || (form.branchId ? "Assigned branch" : "No branch assigned")} disabled readOnly />
              )}
            </Field>
            <Field label="Date of birth" htmlFor="p-dob">
              <Input id="p-dob" type="date" max={toDateInput(new Date())} value={form.dateOfBirth} onChange={(event) => setForm({ ...form, dateOfBirth: event.target.value })} />
            </Field>
            <Field label="Gender" htmlFor="p-gender">
              <Select id="p-gender" value={form.gender} onChange={(event) => setForm({ ...form, gender: event.target.value })}>
                {GENDERS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Blood group" htmlFor="p-blood">
              <Select id="p-blood" value={form.bloodGroup} onChange={(event) => setForm({ ...form, bloodGroup: event.target.value })}>
                {BLOOD_GROUPS.map((group) => (
                  <option key={group} value={group}>
                    {group || "Unknown"}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Emergency contact name" htmlFor="p-ec-name">
              <Input id="p-ec-name" value={form.emergencyContactName} onChange={(event) => setForm({ ...form, emergencyContactName: event.target.value })} placeholder="e.g. Rahima Begum" />
            </Field>
            <Field label="Emergency contact phone" htmlFor="p-ec-phone">
              <Input id="p-ec-phone" value={form.emergencyContactPhone} onChange={(event) => setForm({ ...form, emergencyContactPhone: event.target.value })} placeholder="+880 17xx-xxxxxx" />
            </Field>
          </div>
          <Field label="Address" htmlFor="p-address">
            <Textarea id="p-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="House, road, area, city" className="min-h-20" />
          </Field>
          <button type="submit" className="hidden" aria-hidden="true" tabIndex={-1} />
        </form>
      </Modal>
    </div>
  );
}

function Info({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
      <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
      <div className="mt-0.5 text-sm font-medium break-words text-slate-800">{value}</div>
    </div>
  );
}
