import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function ManagerPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="BRANCH_MANAGER">{children}</DashboardShell>;
}
