"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  CalendarClock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Search,
  Stethoscope,
  Trash2,
  UserPlus,
  UserX,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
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
  Select,
  Textarea,
} from "@/components/ui-kit";
import { DoctorSchedulePanel } from "@/components/portal/schedule-workspace";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatMoney } from "@/lib/utils";
import type { Branch, Doctor, Specialization } from "@/types";

interface DoctorFormState {
  id?: string;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  specializationId: string;
  qualifications: string;
  experienceYears: string;
  consultationFee: string;
  bio: string;
  languages: string;
  avatar: string;
  branchId: string;
  branchConsultationFee: string;
}

const EMPTY_FORM: DoctorFormState = {
  fullName: "",
  email: "",
  password: "",
  phone: "",
  specializationId: "",
  qualifications: "",
  experienceYears: "5",
  consultationFee: "800",
  bio: "",
  languages: "English, Bangla",
  avatar: "",
  branchId: "",
  branchConsultationFee: "",
};

function randomPassword() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Doctor@${digits}`;
}

export function DoctorsAdminWorkspace() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const lockedBranchId = isSuperAdmin ? null : user?.branchId || null;

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [branchFilter, setBranchFilter] = useState("");
  const [specializationFilter, setSpecializationFilter] = useState("");

  const [form, setForm] = useState<DoctorFormState | null>(null);
  const [assignDoctor, setAssignDoctor] = useState<Doctor | null>(null);
  const [scheduleDoctor, setScheduleDoctor] = useState<Doctor | null>(null);
  const [deactivateDoctor, setDeactivateDoctor] = useState<Doctor | null>(null);
  const [assignBranchId, setAssignBranchId] = useState("");
  const [assignFee, setAssignFee] = useState("");
  const [removeAssignment, setRemoveAssignment] = useState<{ doctor: Doctor; branchId: string; branchName: string } | null>(null);

  const activeBranchId = lockedBranchId || branchFilter || "";

  const doctorsQuery = useQuery({
    queryKey: ["doctors", "admin", { page, search: debouncedSearch, branchId: activeBranchId, specializationId: specializationFilter }],
    queryFn: () =>
      apiFetch<Doctor[]>("/doctors", {
        query: {
          page,
          limit: 9,
          search: debouncedSearch || undefined,
          branchId: activeBranchId || undefined,
          specializationId: specializationFilter || undefined,
        },
      }),
  });

  const specializationsQuery = useQuery({
    queryKey: ["specializations"],
    queryFn: () => apiFetch<Specialization[]>("/public/specializations").then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches").then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  const specializations = specializationsQuery.data || [];
  const branches = branchesQuery.data || [];
  const doctors = doctorsQuery.data?.data || [];
  const meta = doctorsQuery.data?.meta;

  function invalidateDoctors() {
    queryClient.invalidateQueries({ queryKey: ["doctors"] });
    queryClient.invalidateQueries({ queryKey: ["specializations"] });
  }

  const saveMutation = useMutation({
    mutationFn: (state: DoctorFormState) => {
      if (state.fullName.trim().length < 2) throw new Error("Enter the doctor's full name");
      if (!state.specializationId) throw new Error("Select a specialization");
      if (state.id) {
        return api(`/doctors/${state.id}`, {
          method: "PATCH",
          body: {
            fullName: state.fullName.trim(),
            phone: state.phone.trim(),
            avatar: state.avatar.trim(),
            specializationId: state.specializationId,
            qualifications: state.qualifications.trim(),
            experienceYears: Number(state.experienceYears) || 0,
            consultationFee: Number(state.consultationFee) || 0,
            bio: state.bio.trim(),
            languages: state.languages.trim(),
          },
        });
      }
      if (state.email.trim().length < 5) throw new Error("Enter a valid email address");
      if (state.password.length < 8) throw new Error("Password must be at least 8 characters");
      const branchId = lockedBranchId || state.branchId;
      if (!branchId) throw new Error("Select the doctor's first branch");
      return api("/doctors", {
        method: "POST",
        body: {
          fullName: state.fullName.trim(),
          email: state.email.trim(),
          password: state.password,
          phone: state.phone.trim(),
          avatar: state.avatar.trim(),
          specializationId: state.specializationId,
          qualifications: state.qualifications.trim(),
          experienceYears: Number(state.experienceYears) || 0,
          consultationFee: Number(state.consultationFee) || 0,
          bio: state.bio.trim(),
          languages: state.languages.trim(),
          branchId,
          ...(state.branchConsultationFee !== "" ? { branchConsultationFee: Number(state.branchConsultationFee) || 0 } : {}),
        },
      });
    },
    onSuccess: (_data, state) => {
      toast.success(state.id ? "Doctor profile updated" : "Doctor account created");
      setForm(null);
      invalidateDoctors();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const assignMutation = useMutation({
    mutationFn: () => {
      if (!assignDoctor) throw new Error("No doctor selected");
      const branchId = lockedBranchId || assignBranchId;
      if (!branchId) throw new Error("Select a branch to assign");
      return api(`/doctors/${assignDoctor.id}/branches`, {
        method: "POST",
        body: {
          branchId,
          ...(assignFee !== "" ? { consultationFee: Number(assignFee) || 0 } : {}),
        },
      });
    },
    onSuccess: () => {
      toast.success("Branch assignment saved");
      setAssignDoctor(null);
      setAssignBranchId("");
      setAssignFee("");
      invalidateDoctors();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const removeAssignmentMutation = useMutation({
    mutationFn: () => {
      if (!removeAssignment) throw new Error("No assignment selected");
      return api(`/doctors/${removeAssignment.doctor.id}/branches/${removeAssignment.branchId}`, { method: "DELETE" });
    },
    onSuccess: () => {
      toast.success("Doctor removed from branch");
      setRemoveAssignment(null);
      invalidateDoctors();
    },
    onError: (error) => {
      setRemoveAssignment(null);
      toast.error(errorMessage(error));
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: () => {
      if (!deactivateDoctor) throw new Error("No doctor selected");
      return api(`/doctors/${deactivateDoctor.id}`, { method: "DELETE" });
    },
    onSuccess: () => {
      toast.success("Doctor deactivated");
      setDeactivateDoctor(null);
      invalidateDoctors();
    },
    onError: (error) => {
      setDeactivateDoctor(null);
      toast.error(errorMessage(error));
    },
  });

  function openCreate() {
    setForm({
      ...EMPTY_FORM,
      specializationId: specializations[0]?.id || "",
      branchId: lockedBranchId || branches[0]?.id || "",
      password: "",
    });
  }

  function openEdit(doctor: Doctor) {
    setForm({
      id: doctor.id,
      fullName: doctor.user.fullName,
      email: doctor.user.email || "",
      password: "",
      phone: doctor.user.phone || "",
      specializationId: doctor.specializationId,
      qualifications: doctor.qualifications || "",
      experienceYears: String(doctor.experienceYears ?? 0),
      consultationFee: String(doctor.consultationFee ?? 0),
      bio: doctor.bio || "",
      languages: doctor.languages || "",
      avatar: doctor.user.avatar || "",
      branchId: doctor.assignments[0]?.branchId || "",
      branchConsultationFee: "",
    });
  }

  function openAssign(doctor: Doctor) {
    const assignedIds = doctor.assignments.filter((a) => a.isActive).map((a) => a.branchId);
    const available = branches.filter((b) => !assignedIds.includes(b.id) && (!lockedBranchId || b.id === lockedBranchId));
    setAssignDoctor(doctor);
    setAssignBranchId(available[0]?.id || "");
    setAssignFee("");
  }

  const assignableBranches = assignDoctor
    ? branches.filter(
        (b) =>
          (!lockedBranchId || b.id === lockedBranchId) &&
          !assignDoctor.assignments.some((a) => a.isActive && a.branchId === b.id)
      )
    : [];

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title="Doctors"
        description={
          isSuperAdmin
            ? "Create doctor accounts, manage profiles, branch assignments and consulting schedules across the organization."
            : "Manage doctors assigned to your branch — profiles, branch assignments and consulting schedules."
        }
        actions={
          <Button onClick={openCreate} disabled={!specializations.length || !branches.length}>
            <Plus /> Add doctor
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search doctors by name, qualification or bio…"
              className="pl-10"
              aria-label="Search doctors"
            />
          </div>
          <Select
            value={lockedBranchId || branchFilter}
            onChange={(event) => {
              setBranchFilter(event.target.value);
              setPage(1);
            }}
            disabled={Boolean(lockedBranchId)}
            aria-label="Filter by branch"
          >
            {!lockedBranchId ? <option value="">All branches</option> : null}
            {branches
              .filter((branch) => !lockedBranchId || branch.id === lockedBranchId)
              .map((branch) => (
                <option key={branch.id} value={branch.id}>
                  {branch.name} ({branch.code})
                </option>
              ))}
          </Select>
          <Select
            value={specializationFilter}
            onChange={(event) => {
              setSpecializationFilter(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by specialization"
          >
            <option value="">All specializations</option>
            {specializations.map((specialization) => (
              <option key={specialization.id} value={specialization.id}>
                {specialization.name}
              </option>
            ))}
          </Select>
        </div>
      </Card>

      <QueryState
        isLoading={doctorsQuery.isLoading || specializationsQuery.isLoading || branchesQuery.isLoading}
        error={doctorsQuery.error || specializationsQuery.error || branchesQuery.error}
        onRetry={() => {
          doctorsQuery.refetch();
          specializationsQuery.refetch();
          branchesQuery.refetch();
        }}
        skeleton={
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {doctors.length === 0 ? (
          <Card>
            <EmptyState
              icon={Stethoscope}
              title={debouncedSearch || specializationFilter || (branchFilter && !lockedBranchId) ? "No doctors match your filters" : "No doctors yet"}
              description={
                debouncedSearch || specializationFilter || (branchFilter && !lockedBranchId)
                  ? "Try clearing the search or filters to see all doctors."
                  : "Add your first doctor to start accepting appointments at your branch."
              }
              action={
                !debouncedSearch && !specializationFilter ? (
                  <Button onClick={openCreate} disabled={!specializations.length || !branches.length}>
                    <Plus /> Add doctor
                  </Button>
                ) : undefined
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {doctors.map((doctor) => {
              const activeAssignments = doctor.assignments.filter((a) => a.isActive);
              const managerAssigned = !lockedBranchId || activeAssignments.some((a) => a.branchId === lockedBranchId);
              return (
                <Card key={doctor.id} className="flex flex-col p-5">
                  <div className="flex items-start gap-3.5">
                    <Avatar src={doctor.user.avatar} name={doctor.user.fullName} size={52} />
                    <div className="min-w-0 flex-1">
                      <h3 className="truncate text-sm font-semibold text-slate-900">Dr. {doctor.user.fullName}</h3>
                      <p className="mt-0.5 truncate text-xs font-medium text-teal-700">{doctor.specialization?.name || "Specialist"}</p>
                      <p className="mt-0.5 truncate text-[11px] text-slate-400">
                        {doctor.doctorCode} · {doctor.experienceYears} yr{doctor.experienceYears === 1 ? "" : "s"} experience
                      </p>
                    </div>
                    <Badge tone="teal">{formatMoney(doctor.consultationFee)}</Badge>
                  </div>

                  {doctor.qualifications ? <p className="mt-3 line-clamp-2 text-xs text-slate-600">{doctor.qualifications}</p> : null}

                  <div className="mt-3 space-y-1.5 text-[11px] text-slate-500">
                    {doctor.user.email ? (
                      <p className="flex items-center gap-1.5 truncate">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {doctor.user.email}
                      </p>
                    ) : null}
                    {doctor.user.phone ? (
                      <p className="flex items-center gap-1.5">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {doctor.user.phone}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {activeAssignments.length === 0 ? (
                      <span className="text-[11px] text-amber-700">No active branch assignment</span>
                    ) : (
                      activeAssignments.map((assignment) => (
                        <Badge key={assignment.id} tone="slate">
                          <MapPin className="h-3 w-3" /> {assignment.branch?.name || "Branch"}
                        </Badge>
                      ))
                    )}
                  </div>

                  <div className="mt-auto grid grid-cols-2 gap-2 pt-4">
                    <Button size="sm" variant="outline" onClick={() => openEdit(doctor)}>
                      <Pencil /> Edit profile
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => openAssign(doctor)}>
                      <Building2 /> Branches
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setScheduleDoctor(doctor)}>
                      <CalendarClock /> Schedule
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeactivateDoctor(doctor)}
                      disabled={!managerAssigned}
                      title={!managerAssigned ? "Only doctors assigned to your branch can be deactivated" : undefined}
                    >
                      <UserX /> Deactivate
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      {meta && doctors.length > 0 ? (
        <Card className="mt-5">
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        </Card>
      ) : null}

      {/* Create / edit doctor modal */}
      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit doctor profile" : "Add doctor"}
        description={
          form?.id
            ? `Update profile and practice details for Dr. ${form?.fullName || ""}.`
            : "Creates a doctor login, profile and first branch assignment. Share the temporary password securely."
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setForm(null)} disabled={saveMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} onClick={() => form && saveMutation.mutate(form)}>
              {form?.id ? "Save changes" : "Create doctor"}
            </Button>
          </>
        }
      >
        {form ? (
          <div className="space-y-5">
            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">Account</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="doctor-fullName" required>
                  <Input id="doctor-fullName" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="e.g. Ayesha Rahman" />
                </Field>
                <Field label="Phone" htmlFor="doctor-phone">
                  <Input id="doctor-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+880 17…" />
                </Field>
                {!form.id ? (
                  <>
                    <Field label="Email" htmlFor="doctor-email" required>
                      <Input id="doctor-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="doctor@careguid.com" autoComplete="off" />
                    </Field>
                    <Field label="Temporary password" htmlFor="doctor-password" required hint="Minimum 8 characters.">
                      <div className="flex gap-2">
                        <Input id="doctor-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" autoComplete="new-password" />
                        <Button type="button" variant="outline" size="md" onClick={() => setForm({ ...form, password: randomPassword() })}>
                          Generate
                        </Button>
                      </div>
                    </Field>
                  </>
                ) : (
                  <Field label="Email" htmlFor="doctor-email-readonly" hint="Email is used as the login and cannot be changed here.">
                    <Input id="doctor-email-readonly" value={form.email} disabled />
                  </Field>
                )}
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">Practice</h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Specialization" htmlFor="doctor-spec" required>
                  <Select id="doctor-spec" value={form.specializationId} onChange={(event) => setForm({ ...form, specializationId: event.target.value })}>
                    <option value="">Select specialization…</option>
                    {specializations.map((specialization) => (
                      <option key={specialization.id} value={specialization.id}>
                        {specialization.name}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Consultation fee (BDT)" htmlFor="doctor-fee" required hint="Default fee across branches.">
                  <Input id="doctor-fee" type="number" min={0} step={50} value={form.consultationFee} onChange={(event) => setForm({ ...form, consultationFee: event.target.value })} />
                </Field>
                <Field label="Experience (years)" htmlFor="doctor-exp" required>
                  <Input id="doctor-exp" type="number" min={0} max={70} value={form.experienceYears} onChange={(event) => setForm({ ...form, experienceYears: event.target.value })} />
                </Field>
                <Field label="Languages" htmlFor="doctor-lang">
                  <Input id="doctor-lang" value={form.languages} onChange={(event) => setForm({ ...form, languages: event.target.value })} placeholder="English, Bangla" />
                </Field>
                <Field label="Qualifications" htmlFor="doctor-qual" className="sm:col-span-2">
                  <Input id="doctor-qual" value={form.qualifications} onChange={(event) => setForm({ ...form, qualifications: event.target.value })} placeholder="MBBS, FCPS (Medicine)" />
                </Field>
                <Field label="Avatar URL (optional)" htmlFor="doctor-avatar" className="sm:col-span-2">
                  <Input id="doctor-avatar" value={form.avatar} onChange={(event) => setForm({ ...form, avatar: event.target.value })} placeholder="https://…" />
                </Field>
                <Field label="Bio" htmlFor="doctor-bio" className="sm:col-span-2" hint="Shown on the public doctor profile.">
                  <Textarea id="doctor-bio" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} placeholder="Areas of expertise, approach to care and notable experience." />
                </Field>
              </div>
            </div>

            {!form.id ? (
              <div>
                <h3 className="mb-3 text-xs font-semibold tracking-wide text-slate-500 uppercase">First branch assignment</h3>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Branch" htmlFor="doctor-branch" required>
                    <Select id="doctor-branch" value={lockedBranchId || form.branchId} onChange={(event) => setForm({ ...form, branchId: event.target.value })} disabled={Boolean(lockedBranchId)}>
                      <option value="">Select branch…</option>
                      {branches
                        .filter((branch) => !lockedBranchId || branch.id === lockedBranchId)
                        .map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name} ({branch.code})
                          </option>
                        ))}
                    </Select>
                  </Field>
                  <Field label="Branch-specific fee (optional)" htmlFor="doctor-branch-fee" hint="Leave blank to use the default fee.">
                    <Input id="doctor-branch-fee" type="number" min={0} step={50} value={form.branchConsultationFee} onChange={(event) => setForm({ ...form, branchConsultationFee: event.target.value })} />
                  </Field>
                </div>
                {!lockedBranchId && form.branchId ? (
                  <div className="mt-3 flex items-center gap-2 rounded-xl bg-teal-50/70 px-3.5 py-2.5 text-[11px] text-teal-800">
                    <UserPlus className="h-3.5 w-3.5 shrink-0" /> The doctor receives a welcome notification and can sign in immediately. You can add more branches and schedule windows after creation.
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>
        ) : null}
      </Modal>

      {/* Branch assignments modal */}
      <Modal
        open={Boolean(assignDoctor)}
        onClose={() => {
          setAssignDoctor(null);
          setAssignBranchId("");
          setAssignFee("");
        }}
        title="Branch assignments"
        description={assignDoctor ? `Dr. ${assignDoctor.user.fullName} · ${assignDoctor.specialization?.name || "Specialist"}` : undefined}
        size="md"
        footer={
          <Button
            variant="outline"
            onClick={() => {
              setAssignDoctor(null);
              setAssignBranchId("");
              setAssignFee("");
            }}
          >
            Done
          </Button>
        }
      >
        {assignDoctor ? (
          <div className="space-y-4">
            <div className="space-y-2">
              {assignDoctor.assignments.length === 0 ? (
                <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">This doctor has no branch assignments yet. Without an active assignment they cannot receive appointments.</p>
              ) : (
                assignDoctor.assignments.map((assignment) => (
                  <div key={assignment.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{assignment.branch?.name || "Branch"}</p>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {assignment.branch?.code} · consultation fee {formatMoney(assignment.consultationFee)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone={assignment.isActive ? "green" : "slate"}>{assignment.isActive ? "Active" : "Inactive"}</Badge>
                      {assignment.isActive ? (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          disabled={Boolean(lockedBranchId) && assignment.branchId !== lockedBranchId}
                          onClick={() =>
                            setRemoveAssignment({ doctor: assignDoctor, branchId: assignment.branchId, branchName: assignment.branch?.name || "branch" })
                          }
                        >
                          <Trash2 /> Remove
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
              <h3 className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Assign to another branch</h3>
              {assignableBranches.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">
                  {lockedBranchId ? "This doctor is already assigned to your branch." : "This doctor is already assigned to every active branch."}
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <Field label="Branch" htmlFor="assign-branch">
                      <Select id="assign-branch" value={lockedBranchId || assignBranchId} onChange={(event) => setAssignBranchId(event.target.value)} disabled={Boolean(lockedBranchId)}>
                        <option value="">Select branch…</option>
                        {assignableBranches.map((branch) => (
                          <option key={branch.id} value={branch.id}>
                            {branch.name} ({branch.code})
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field label="Fee at this branch" htmlFor="assign-fee" hint="Optional. Blank keeps the doctor's default fee.">
                      <Input id="assign-fee" type="number" min={0} step={50} value={assignFee} onChange={(event) => setAssignFee(event.target.value)} placeholder={String(assignDoctor.consultationFee)} />
                    </Field>
                  </div>
                  <Button loading={assignMutation.isPending} onClick={() => assignMutation.mutate()} disabled={!(lockedBranchId || assignBranchId)}>
                    <Plus /> Assign branch
                  </Button>
                  <p className="text-[11px] text-slate-500">After assigning, add weekly schedule windows for the new branch so slots become bookable.</p>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      {/* Schedule modal */}
      <Modal
        open={Boolean(scheduleDoctor)}
        onClose={() => setScheduleDoctor(null)}
        title="Doctor schedule"
        description={scheduleDoctor ? `Dr. ${scheduleDoctor.user.fullName} · manage weekly windows and date-specific exceptions.` : undefined}
        size="xl"
        footer={
          <Button variant="outline" onClick={() => setScheduleDoctor(null)}>
            Done
          </Button>
        }
      >
        {scheduleDoctor ? (
          <DoctorSchedulePanel
            doctorId={scheduleDoctor.id}
            doctorName={`Dr. ${scheduleDoctor.user.fullName}`}
            branches={branches
              .filter((branch) => scheduleDoctor.assignments.some((a) => a.isActive && a.branchId === branch.id))
              .map((branch) => ({ id: branch.id, name: branch.name, code: branch.code, openTime: branch.openTime, closeTime: branch.closeTime }))}
            lockedBranchId={lockedBranchId}
          />
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(removeAssignment)}
        onClose={() => setRemoveAssignment(null)}
        onConfirm={() => removeAssignmentMutation.mutate()}
        title="Remove branch assignment"
        description={`Remove Dr. ${removeAssignment?.doctor.user.fullName || "this doctor"} from ${removeAssignment?.branchName || "this branch"}? This is blocked if the doctor has upcoming appointments at that branch. Existing schedule windows at the branch are kept but generate no slots while the assignment is inactive.`}
        confirmLabel="Remove assignment"
        loading={removeAssignmentMutation.isPending}
      />

      <ConfirmDialog
        open={Boolean(deactivateDoctor)}
        onClose={() => setDeactivateDoctor(null)}
        onConfirm={() => deactivateMutation.mutate()}
        title="Deactivate doctor"
        description={`Deactivate Dr. ${deactivateDoctor?.user.fullName || ""}? Their account is suspended and they are removed from all branches, so they disappear from public listings and cannot sign in. Existing appointments and records are preserved.`}
        confirmLabel="Deactivate doctor"
        loading={deactivateMutation.isPending}
      />
    </div>
  );
}
