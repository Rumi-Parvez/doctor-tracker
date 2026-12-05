"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { ShieldCheck, UserCog } from "lucide-react";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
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
import { AccountStatusBadge, RoleBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { api, apiFetch } from "@/lib/api";
import { formatDate, timeAgo } from "@/lib/utils";
import type { Role, User } from "@/types";

export default function AdminUsersPage() {
  const [search, setSearch] = useState("");
  const [role, setRole] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [managing, setManaging] = useState<User | null>(null);
  const [nextRole, setNextRole] = useState<Role>("patient");
  const [nextStatus, setNextStatus] = useState<User["status"]>("active");
  const debouncedSearch = useDebounce(search);
  const queryClient = useQueryClient();

  useEffect(() => setPage(1), [debouncedSearch, role, status]);

  const { data, isLoading } = useQuery({
    queryKey: ["users", "admin", { page, search: debouncedSearch, role, status }],
    queryFn: () =>
      apiFetch<User[]>("/users", {
        query: { page, limit: 10, search: debouncedSearch, role, status },
      }),
  });

  useEffect(() => {
    if (managing) {
      setNextRole(managing.role);
      setNextStatus(managing.status);
    }
  }, [managing]);

  const statusMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) =>
      api(`/users/${id}/status`, { method: "PATCH", body: { status: value } }),
    onSuccess: () => {
      toast.success("Account status updated");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const roleMutation = useMutation({
    mutationFn: ({ id, value }: { id: string; value: string }) =>
      api(`/users/${id}/role`, { method: "PATCH", body: { role: value } }),
    onSuccess: () => {
      toast.success("Account role updated");
      queryClient.invalidateQueries({ queryKey: ["users"] });
      queryClient.invalidateQueries({ queryKey: ["analytics", "admin"] });
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const users = data?.data || [];
  const meta = data?.meta;
  const busy = statusMutation.isPending || roleMutation.isPending;

  async function saveChanges() {
    if (!managing) return;
    try {
      if (nextStatus !== managing.status) {
        await statusMutation.mutateAsync({ id: managing._id, value: nextStatus });
      }
      if (nextRole !== managing.role && managing.role !== "admin") {
        await roleMutation.mutateAsync({ id: managing._id, value: nextRole });
      }
      setManaging(null);
    } catch {
      // Errors are surfaced by each mutation toast.
    }
  }

  return (
    <div>
      <PageHeader
        eyebrow="Access control"
        title="User management"
        description="Review every account, change roles, and suspend access when needed."
        icon={UserCog}
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <SearchInput value={search} onChange={setSearch} placeholder="Search by name, email, or phone..." className="sm:max-w-xs" />
        <Select value={role} onChange={(event) => setRole(event.target.value)} className="sm:w-40">
          <option value="">All roles</option>
          <option value="admin">Admin</option>
          <option value="doctor">Doctor</option>
          <option value="patient">Patient</option>
        </Select>
        <Select value={status} onChange={(event) => setStatus(event.target.value)} className="sm:w-40">
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
          <option value="pending">Pending</option>
        </Select>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : users.length ? (
          <>
            <Table>
              <THead>
                <TR>
                  <TH>Account</TH>
                  <TH>Role</TH>
                  <TH>Status</TH>
                  <TH>Last login</TH>
                  <TH>Joined</TH>
                  <TH className="text-right">Manage</TH>
                </TR>
              </THead>
              <TBody>
                {users.map((account) => (
                  <TR key={account._id}>
                    <TD>
                      <div className="flex items-center gap-2.5">
                        <Avatar src={account.avatar} name={account.fullName} size={36} />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-800">{account.fullName}</p>
                          <p className="truncate text-[11px] text-slate-400">{account.email}</p>
                        </div>
                      </div>
                    </TD>
                    <TD><RoleBadge role={account.role} /></TD>
                    <TD><AccountStatusBadge status={account.status} /></TD>
                    <TD><span className="text-xs text-slate-500">{account.lastLoginAt ? timeAgo(account.lastLoginAt) : "Never"}</span></TD>
                    <TD><span className="text-xs text-slate-500">{formatDate(account.createdAt)}</span></TD>
                    <TD className="text-right">
                      <Button variant="outline" size="sm" onClick={() => setManaging(account)}>
                        Manage
                      </Button>
                    </TD>
                  </TR>
                ))}
              </TBody>
            </Table>
            {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} /> : null}
          </>
        ) : (
          <EmptyState icon={UserCog} title="No accounts found" description="Try a different search or filter." />
        )}
      </Card>

      <Modal
        open={Boolean(managing)}
        onClose={() => setManaging(null)}
        title="Manage account"
        description={managing ? `${managing.fullName} · ${managing.email}` : ""}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setManaging(null)} disabled={busy}>Cancel</Button>
            <Button onClick={saveChanges} loading={busy}>Save changes</Button>
          </>
        }
      >
        {managing ? (
          <div className="space-y-4">
            <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
              <Avatar src={managing.avatar} name={managing.fullName} size={44} />
              <div>
                <p className="text-sm font-semibold text-slate-900">{managing.fullName}</p>
                <div className="mt-1 flex gap-1.5">
                  <RoleBadge role={managing.role} />
                  <AccountStatusBadge status={managing.status} />
                </div>
              </div>
            </div>

            {managing.role === "admin" ? (
              <div className="flex items-start gap-2 rounded-xl border border-amber-100 bg-amber-50 p-3 text-[11px] leading-relaxed text-amber-800">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" />
                Administrator roles and statuses are protected and cannot be changed from this screen.
              </div>
            ) : (
              <>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Role</label>
                  <Select value={nextRole} onChange={(event) => setNextRole(event.target.value as Role)}>
                    <option value="patient">Patient</option>
                    <option value="doctor">Doctor</option>
                  </Select>
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Changing to doctor creates a blank doctor profile; changing to patient removes follow relationships where this account was a doctor.
                  </p>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">Account status</label>
                  <Select value={nextStatus} onChange={(event) => setNextStatus(event.target.value as User["status"])}>
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                    <option value="pending">Pending</option>
                  </Select>
                </div>
              </>
            )}
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
