"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Clock,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  Power,
  Stethoscope,
  Users,
  CalendarDays,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatTime } from "@/lib/utils";
import type { Branch, Organization } from "@/types";

interface BranchFormState {
  id?: string;
  name: string;
  code: string;
  address: string;
  city: string;
  phone: string;
  email: string;
  openTime: string;
  closeTime: string;
  timezone: string;
  isActive: boolean;
}

const EMPTY_FORM: BranchFormState = {
  name: "",
  code: "",
  address: "",
  city: "",
  phone: "",
  email: "",
  openTime: "08:00",
  closeTime: "22:00",
  timezone: "Asia/Dhaka",
  isActive: true,
};

function BranchFormFields({
  form,
  setForm,
  mode,
}: {
  form: BranchFormState;
  setForm: (next: BranchFormState) => void;
  mode: "admin" | "manager";
}) {
  const isEdit = Boolean(form.id);
  return (
    <div className="space-y-4">
      {mode === "admin" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Branch name" htmlFor="branch-name" required>
            <Input id="branch-name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Uttara Branch" />
          </Field>
          <Field label="Branch code" htmlFor="branch-code" required hint={isEdit ? "Code is a permanent identifier and cannot be changed." : "Short uppercase code used on invoices and reports, e.g. DHK-UTR."}>
            <Input
              id="branch-code"
              value={form.code}
              onChange={(event) => setForm({ ...form, code: event.target.value.toUpperCase() })}
              placeholder="DHK-UTR"
              disabled={isEdit}
              maxLength={20}
            />
          </Field>
        </div>
      ) : null}

      <Field label="Street address" htmlFor="branch-address" required>
        <Input id="branch-address" value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} placeholder="House, road, area" />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="City" htmlFor="branch-city" required>
          <Input id="branch-city" value={form.city} onChange={(event) => setForm({ ...form, city: event.target.value })} placeholder="Dhaka" />
        </Field>
        <Field label="Phone" htmlFor="branch-phone">
          <Input id="branch-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+880 2 5555 0100" />
        </Field>
        <Field label="Email" htmlFor="branch-email" className="sm:col-span-2">
          <Input id="branch-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="branch@careguid.com" />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Opening time" htmlFor="branch-open" required hint="24-hour clock (HH:mm).">
          <Input id="branch-open" type="time" value={form.openTime} onChange={(event) => setForm({ ...form, openTime: event.target.value })} />
        </Field>
        <Field label="Closing time" htmlFor="branch-close" required hint="Must be after opening time.">
          <Input id="branch-close" type="time" value={form.closeTime} onChange={(event) => setForm({ ...form, closeTime: event.target.value })} />
        </Field>
      </div>

      {mode === "admin" ? (
        <>
          <Field label="Timezone" htmlFor="branch-timezone" hint="IANA timezone used for schedules, slots and reports.">
            <Input id="branch-timezone" value={form.timezone} onChange={(event) => setForm({ ...form, timezone: event.target.value })} placeholder="Asia/Dhaka" />
          </Field>
          {isEdit ? (
            <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-3">
              <input
                type="checkbox"
                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-teal-600"
                checked={form.isActive}
                onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
              />
              <span>
                <span className="block text-xs font-semibold text-slate-800">Branch is active</span>
                <span className="mt-0.5 block text-[11px] text-slate-500">
                  Inactive branches disappear from public listings, block new bookings and hide their doctors from public search. Existing records are preserved.
                </span>
              </span>
            </label>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

/* ------------------------------ Admin: branches ---------------------------- */

export function BranchesAdminWorkspace() {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<BranchFormState | null>(null);
  const [toggleBranch, setToggleBranch] = useState<Branch | null>(null);

  const branchesQuery = useQuery({
    queryKey: ["branches", "admin"],
    queryFn: () => apiFetch<Branch[]>("/branches/admin").then((r) => r.data),
  });

  const branches = branchesQuery.data || [];

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["branches"] });
  }

  const saveMutation = useMutation({
    mutationFn: (state: BranchFormState) => {
      if (state.name.trim().length < 2) throw new Error("Enter a branch name");
      if (!state.id && state.code.trim().length < 2) throw new Error("Enter a branch code (at least 2 characters)");
      if (state.address.trim().length < 3) throw new Error("Enter the street address");
      if (state.city.trim().length < 2) throw new Error("Enter the city");
      if (!state.openTime || !state.closeTime) throw new Error("Set opening and closing times");
      if (state.closeTime <= state.openTime) throw new Error("Closing time must be after opening time");
      const base = {
        address: state.address.trim(),
        city: state.city.trim(),
        phone: state.phone.trim(),
        email: state.email.trim(),
        openTime: state.openTime,
        closeTime: state.closeTime,
      };
      if (state.id) {
        return api(`/branches/${state.id}`, {
          method: "PATCH",
          body: { ...base, name: state.name.trim(), timezone: state.timezone.trim(), isActive: state.isActive },
        });
      }
      return api("/branches", {
        method: "POST",
        body: { ...base, name: state.name.trim(), code: state.code.trim(), timezone: state.timezone.trim() || undefined },
      });
    },
    onSuccess: (_data, state) => {
      toast.success(state.id ? "Branch updated" : "Branch created");
      setForm(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const toggleMutation = useMutation({
    mutationFn: (branch: Branch) => api(`/branches/${branch.id}`, { method: "PATCH", body: { isActive: !branch.isActive } }),
    onSuccess: (_data, branch) => {
      toast.success(branch.isActive ? "Branch deactivated" : "Branch activated");
      setToggleBranch(null);
      invalidate();
    },
    onError: (error) => {
      setToggleBranch(null);
      toast.error(errorMessage(error));
    },
  });

  return (
    <div>
      <PageHeader
        eyebrow="Organization"
        title="Branches"
        description="Create and manage CarePoint branches. Each branch keeps its own staff, doctor assignments, schedules, appointments, invoices and audit history."
        actions={
          <Button
            onClick={() => {
              setForm({ ...EMPTY_FORM });
            }}
          >
            <Plus /> Add branch
          </Button>
        }
      />

      <QueryState
        isLoading={branchesQuery.isLoading}
        error={branchesQuery.error}
        onRetry={() => branchesQuery.refetch()}
        skeleton={
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        }
      >
        {branches.length === 0 ? (
          <Card>
            <EmptyState
              icon={Building2}
              title="No branches yet"
              description="Create your first branch to start assigning doctors and staff."
              action={
                <Button onClick={() => setForm({ ...EMPTY_FORM })}>
                  <Plus /> Add branch
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
            {branches.map((branch) => {
              const counts = branch._count;
              return (
                <Card key={branch.id} className="flex flex-col p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                        <Building2 className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-slate-900">{branch.name}</h3>
                        <p className="mt-0.5 font-mono text-[11px] text-teal-700">{branch.code}</p>
                      </div>
                    </div>
                    <Badge tone={branch.isActive ? "green" : "slate"} dot>
                      {branch.isActive ? "Active" : "Inactive"}
                    </Badge>
                  </div>

                  <div className="mt-4 space-y-1.5 text-xs text-slate-600">
                    <p className="flex items-start gap-2">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        {branch.address}, {branch.city}
                      </span>
                    </p>
                    <p className="flex items-center gap-2">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                      <span>
                        {formatTime(branch.openTime)} – {formatTime(branch.closeTime)} · {branch.timezone}
                      </span>
                    </p>
                    {branch.phone ? (
                      <p className="flex items-center gap-2">
                        <Phone className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {branch.phone}
                      </p>
                    ) : null}
                    {branch.email ? (
                      <p className="flex items-center gap-2">
                        <Mail className="h-3.5 w-3.5 shrink-0 text-slate-400" /> {branch.email}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-2.5">
                    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Users className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span className="truncate">Staff</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{counts?.staff ?? 0}</p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <Stethoscope className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span className="truncate">Doctors</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{counts?.doctorAssignments ?? 0}</p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span className="truncate">Appointments</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{counts?.appointments ?? 0}</p>
                    </div>
                    <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/80 px-3 py-2.5">
                      <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                        <ReceiptText className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                        <span className="truncate">Invoices</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-slate-900">{counts?.invoices ?? 0}</p>
                    </div>
                  </div>

                  <div className="mt-auto flex gap-2 pt-4">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1"
                      onClick={() =>
                        setForm({
                          id: branch.id,
                          name: branch.name,
                          code: branch.code,
                          address: branch.address,
                          city: branch.city,
                          phone: branch.phone || "",
                          email: branch.email || "",
                          openTime: branch.openTime,
                          closeTime: branch.closeTime,
                          timezone: branch.timezone || "Asia/Dhaka",
                          isActive: branch.isActive,
                        })
                      }
                    >
                      <Pencil /> Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className={branch.isActive ? "text-red-600 hover:bg-red-50 hover:text-red-700" : "text-emerald-700 hover:bg-emerald-50"}
                      onClick={() => setToggleBranch(branch)}
                    >
                      <Power /> {branch.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </QueryState>

      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit branch" : "Add branch"}
        description={
          form?.id
            ? "Update branch details, opening hours, timezone or active status."
            : "New branches start active immediately. Assign doctors and staff after creating the branch."
        }
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setForm(null)} disabled={saveMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} onClick={() => form && saveMutation.mutate(form)}>
              {form?.id ? "Save changes" : "Create branch"}
            </Button>
          </>
        }
      >
        {form ? <BranchFormFields form={form} setForm={setForm} mode="admin" /> : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(toggleBranch)}
        onClose={() => setToggleBranch(null)}
        onConfirm={() => toggleBranch && toggleMutation.mutate(toggleBranch)}
        title={toggleBranch?.isActive ? "Deactivate branch" : "Activate branch"}
        description={
          toggleBranch?.isActive
            ? `Deactivate ${toggleBranch?.name || "this branch"}? It will be hidden from public listings, new bookings will be rejected and its doctors will not appear in public search. Existing appointments, invoices and audit history are preserved, and staff accounts are not suspended.`
            : `Activate ${toggleBranch?.name || "this branch"}? It will become available for public listings, doctor assignments and new bookings during its opening hours.`
        }
        confirmLabel={toggleBranch?.isActive ? "Deactivate branch" : "Activate branch"}
        tone={toggleBranch?.isActive ? "danger" : "primary"}
        loading={toggleMutation.isPending}
      />
    </div>
  );
}

/* --------------------------- Manager: branch settings ---------------------- */

export function BranchSettingsWorkspace() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const organizationQuery = useQuery({
    queryKey: ["public-organization"],
    queryFn: () => apiFetch<Organization>("/public/organization").then((r) => r.data),
    staleTime: 5 * 60_000,
  });
  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches").then((r) => r.data),
  });

  const branch = (branchesQuery.data || []).find((b) => b.id === user?.branchId) || null;
  const organization = organizationQuery.data;

  const [form, setForm] = useState<BranchFormState | null>(null);

  const currentForm: BranchFormState | null =
    form ||
    (branch
      ? {
          id: branch.id,
          name: branch.name,
          code: branch.code,
          address: branch.address,
          city: branch.city,
          phone: branch.phone || "",
          email: branch.email || "",
          openTime: branch.openTime,
          closeTime: branch.closeTime,
          timezone: branch.timezone || "Asia/Dhaka",
          isActive: branch.isActive,
        }
      : null);

  const saveMutation = useMutation({
    mutationFn: (state: BranchFormState) => {
      if (!branch) throw new Error("Your account is not linked to a branch");
      if (state.address.trim().length < 3) throw new Error("Enter the street address");
      if (state.city.trim().length < 2) throw new Error("Enter the city");
      if (!state.openTime || !state.closeTime) throw new Error("Set opening and closing times");
      if (state.closeTime <= state.openTime) throw new Error("Closing time must be after opening time");
      return api(`/branches/${branch.id}`, {
        method: "PATCH",
        body: {
          address: state.address.trim(),
          city: state.city.trim(),
          phone: state.phone.trim(),
          email: state.email.trim(),
          openTime: state.openTime,
          closeTime: state.closeTime,
        },
      });
    },
    onSuccess: () => {
      toast.success("Branch settings saved");
      queryClient.invalidateQueries({ queryKey: ["branches"] });
      queryClient.invalidateQueries({ queryKey: ["public-organization"] });
      setForm(null);
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div>
      <PageHeader
        eyebrow="Branch governance"
        title="Branch settings"
        description="Keep your branch's address, contact details and opening hours up to date. Opening hours bound every doctor schedule window and booking slot at this branch."
      />

      <QueryState
        isLoading={branchesQuery.isLoading || organizationQuery.isLoading}
        error={branchesQuery.error || organizationQuery.error}
        onRetry={() => {
          branchesQuery.refetch();
          organizationQuery.refetch();
        }}
        skeleton={<div className="h-80 animate-pulse rounded-2xl bg-white" />}
      >
        {!branch || !currentForm ? (
          <Card>
            <EmptyState
              icon={Building2}
              title="No branch linked to your account"
              description="Your manager account is not assigned to an active branch. Contact a super admin to fix your branch assignment."
            />
          </Card>
        ) : (
          <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
            <Card className="p-5">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">{branch.name}</h2>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Branch code <span className="font-mono font-semibold text-teal-700">{branch.code}</span> · name, code, timezone and active status are managed by a super admin.
                  </p>
                </div>
                <Badge tone="green" dot>
                  Active
                </Badge>
              </div>
              <BranchFormFields form={currentForm} setForm={setForm} mode="manager" />
              <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
                <Button variant="outline" disabled={!form || saveMutation.isPending} onClick={() => setForm(null)}>
                  Reset
                </Button>
                <Button loading={saveMutation.isPending} disabled={!form} onClick={() => saveMutation.mutate(currentForm)}>
                  Save branch settings
                </Button>
              </div>
            </Card>

            <div className="space-y-5">
              <Card className="p-5">
                <h3 className="text-sm font-semibold text-slate-900">Current opening hours</h3>
                <p className="mt-0.5 text-xs text-slate-500">Used to validate doctor schedules and booking slots.</p>
                <div className="mt-4 flex items-center gap-4 rounded-2xl bg-teal-50/70 p-4 ring-1 ring-teal-100">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-teal-700 shadow-sm">
                    <Clock className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-lg font-semibold tracking-tight text-teal-900">
                      {formatTime(branch.openTime)} – {formatTime(branch.closeTime)}
                    </p>
                    <p className="text-[11px] text-teal-800/80">Daily · Timezone {branch.timezone || "Asia/Dhaka"}</p>
                  </div>
                </div>
                <ul className="mt-4 space-y-2 text-xs leading-relaxed text-slate-600">
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                    Schedule windows outside these hours are rejected by the API.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                    Shortening hours does not cancel existing appointments, but slots outside the new hours become unavailable for new bookings.
                  </li>
                  <li className="flex gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />
                    For holidays or one-off changes, ask doctors to add a date-specific exception or an approved leave.
                  </li>
                </ul>
              </Card>

              <Card className="p-5">
                <h3 className="text-sm font-semibold text-slate-900">Organization</h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Name</dt>
                    <dd className="text-right font-medium text-slate-800">{organization?.name || "CareGuid"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Currency</dt>
                    <dd className="text-right font-medium text-slate-800">{organization?.currency || "BDT"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt className="text-slate-500">Timezone</dt>
                    <dd className="text-right font-medium text-slate-800">{organization?.timezone || "Asia/Dhaka"}</dd>
                  </div>
                  {organization?.phone ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Phone</dt>
                      <dd className="text-right font-medium text-slate-800">{organization.phone}</dd>
                    </div>
                  ) : null}
                  {organization?.email ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Email</dt>
                      <dd className="text-right font-medium text-slate-800">{organization.email}</dd>
                    </div>
                  ) : null}
                  {organization?.address ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-slate-500">Head office</dt>
                      <dd className="text-right font-medium text-slate-800">{organization.address}</dd>
                    </div>
                  ) : null}
                </dl>
              </Card>
            </div>
          </div>
        )}
      </QueryState>
    </div>
  );
}
