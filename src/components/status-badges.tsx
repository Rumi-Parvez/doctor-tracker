import { Badge, type BadgeTone } from "@/components/ui-kit";
import { titleCase } from "@/lib/utils";
import type { AccountStatus, ArticleStatus, CareStatus, Role } from "@/types";

const accountTone: Record<AccountStatus, BadgeTone> = {
  active: "green",
  suspended: "red",
  pending: "amber",
};

const careTone: Record<CareStatus, BadgeTone> = {
  active: "green",
  follow_up_required: "amber",
  completed: "blue",
  archived: "slate",
};

const articleTone: Record<ArticleStatus, BadgeTone> = {
  draft: "slate",
  pending: "amber",
  published: "green",
  rejected: "red",
  unpublished: "purple",
};

const roleTone: Record<Role, BadgeTone> = {
  admin: "purple",
  doctor: "teal",
  patient: "blue",
};

export function AccountStatusBadge({ status }: { status?: AccountStatus | string }) {
  if (!status) return null;
  return <Badge tone={accountTone[status as AccountStatus] || "slate"} dot>{titleCase(status)}</Badge>;
}

export function CareStatusBadge({ status }: { status?: CareStatus | string }) {
  if (!status) return null;
  return <Badge tone={careTone[status as CareStatus] || "slate"} dot>{titleCase(status)}</Badge>;
}

export function ArticleStatusBadge({ status }: { status?: ArticleStatus | string }) {
  if (!status) return null;
  return <Badge tone={articleTone[status as ArticleStatus] || "slate"} dot>{titleCase(status)}</Badge>;
}

export function RoleBadge({ role }: { role?: Role | string }) {
  if (!role) return null;
  return <Badge tone={roleTone[role as Role] || "slate"}>{titleCase(role)}</Badge>;
}
