"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  UserCog,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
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
  Table,
  TBody,
  TD,
  TH,
  THead,
  TR,
} from "@/components/ui-kit";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, roleLabel } from "@/lib/utils";
import type { Branch, Role, User } from "@/types";

const ALL_ROLES: Role[] = ["BRANCH_MANAGER", "RECEPTIONIST", "LAB_TECHNICIAN", "LAB_REVIEWER", "ACCOUNTANT"];
const MANAGER_ROLES: Role[] = ["RECEPTIONIST", "LAB_TECHNICIAN", "LAB_REVIEWER", "ACCOUNTANT"];

interface StaffFormState {
  id?: string;
  fullName: string;
  email: string;
  password: string;
  phone: string;
  role: Role;
  branchId: string;
}

function generatePassword() {
  const digits = Math.floor(1000 + Math.random() * 9000);
  return `Staff@${digits}`;
}

const ROLE_HINTS: Partial<Record<Role, string>> = {
  BRANCH_MANAGER: "Runs one branch: doctors, staff, schedules, leaves, billing and moderation.",
  RECEPTIONIST: "Front desk: booking, check-in, queue, patient records, invoices and lab orders.",
  LAB_TECHNICIAN: "Laboratory bench: sample collection, result entry and submitting reports.",
  LAB_REVIEWER: "Reviews submitted lab reports and approves or rejects them before publication.",
  ACCOUNTANT: "Billing office: invoices, payments, refunds and revenue analytics.",
};

