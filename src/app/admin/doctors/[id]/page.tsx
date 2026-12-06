"use client";

import { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Eye,
  GraduationCap,
  Heart,
  Mail,
  Phone,
  Plus,
  Stethoscope,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import {
  Avatar,
  Badge,
  Button,
  buttonClasses,
  Card,
  CardContent,
  CardHeader,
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
  Tabs,
} from "@/components/ui-kit";
import { AccountStatusBadge, CareStatusBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch } from "@/lib/api";
import { CARE_STATUSES, COMMON_CONDITIONS } from "@/lib/constants";
import { formatDate, titleCase } from "@/lib/utils";
import type { Article, Doctor, User } from "@/types";

const createUnderDoctorSchema = z.object({
  fullName: z.string().min(2, "Full name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().optional(),
  password: z.string().min(8, "Use at least 8 characters"),
  dateOfBirth: z.string().optional(),
  gender: z.enum(["male", "female", "other", ""]).optional(),
  condition: z.string().max(120).optional(),
  careStatus: z.enum(["active", "follow_up_required", "completed", "archived"]),
});

type CreateUnderDoctorValues = z.infer<typeof createUnderDoctorSchema>;

function AddDoctorPatientModal({
  open,
  onClose,
  doctorId,
  doctorName,
  assignedIds,
}: {
  open: boolean;
  onClose: () => void;
  doctorId: string;
  doctorName: string;
  assignedIds: Set<string>;
}) {
  const [mode, setMode] = useState<"create" | "assign">("create");
  const [selectedPatientId, setSelectedPatientId] = useState("");
  const queryClient = useQueryClient();

  const existingPatientsQuery = useQuery({
    queryKey: ["patients", "assign-candidates"],
    queryFn: () => apiFetch<User[]>("/patients", { query: { limit: 100, status: "active" } }),
    enabled: open && mode === "assign",
  });

  const availablePatients = (existingPatientsQuery.data?.data || []).filter((p) => !assignedIds.has(p._id));

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateUnderDoctorValues>({
    resolver: zodResolver(createUnderDoctorSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      password: "",
      dateOfBirth: "",
      gender: "",
      condition: "",
      careStatus: "active",
    },
  });

  const addMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      api(`/doctors/${doctorId}/patients`, { method: "POST", body: payload }),
    onSuccess: () => {
      toast.success(mode === "create" ? "Patient created under doctor" : "Patient assigned to doctor");
      queryClient.invalidateQueries({ queryKey: ["doctor", doctorId] });
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      reset();
      setSelectedPatientId("");
      onClose();
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const submitCreate = handleSubmit((values) => {
    addMutation.mutate({
      ...values,
      dateOfBirth: values.dateOfBirth || undefined,
    });
  });

  function submitAssign() {
    if (!selectedPatientId) {
      toast.error("Select a patient to assign");
      return;
    }
    addMutation.mutate({ patientId: selectedPatientId });
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Add patient to doctor"
      description={`Add a new patient or assign an existing patient directly under ${doctorName}.`}
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={addMutation.isPending}>Cancel</Button>
          {mode === "create" ? (
            <Button onClick={submitCreate} loading={addMutation.isPending}>
              <UserPlus /> Create & assign
            </Button>
          ) : (
            <Button onClick={submitAssign} loading={addMutation.isPending} disabled={!selectedPatientId}>
              <Plus /> Assign patient
            </Button>
          )}
        </>
      }
    >
      <div className="space-y-4">
        <Tabs
          value={mode}
          onChange={(val) => setMode(val as "create" | "assign")}
          items={[
            { value: "create", label: "New patient" },
            { value: "assign", label: "Existing patient" },
          ]}
        />

        {mode === "create" ? (
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={submitCreate}>
            <Field label="Full name" error={errors.fullName?.message} required>
              <Input placeholder="Alex Morgan" {...register("fullName")} />
            </Field>
            <Field label="Email" error={errors.email?.message} required>
              <Input type="email" placeholder="alex@example.com" {...register("email")} />
            </Field>
            <Field label="Phone" error={errors.phone?.message}>
              <Input placeholder="+1 415 555 0100" {...register("phone")} />
            </Field>
            <Field label="Account password" error={errors.password?.message} required>
              <Input type="password" autoComplete="new-password" placeholder="At least 8 characters" {...register("password")} />
            </Field>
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
              <Input list="doctor-patient-conditions" placeholder="e.g. Hypertension" {...register("condition")} />
              <datalist id="doctor-patient-conditions">
                {COMMON_CONDITIONS.map((item) => <option key={item} value={item} />)}
              </datalist>
            </Field>
            <Field label="Care status">
              <Select {...register("careStatus")}>
                {CARE_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
              </Select>
            </Field>
          </form>
        ) : (
          <div className="space-y-3">
            {existingPatientsQuery.isLoading ? (
              <Skeleton className="h-11 w-full" />
            ) : availablePatients.length ? (
              <Field label="Select existing patient">
                <Select value={selectedPatientId} onChange={(event) => setSelectedPatientId(event.target.value)}>
                  <option value="">Choose a patient...</option>
                  {availablePatients.map((patient) => (
                    <option key={patient._id} value={patient._id}>
                      {patient.fullName} ({patient.email})
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <EmptyState
                icon={Users}
                title="All active patients assigned"
                description="Create a new patient record instead using the New patient tab."
              />
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

export default function AdminDoctorDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id || "";
  const queryClient = useQueryClient();

  const [tab, setTab] = useState("patients");
  const [search, setSearch] = useState("");
  const [careStatus, setCareStatus] = useState("");
  const [patientPage, setPatientPage] = useState(1);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [removingPatient, setRemovingPatient] = useState<User | null>(null);
  const debouncedSearch = useDebounce(search);

  const doctorQuery = useQuery({
    queryKey: ["doctor", id, "admin"],
    queryFn: () => api<Doctor>(`/doctors/${id}`),
    enabled: Boolean(id),
  });

  const patientsQuery = useQuery({
    queryKey: ["doctor", id, "patients", { page: patientPage, search: debouncedSearch, careStatus }],
    queryFn: () =>
      apiFetch<User[]>(`/doctors/${id}/patients`, {
        query: { page: patientPage, limit: 10, search: debouncedSearch, careStatus },
      }),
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

  const removeMutation = useMutation({
    mutationFn: (patientId: string) =>
      api(`/doctors/${id}/patients/${patientId}`, { method: "DELETE" }),
    onSuccess: () => {
      toast.success("Patient removed from doctor's list");
      queryClient.invalidateQueries({ queryKey: ["doctor", id] });
      queryClient.invalidateQueries({ queryKey: ["patients"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
      setRemovingPatient(null);
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const doctor = doctorQuery.data;
  const patients = patientsQuery.data?.data || [];
  const patientsMeta = patientsQuery.data?.meta;
  const followers = followersQuery.data?.data || [];
  const articles = articlesQuery.data?.data || [];
  const assignedIds = new Set(patients.map((patient) => patient._id));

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
            <Button onClick={() => setAddModalOpen(true)}>
              <UserPlus /> Add patient
            </Button>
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

        <div className="min-w-0 space-y-4">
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
            <p className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Account note</p>
            <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
              Doctor accounts are provisioned by administrators. You can add new patients directly under this doctor or
              remove patients from their list here.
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
              { value: "patients", label: "Assigned patients", count: patientsMeta?.total ?? patients.length },
              { value: "followers", label: "Followers", count: followers.length },
              { value: "articles", label: "Articles", count: articles.length },
            ]}
          />
          {tab === "patients" ? (
            <Button size="sm" onClick={() => setAddModalOpen(true)}>
              <Plus /> Add patient
            </Button>
          ) : null}
        </CardHeader>
        <CardContent className="p-0 pt-4">
          {tab === "patients" ? (
            <>
              <div className="mb-4 flex flex-col gap-2 px-5 sm:flex-row">
                <SearchInput
                  value={search}
                  onChange={(value) => { setSearch(value); setPatientPage(1); }}
                  placeholder="Search assigned patients..."
                  className="sm:max-w-xs"
                />
                <Select
                  value={careStatus}
                  onChange={(event) => { setCareStatus(event.target.value); setPatientPage(1); }}
                  className="sm:w-48"
                >
                  <option value="">All care statuses</option>
                  {CARE_STATUSES.map((status) => <option key={status} value={status}>{titleCase(status)}</option>)}
                </Select>
              </div>
              {patients.length ? (
                <>
                  <Table>
                    <THead>
                      <TR>
                        <TH>Patient</TH>
                        <TH>Condition</TH>
                        <TH>Care status</TH>
                        <TH>Added</TH>
                        <TH className="text-right">Actions</TH>
                      </TR>
                    </THead>
                    <TBody>
                      {patients.map((patient) => (
                        <TR key={patient._id}>
                          <TD>
                            <div className="flex items-center gap-2.5">
                              <Avatar src={patient.avatar} name={patient.fullName} size={32} />
                              <div className="min-w-0">
                                <p className="truncate text-sm font-semibold text-slate-800">{patient.fullName}</p>
                                <p className="truncate text-[11px] text-slate-400">{patient.email}</p>
                              </div>
                            </div>
                          </TD>
                          <TD>
                            {patient.patientProfile?.condition ? (
                              <Badge tone="slate">{patient.patientProfile.condition}</Badge>
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </TD>
                          <TD><CareStatusBadge status={patient.patientProfile?.careStatus} /></TD>
                          <TD>{formatDate(patient.createdAt)}</TD>
                          <TD>
                            <div className="flex items-center justify-end gap-1">
                              <Link
                                href={`/admin/patients/${patient._id}`}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-teal-700"
                                aria-label="View patient"
                              >
                                <Eye className="h-4 w-4" />
                              </Link>
                              <button
                                type="button"
                                onClick={() => setRemovingPatient(patient)}
                                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-600"
                                aria-label="Remove patient from doctor"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </div>
                          </TD>
                        </TR>
                      ))}
                    </TBody>
                  </Table>
                  {patientsMeta ? (
                    <Pagination
                      page={patientsMeta.page}
                      totalPages={patientsMeta.totalPages}
                      total={patientsMeta.total}
                      limit={patientsMeta.limit}
                      onPageChange={setPatientPage}
                    />
                  ) : null}
                </>
              ) : (
                <EmptyState
                  icon={Users}
                  title="No assigned patients"
                  description="Add a new patient directly under this doctor or assign an existing patient."
                  action={<Button size="sm" onClick={() => setAddModalOpen(true)}><UserPlus /> Add patient</Button>}
                />
              )}
            </>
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

      <AddDoctorPatientModal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        doctorId={doctor._id}
        doctorName={doctor.fullName}
        assignedIds={assignedIds}
      />

      <ConfirmDialog
        open={Boolean(removingPatient)}
        onClose={() => setRemovingPatient(null)}
        onConfirm={() => removingPatient && removeMutation.mutate(removingPatient._id)}
        title="Remove patient from doctor?"
        description={`${removingPatient?.fullName || "This patient"} will be removed from ${doctor.fullName}'s assigned patient list. Their patient account remains available under Patients.`}
        confirmLabel="Remove from list"
        loading={removeMutation.isPending}
      />
    </div>
  );
}
