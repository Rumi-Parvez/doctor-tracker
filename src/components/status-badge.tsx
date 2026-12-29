import { Badge } from "@/components/ui-kit";
import { roleLabel, statusTone, titleCase } from "@/lib/utils";

export function StatusBadge({ status, className }: { status?: string | null; className?: string }) {
  if (!status) return null;
  return (
    <Badge tone={statusTone(status)} dot className={className}>
      {titleCase(status)}
    </Badge>
  );
}

export function RoleBadge({ role }: { role?: string | null }) {
  if (!role) return null;
  const tone = role === "SUPER_ADMIN" ? "purple" : role === "BRANCH_MANAGER" ? "blue" : role === "DOCTOR" ? "teal" : role === "PATIENT" ? "lime" : "slate";
  return <Badge tone={tone}>{roleLabel(role)}</Badge>;
}