export function UsersWorkspace() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isSuperAdmin = user?.role === "SUPER_ADMIN";
  const manageableRoles = isSuperAdmin ? ALL_ROLES : MANAGER_ROLES;

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search);
  const [page, setPage] = useState(1);
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [branchFilter, setBranchFilter] = useState("");

  const [form, setForm] = useState<StaffFormState | null>(null);
  const [statusTarget, setStatusTarget] = useState<User | null>(null);

  const usersQuery = useQuery({
    queryKey: ["users", { page, search: debouncedSearch, role: roleFilter, status: statusFilter, branchId: branchFilter }],
    queryFn: () =>
      apiFetch<User[]>("/users", {
        query: {
          page,
          limit: 10,
          search: debouncedSearch || undefined,
          role: roleFilter || undefined,
          status: statusFilter || undefined,
          branchId: isSuperAdmin && branchFilter ? branchFilter : undefined,
        },
      }),
  });

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches").then((r) => r.data),
    enabled: isSuperAdmin,
    staleTime: 5 * 60_000,
  });

  const users = usersQuery.data?.data || [];
  const meta = usersQuery.data?.meta;
  const branches = branchesQuery.data || [];

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["users"] });
  }

  const saveMutation = useMutation({
    mutationFn: (state: StaffFormState) => {
      if (state.fullName.trim().length < 2) throw new Error("Enter the staff member's full name");
      if (!state.role) throw new Error("Select a role");
      if (state.id) {
        const body: Record<string, unknown> = {
          fullName: state.fullName.trim(),
          phone: state.phone.trim(),
        };
        if (isSuperAdmin) {
          body.role = state.role;
          if (state.branchId) body.branchId = state.branchId;
        }
        return api(`/users/${state.id}`, { method: "PATCH", body });
      }
      if (state.email.trim().length < 5) throw new Error("Enter a valid email address");
      if (state.password.length < 8) throw new Error("Password must be at least 8 characters");
      const branchId = isSuperAdmin ? state.branchId : user?.branchId || "";
      if (!branchId) throw new Error("Select the branch this staff member belongs to");
      return api("/users", {
        method: "POST",
        body: {
          fullName: state.fullName.trim(),
          email: state.email.trim(),
          password: state.password,
          phone: state.phone.trim(),
          role: state.role,
          branchId,
        },
      });
    },
    onSuccess: (_data, state) => {
      toast.success(state.id ? "Staff account updated" : "Staff account created");
      setForm(null);
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const statusMutation = useMutation({
    mutationFn: (target: User) =>
      api(`/users/${target.id}/status`, {
        method: "PATCH",
        body: { status: target.status === "ACTIVE" ? "SUSPENDED" : "ACTIVE" },
      }),
    onSuccess: (_data, target) => {
      toast.success(target.status === "ACTIVE" ? "Staff account suspended" : "Staff account reactivated");
      setStatusTarget(null);
      invalidate();
    },
    onError: (error) => {
      setStatusTarget(null);
      toast.error(errorMessage(error));
    },
  });

  function openCreate() {
    setForm({
      fullName: "",
      email: "",
      password: "",
      phone: "",
      role: manageableRoles[0],
      branchId: isSuperAdmin ? branches[0]?.id || "" : user?.branchId || "",
    });
  }

  function openEdit(staff: User) {
    setForm({
      id: staff.id,
      fullName: staff.fullName,
      email: staff.email,
      password: "",
      phone: staff.phone || "",
      role: staff.role,
      branchId: staff.branchId || "",
    });
  }

  const editRoles = form ? Array.from(new Set<Role>([...manageableRoles, form.role])) : manageableRoles;

  return (
    <div>
      <PageHeader
        eyebrow="Team"
        title={isSuperAdmin ? "Staff & users" : "Staff accounts"}
        description={
          isSuperAdmin
            ? "Provision accounts for branch managers, receptionists, lab technicians, lab reviewers and accountants. Patients register themselves; doctors are managed in the Doctors module."
            : "Create and manage non-clinical staff accounts for your branch. Only a super admin can change roles or move staff between branches."
        }
        actions={
          <Button onClick={openCreate} disabled={isSuperAdmin && !branches.length}>
            <Plus /> Add staff
          </Button>
        }
      />

      <Card className="mb-5 p-4">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search by name, email or phone…"
              className="pl-10"
              aria-label="Search staff"
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by role"
          >
            <option value="">All roles</option>
            {ALL_ROLES.map((role) => (
              <option key={role} value={role}>
                {roleLabel(role)}
              </option>
            ))}
          </Select>
          <Select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SUSPENDED">Suspended</option>
          </Select>
          {isSuperAdmin ? (
            <Select
              value={branchFilter}
              onChange={(event) => {
                setBranchFilter(event.target.value);
                setPage(1);
              }}
              aria-label="Filter by branch"
            >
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
          isLoading={usersQuery.isLoading}
          error={usersQuery.error}
          onRetry={() => usersQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-14 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {users.length === 0 ? (
            <EmptyState
              icon={UserCog}
              title={debouncedSearch || roleFilter || statusFilter || branchFilter ? "No staff match your filters" : "No staff accounts yet"}
              description={
                debouncedSearch || roleFilter || statusFilter || branchFilter
                  ? "Try clearing search or filters to see all staff accounts."
                  : "Create staff accounts so your team can sign in to their role workspaces."
              }
              action={
                !debouncedSearch && !roleFilter && !statusFilter && !branchFilter ? (
                  <Button onClick={openCreate} disabled={isSuperAdmin && !branches.length}>
                    <Plus /> Add staff
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <div className="hidden md:block">
                <Table>
                  <THead>
                    <TR>
                      <TH>Staff member</TH>
                      <TH>Role</TH>
                      <TH>Branch</TH>
                      <TH>Status</TH>
                      <TH>Joined</TH>
                      <TH className="text-right">Actions</TH>
                    </TR>
                  </THead>
                  <TBody>
                    {users.map((staff) => (
                      <TR key={staff.id}>
                        <TD>
                          <div className="flex items-center gap-3">
                            <Avatar src={staff.avatar} name={staff.fullName} size={36} />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-slate-900">
                                {staff.fullName}
                                {staff.id === user?.id ? <span className="ml-1.5 text-[11px] font-medium text-teal-700">(you)</span> : null}
                              </p>
                              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1">
                                  <Mail className="h-3 w-3" /> {staff.email}
                                </span>
                                {staff.phone ? (
                                  <span className="inline-flex items-center gap-1">
                                    <Phone className="h-3 w-3" /> {staff.phone}
                                  </span>
                                ) : null}
                              </p>
                            </div>
                          </div>
                        </TD>
                        <TD>
                          <Badge tone={staff.role === "BRANCH_MANAGER" ? "purple" : staff.role === "ACCOUNTANT" ? "blue" : "teal"}>{roleLabel(staff.role)}</Badge>
                        </TD>
                        <TD>
                          <span className="text-xs text-slate-600">{staff.branch?.name || "—"}</span>
                        </TD>
                        <TD>
                          <StatusBadge status={staff.status} />
                        </TD>
                        <TD>
                          <span className="text-xs text-slate-500">{formatDate(staff.createdAt)}</span>
                        </TD>
                        <TD>
                          <div className="flex justify-end gap-1.5">
                            <Button size="sm" variant="outline" onClick={() => openEdit(staff)}>
                              <Pencil /> Edit
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className={staff.status === "ACTIVE" ? "text-red-600 hover:bg-red-50 hover:text-red-700" : "text-emerald-700 hover:bg-emerald-50"}
                              disabled={staff.id === user?.id}
                              title={staff.id === user?.id ? "You cannot change your own account status" : undefined}
                              onClick={() => setStatusTarget(staff)}
                            >
                              {staff.status === "ACTIVE" ? (
                                <>
                                  <ShieldOff /> Suspend
                                </>
                              ) : (
                                <>
                                  <ShieldCheck /> Reactivate
                                </>
                              )}
                            </Button>
                          </div>
                        </TD>
                      </TR>
                    ))}
                  </TBody>
                </Table>
              </div>

              <div className="divide-y divide-slate-100 md:hidden">
                {users.map((staff) => (
                  <div key={staff.id} className="p-4">
                    <div className="flex items-start gap-3">
                      <Avatar src={staff.avatar} name={staff.fullName} size={40} />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {staff.fullName}
                          {staff.id === user?.id ? <span className="ml-1.5 text-[11px] font-medium text-teal-700">(you)</span> : null}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">{staff.email}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <Badge tone="teal">{roleLabel(staff.role)}</Badge>
                          <StatusBadge status={staff.status} />
                          {staff.branch?.name ? <Badge tone="slate">{staff.branch.name}</Badge> : null}
                        </div>
                      </div>
                    </div>
                    <div className="mt-3 flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(staff)}>
                        <Pencil /> Edit
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        disabled={staff.id === user?.id}
                        onClick={() => setStatusTarget(staff)}
                      >
                        {staff.status === "ACTIVE" ? (
                          <>
                            <ShieldOff /> Suspend
                          </>
                        ) : (
                          <>
                            <ShieldCheck /> Reactivate
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </QueryState>
        {meta && users.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      {/* Create / edit staff modal */}
      <Modal
        open={Boolean(form)}
        onClose={() => setForm(null)}
        title={form?.id ? "Edit staff account" : "Add staff account"}
        description={
          form?.id
            ? isSuperAdmin
              ? "Update contact details, role or branch assignment."
              : "Update contact details. Role and branch changes are reserved for super admins."
            : "Create a login for a team member. They will be signed in to the workspace that matches their role."
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setForm(null)} disabled={saveMutation.isPending}>
              Cancel
            </Button>
            <Button loading={saveMutation.isPending} onClick={() => form && saveMutation.mutate(form)}>
              {form?.id ? "Save changes" : "Create account"}
            </Button>
          </>
        }
      >
        {form ? (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="staff-name" required>
                <Input id="staff-name" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} placeholder="e.g. Farzana Yasmin" />
              </Field>
              <Field label="Phone" htmlFor="staff-phone">
                <Input id="staff-phone" value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} placeholder="+880 17…" />
              </Field>
              {!form.id ? (
                <>
                  <Field label="Email" htmlFor="staff-email" required>
                    <Input id="staff-email" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="name@careguid.com" autoComplete="off" />
                  </Field>
                  <Field label="Temporary password" htmlFor="staff-password" required hint="Minimum 8 characters.">
                    <div className="flex gap-2">
                      <Input id="staff-password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder="At least 8 characters" autoComplete="new-password" />
                      <Button type="button" variant="outline" size="md" onClick={() => setForm({ ...form, password: generatePassword() })}>
                        Generate
                      </Button>
                    </div>
                  </Field>
                </>
              ) : (
                <Field label="Email" htmlFor="staff-email-readonly" hint="Used as the login; it cannot be changed here." className="sm:col-span-2">
                  <Input id="staff-email-readonly" value={form.email} disabled />
                </Field>
              )}
              <Field
                label="Role"
                htmlFor="staff-role"
                required
                hint={!isSuperAdmin && form.id ? "Only super admins can change roles." : ROLE_HINTS[form.role]}
              >
                <Select id="staff-role" value={form.role} onChange={(event) => setForm({ ...form, role: event.target.value as Role })} disabled={!isSuperAdmin && Boolean(form.id)}>
                  {editRoles.map((role) => (
                    <option key={role} value={role}>
                      {roleLabel(role)}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field
                label="Branch"
                htmlFor="staff-branch"
                required
                hint={!isSuperAdmin ? "Staff accounts belong to your branch." : "Branch managers and branch staff are scoped to one branch."}
              >
                <Select
                  id="staff-branch"
                  value={isSuperAdmin ? form.branchId : user?.branchId || ""}
                  onChange={(event) => setForm({ ...form, branchId: event.target.value })}
                  disabled={!isSuperAdmin}
                >
                  <option value="">Select branch…</option>
                  {(isSuperAdmin ? branches : branches.filter((b) => b.id === user?.branchId)).map((branch) => (
                    <option key={branch.id} value={branch.id}>
                      {branch.name} ({branch.code})
                    </option>
                  ))}
                </Select>
              </Field>
            </div>
            {form.id === user?.id ? (
              <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
                You are editing your own account. Changing your role takes effect the next time your session loads; you cannot suspend yourself.
              </p>
            ) : null}
            {!form.id ? (
              <p className="flex items-start gap-2 rounded-xl bg-teal-50/70 px-3.5 py-2.5 text-[11px] leading-relaxed text-teal-800">
                <UserPlus className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Staff accounts are created active immediately. Share the temporary password securely — the staff member can change it from Profile &amp; security.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        onClose={() => setStatusTarget(null)}
        onConfirm={() => statusTarget && statusMutation.mutate(statusTarget)}
        title={statusTarget?.status === "ACTIVE" ? "Suspend staff account" : "Reactivate staff account"}
        description={
          statusTarget?.status === "ACTIVE"
            ? `Suspend ${statusTarget?.fullName || "this user"} (${statusTarget?.email || ""})? They will be signed out and cannot log in until reactivated. Historical records stay intact.`
            : `Reactivate ${statusTarget?.fullName || "this user"} (${statusTarget?.email || ""})? They will be able to sign in again with their existing password.`
        }
        confirmLabel={statusTarget?.status === "ACTIVE" ? "Suspend account" : "Reactivate account"}
        tone={statusTarget?.status === "ACTIVE" ? "danger" : "primary"}
        loading={statusMutation.isPending}
      />
    </div>
  );
}
