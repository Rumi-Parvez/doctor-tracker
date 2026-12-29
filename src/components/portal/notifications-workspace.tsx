"use client";

import { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bell,
  BellRing,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CheckCheck,
  ChevronRight,
  FlaskConical,
  ListOrdered,
  ReceiptText,
  UserRound,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { notificationHref } from "@/components/portal-nav";
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  Tabs,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { cn, timeAgo } from "@/lib/utils";
import type { NotificationItem } from "@/types";

const TYPE_ICONS: Record<string, LucideIcon> = {
  APPOINTMENT: CalendarDays,
  LAB: FlaskConical,
  BILLING: ReceiptText,
  QUEUE: ListOrdered,
  CONTENT: BookOpen,
  SCHEDULE: CalendarClock,
  WELCOME: UserRound,
};

function iconFor(notification: NotificationItem) {
  const type = (notification.type || "").toUpperCase();
  const key = Object.keys(TYPE_ICONS).find((prefix) => type.startsWith(prefix));
  return (key ? TYPE_ICONS[key] : Bell) || Bell;
}

export function NotificationsWorkspace() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("all");
  const [page, setPage] = useState(1);

  const notificationsQuery = useQuery({
    queryKey: ["notifications", "page", { tab, page }],
    queryFn: () =>
      apiFetch<NotificationItem[]>("/notifications", {
        query: { page, limit: 12, unread: tab === "unread" ? "true" : undefined },
      }),
    refetchInterval: 30_000,
  });

  const notifications = notificationsQuery.data?.data || [];
  const meta = notificationsQuery.data?.meta;
  const unread = Number(meta?.unreadCount || 0);

  function invalidate() {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
  }

  const markReadMutation = useMutation({
    mutationFn: (id: string) => api(`/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: invalidate,
    onError: (error) => toast.error(errorMessage(error)),
  });

  const markAllMutation = useMutation({
    mutationFn: () => api("/notifications/read-all", { method: "POST" }),
    onSuccess: () => {
      toast.success("All notifications marked as read");
      invalidate();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  function handleOpen(notification: NotificationItem) {
    if (!notification.readAt) markReadMutation.mutate(notification.id);
  }

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Notifications"
        description="Appointment updates, queue calls, lab report releases, billing receipts and care reminders — all in one place."
        actions={
          <Button variant="outline" onClick={() => markAllMutation.mutate()} disabled={unread === 0 || markAllMutation.isPending} loading={markAllMutation.isPending}>
            <CheckCheck /> Mark all as read{unread > 0 ? ` (${unread})` : ""}
          </Button>
        }
      />

      <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 p-4">
        <Tabs
          items={[
            { value: "all", label: "All notifications" },
            { value: "unread", label: "Unread", count: unread },
          ]}
          value={tab}
          onChange={(value) => {
            setTab(value);
            setPage(1);
          }}
        />
        <p className="text-[11px] text-slate-400">
          {unread > 0 ? `${unread} unread notification${unread === 1 ? "" : "s"}` : "You are all caught up"}
        </p>
      </Card>

      <Card>
        <QueryState
          isLoading={notificationsQuery.isLoading}
          error={notificationsQuery.error}
          onRetry={() => notificationsQuery.refetch()}
          skeleton={
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-20 animate-pulse rounded-xl bg-slate-100" />
              ))}
            </div>
          }
        >
          {notifications.length === 0 ? (
            <EmptyState
              icon={tab === "unread" ? CheckCheck : BellRing}
              title={tab === "unread" ? "No unread notifications" : "No notifications yet"}
              description={
                tab === "unread"
                  ? "You have read everything. Switch to All notifications to review earlier updates."
                  : "When appointments are confirmed, reports are published or invoices are paid, updates will show up here."
              }
              action={
                tab === "unread" ? (
                  <Button variant="outline" onClick={() => setTab("all")}>
                    View all notifications
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {notifications.map((notification) => {
                const Icon = iconFor(notification);
                const isUnread = !notification.readAt;
                const href = user ? notificationHref(user.role, notification) : "/";
                const isInternal = href.endsWith("/notifications");
                return (
                  <div key={notification.id} className={cn("flex flex-col gap-3 p-4 transition sm:flex-row sm:items-start sm:justify-between sm:p-5", isUnread ? "bg-teal-50/40" : "bg-white")}>
                    <div className="flex min-w-0 items-start gap-3.5">
                      <span
                        className={cn(
                          "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1",
                          isUnread ? "bg-teal-600 text-white ring-teal-600" : "bg-slate-100 text-slate-500 ring-slate-200"
                        )}
                      >
                        <Icon className="h-4.5 w-4.5" />
                        {isUnread ? <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-400 ring-2 ring-white" /> : null}
                      </span>
                      <div className="min-w-0">
                        <p className={cn("text-sm text-slate-900", isUnread ? "font-semibold" : "font-medium")}>{notification.title}</p>
                        <p className="mt-1 text-xs leading-relaxed text-slate-600">{notification.message}</p>
                        <p className="mt-1.5 text-[11px] text-slate-400">
                          {timeAgo(notification.createdAt)} · {isUnread ? "Unread" : "Read"}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                      {isUnread ? (
                        <Button
                          size="sm"
                          variant="outline"
                          loading={markReadMutation.isPending && markReadMutation.variables === notification.id}
                          onClick={() => markReadMutation.mutate(notification.id)}
                        >
                          Mark read
                        </Button>
                      ) : null}
                      {!isInternal ? (
                        <Link
                          href={href}
                          onClick={() => handleOpen(notification)}
                          className="inline-flex h-8 items-center gap-1 rounded-lg bg-teal-50 px-3 text-xs font-semibold text-teal-700 transition hover:bg-teal-100"
                        >
                          Open <ChevronRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </QueryState>
        {meta && notifications.length > 0 ? (
          <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} />
        ) : null}
      </Card>
    </div>
  );
}
