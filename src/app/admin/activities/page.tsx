"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity as ActivityIcon, ScrollText } from "lucide-react";
import {
  Avatar,
  Badge,
  Card,
  EmptyState,
  PageHeader,
  Pagination,
  SearchInput,
  Select,
  Skeleton,
  Tabs,
} from "@/components/ui-kit";
import { RoleBadge } from "@/components/status-badges";
import { useDebounce } from "@/hooks/use-debounce";
import { apiFetch } from "@/lib/api";
import { formatDateTime, timeAgo } from "@/lib/utils";
import type { Activity } from "@/types";

const actionTone = (action: string) => {
  if (action.includes("APPROVED") || action.includes("CREATED")) return "green";
  if (action.includes("REJECTED") || action.includes("SUSPENDED") || action.includes("ARCHIVED")) return "red";
  if (action.includes("SUBMITTED") || action.includes("UPDATED")) return "amber";
  return "slate";
};

export default function AdminActivitiesPage() {
  const [search, setSearch] = useState("");
  const [actorRole, setActorRole] = useState("");
  const [range, setRange] = useState("");
  const [page, setPage] = useState(1);
  const debouncedSearch = useDebounce(search);

  const { data, isLoading } = useQuery({
    queryKey: ["activities", "admin", { page, search: debouncedSearch, actorRole, range }],
    queryFn: () =>
      apiFetch<Activity[]>("/activities", {
        query: { page, limit: 12, search: debouncedSearch, actorRole, range: range || undefined },
      }),
  });

  const activities = data?.data || [];
  const meta = data?.meta;

  return (
    <div>
      <PageHeader
        eyebrow="Insights"
        title="Activity log"
        description="A chronological audit trail of important platform actions."
        icon={ScrollText}
      />

      <div className="mb-4 flex min-w-0 flex-col gap-2 lg:flex-row lg:items-center">
        <Tabs
          value={actorRole}
          onChange={(value) => { setActorRole(value); setPage(1); }}
          items={[
            { value: "", label: "Everyone" },
            { value: "admin", label: "Admins" },
            { value: "doctor", label: "Doctors" },
            { value: "patient", label: "Patients" },
          ]}
        />
        <div className="flex flex-1 flex-col gap-2 sm:flex-row lg:justify-end">
          <Select value={range} onChange={(event) => { setRange(event.target.value); setPage(1); }} className="sm:w-40">
            <option value="">All time</option>
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
          </Select>
          <SearchInput value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Search activity..." className="sm:max-w-xs" />
        </div>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-2 p-4">
            {Array.from({ length: 8 }).map((_, index) => <Skeleton key={index} className="h-14 w-full" />)}
          </div>
        ) : activities.length ? (
          <>
            <div className="divide-y divide-slate-100">
              {activities.map((activity) => {
                const actor = typeof activity.actorId === "object" ? activity.actorId : undefined;
                return (
                  <div key={activity._id} className="flex items-start gap-3 p-4 transition hover:bg-teal-50/20">
                    <Avatar src={actor?.avatar} name={actor?.fullName} size={36} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold text-slate-800">{actor?.fullName || "System"}</span>
                        <RoleBadge role={activity.actorRole} />
                        <Badge tone={actionTone(activity.action)}>{activity.action.replace(/_/g, " ")}</Badge>
                      </div>
                      <p className="mt-1 text-sm text-slate-600">{activity.description}</p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {formatDateTime(activity.createdAt)} · {timeAgo(activity.createdAt)}
                        {activity.targetType ? ` · target: ${activity.targetType}` : ""}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
            {meta ? <Pagination page={meta.page} totalPages={meta.totalPages} total={meta.total} limit={meta.limit} onPageChange={setPage} /> : null}
          </>
        ) : (
          <EmptyState icon={ActivityIcon} title="No activity found" description="Try widening the date range or clearing filters." />
        )}
      </Card>
    </div>
  );
}
