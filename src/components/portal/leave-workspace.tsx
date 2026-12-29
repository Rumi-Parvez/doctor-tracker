"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarOff, CalendarPlus, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  PageHeader,
  Pagination,
  Select,
  Tabs,
  Textarea,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, formatDateTime, toDateInput, todayStr } from "@/lib/utils";
import type { Branch, DoctorLeave } from "@/types";

const REVIEW_TABS = [
  { value: "PENDING", label: "Pending" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
  { value: "all", label: "All" },
];

export function LeavesWorkspace({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const isDoctor = user?.role === "DOCTOR";
  const doctorId = user?.doctorId || user?.doctor?.id || "";

  const [tab, setTab] = useState(isDoctor ? "all" : "PENDING");
  const [page, setPage] = useState(1);
  const [requestOpen, setRequestOpen] = useState(false);
  const [review, setReview] = useState<{ leave: DoctorLeave; action: "APPROVED" | "REJECTED" } | null>(null);
  const [reviewNote, setReviewNote] = useState("");

  const [startDate, setStartDate] = useState(todayStr());
  const [endDate, setEndDate] = useState(todayStr());
  const [reason, setReason] = useState("");
  const [branchId, setBranchId] = useState("");

  const leavesQuery = useQuery({
    queryKey: ["leaves", { tab, page }],
    queryFn: () =>
      apiFetch<DoctorLeave[]>("/leaves", {
        query: { page, limit: 10, status: tab === "all" ? undefined : tab },
      }),
  });

  const branchesQuery = useQuery({
    queryKey: ["branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    enabled: isDoctor && requestOpen,
    staleTime: 5 * 60_000,
  });

  const doctorBranchIds = (user?.doctor?.assignments || []).filter((a) => a.isActive).map((a) => a.branchId);
  const possibleBranches = (branchesQuery.data?.data || []).filter((b) => doctorBranchIds.includes(b.id));

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["leaves"] });
    queryClient.invalidateQueries({ queryKey: ["analytics"] });
  }

  const createMutation = useMutation({
    mutationFn: () => {
      if (!doctorId) throw new Error("Your account is not linked to a doctor profile");
      if (!startDate || !endDate) throw new Error("Choose start and end dates");
      if (endDate < startDate) throw new Error("End date must be on or after the start date");
      if (reason.trim().length < 3) throw new Error("Please provide a reason (at least 3 characters)");
      return api(`/doctors/${doctorId}/leaves`, {
        method: "POST",
        body: { startDate, endDate, reason: reason.trim(), ...(branchId ? { branchId } : {}) },
      });
    },
    onSuccess: () => {
      toast.success("Leave request submitted for approval");
      setRequestOpen(false);
      setReason("");
      setBranchId("");
      setTab("all");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const reviewMutation = useMutation({
    mutationFn: () => {
      if (!review) throw new Error("No leave request selected");
      if (review.action === "REJECTED" && reviewNote.trim().length < 2) throw new Error("Add a short note explaining the rejection");
      return api(`/leaves/${review.leave.id}`, {
        method: "PATCH",
        body: { status: review.action, note: reviewNote.trim() },
      });
    },
    onSuccess: () => {
      toast.success(review?.action === "APPROVED" ? "Leave approved" : "Leave rejected");
      setReview(null);
      setReviewNote("");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const rows = leavesQuery.data?.data || [];
  const meta = leavesQuery.data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow={isDoctor ? "Availability" : "Team"}
        title={title || "Doctor leaves"}
        description={
          description ||
          (isDoctor
            ? "Request time off and track approval status. Approved leave blocks new bookings for those dates."
            : "Review leave requests from doctors in your scope. Approving a leave blocks affected slots and notifies patients with bookings.")
        }
        actions={
          isDoctor && doctorId ? (
            <Button
              onClick={() => {
                setStartDate(todayStr());
                setEndDate(todayStr());
                setReason("");
                setBranchId("");
                setRequestOpen(true);
              }}
            >
              <CalendarPlus /> Request leave
            </Button>
          ) : undefined
        }
      />

      <Card className="mb-5 p-4">
        <Tabs
          items={isDoctor ? [{ value: "all", label: "All requests" }, ...REVIEW_TABS.slice(0, 3)] : REVIEW_TABS}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />
      </Card>

      <Card>
        <QueryState
          isLoading={leavesQuery.isLoading}
          error={leavesQuery.error}
          onRetry={() => leavesQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={CalendarOff}
              title={tab === "PENDING" ? "No pending leave requests" : "No leave requests found"}
              description={
                isDoctor
                  ? "When you need time off, submit a request with dates and a reason for your branch manager or admin to review."
                  : "Leave requests from doctors will appear here as they are submitted."
              }
              action={
                isDoctor && doctorId ? (
                  <Button
                    onClick={() => {
                      setStartDate(todayStr());
                      setEndDate(todayStr());
                      setReason("");
                      setBranchId("");
                      setRequestOpen(true);
                    }}
                  >
                    <CalendarPlus /> Request leave
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {rows.map((leave) => (
                <div key={leave.id} className="flex flex-col gap-4 p-4 sm:p-5 xl:flex-row xl:items-center xl:justify-between">
                  <div className="flex min-w-0 flex-1 items-start gap-3.5">
                    <Avatar src={leave.doctor?.user?.avatar} name={leave.doctor?.user?.fullName || "Doctor"} size={42} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {leave.doctor?.user?.fullName ? `Dr. ${leave.doctor.user.fullName}` : "Doctor"}
                        </p>
                        <StatusBadge status={leave.status} />
                        {leave.doctor?.specialization?.name ? <span className="text-[11px] text-slate-400">{leave.doctor.specialization.name}</span> : null}
                      </div>
                      <p className="mt-1 text-xs font-semibold text-teal-800">
                        {formatDate(leave.startDate)} → {formatDate(leave.endDate)}
                        {leave.branch?.name ? ` · ${leave.branch.name} branch` : " · All branches"}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-slate-600">Reason: {leave.reason}</p>
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Requested {formatDateTime(leave.createdAt)}
                        {leave.requestedBy?.fullName ? ` by ${leave.requestedBy.fullName}` : ""}
                        {leave.reviewedBy?.fullName ? ` · reviewed by ${leave.reviewedBy.fullName}` : ""}
                      </p>
                    </div>
                  </div>

                  {leave.status === "PENDING" && !isDoctor ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        size="sm"
                        variant="success"
                        onClick={() => {
                          setReviewNote("");
                          setReview({ leave, action: "APPROVED" });
                        }}
                      >
                        <CheckCircle2 /> Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                        onClick={() => {
                          setReviewNote("");
                          setReview({ leave, action: "REJECTED" });
                        }}
                      >
                        <XCircle /> Reject
                      </Button>
                    </div>
                  ) : leave.status === "PENDING" && isDoctor ? (
                    <span className="text-[11px] font-medium text-amber-700">Waiting for approval</span>
                  ) : (
                    <span className="text-[11px] text-slate-400">
                      {leave.reviewedBy?.fullName ? `Reviewed by ${leave.reviewedBy.fullName}` : leave.status === "APPROVED" ? "Approved" : "Rejected"}
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </QueryState>
        {meta && rows.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>

      {/* Doctor request modal */}
      <Modal
        open={requestOpen}
        onClose={() => setRequestOpen(false)}
        title="Request leave"
        description="Your request will be reviewed by a branch manager or super admin."
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setRequestOpen(false)} disabled={createMutation.isPending}>
              Cancel
            </Button>
            <Button loading={createMutation.isPending} onClick={() => createMutation.mutate()}>
              <CalendarPlus /> Submit request
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Start date" htmlFor="leave-start" required>
              <Input id="leave-start" type="date" min={toDateInput(new Date())} value={startDate} onChange={(event) => setStartDate(event.target.value)} />
            </Field>
            <Field label="End date" htmlFor="leave-end" required>
              <Input id="leave-end" type="date" min={startDate} value={endDate} onChange={(event) => setEndDate(event.target.value)} />
            </Field>
          </div>
          {possibleBranches.length > 0 ? (
            <Field label="Branch (optional)" htmlFor="leave-branch" hint="Leave blank to apply across all branches you are assigned to.">
              <Select id="leave-branch" value={branchId} onChange={(event) => setBranchId(event.target.value)}>
                <option value="">All my branches</option>
                {possibleBranches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name} ({branch.code})
                  </option>
                ))}
              </Select>
            </Field>
          ) : null}
          <Field label="Reason" htmlFor="leave-reason" required hint="Minimum 3 characters. Shown to the reviewer.">
            <Textarea id="leave-reason" value={reason} onChange={(event) => setReason(event.target.value)} placeholder="e.g. Medical conference in Singapore, 3 days." />
          </Field>
          <p className="rounded-xl bg-amber-50 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-800">
            If approved, slots on these dates are blocked for new bookings, and patients with existing appointments are notified to reschedule.
          </p>
        </div>
      </Modal>

      {/* Review modal */}
      <Modal
        open={Boolean(review)}
        onClose={() => {
          setReview(null);
          setReviewNote("");
        }}
        title={review?.action === "APPROVED" ? "Approve leave request" : "Reject leave request"}
        description={
          review
            ? `${review.leave.doctor?.user?.fullName ? `Dr. ${review.leave.doctor.user.fullName}` : "Doctor"} · ${formatDate(review.leave.startDate)} → ${formatDate(review.leave.endDate)}`
            : undefined
        }
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => { setReview(null); setReviewNote(""); }} disabled={reviewMutation.isPending}>
              Cancel
            </Button>
            <Button
              variant={review?.action === "APPROVED" ? "success" : "danger"}
              loading={reviewMutation.isPending}
              onClick={() => reviewMutation.mutate()}
            >
              {review?.action === "APPROVED" ? "Approve leave" : "Reject request"}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <p className="text-sm leading-relaxed text-slate-600">
            {review?.action === "APPROVED"
              ? "Approving marks the doctor unavailable on these dates. Patients with appointments in this window will be notified to reschedule."
              : "Rejecting closes the request. The doctor will be notified with your note."}
          </p>
          <Field
            label={review?.action === "APPROVED" ? "Reviewer note" : "Rejection reason"}
            htmlFor="leave-note"
            required={review?.action === "REJECTED"}
            hint={review?.action === "APPROVED" ? "Optional. Stored with the request." : "Minimum 2 characters."}
          >
            <Textarea
              id="leave-note"
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
              placeholder={review?.action === "APPROVED" ? "e.g. Approved — cover arranged with Dr. Kabir." : "e.g. Clinic is short-staffed that week; please pick another date."}
            />
          </Field>
        </div>
      </Modal>
    </div>
  );
}
