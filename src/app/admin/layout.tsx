import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function AdminPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="SUPER_ADMIN">{children}</DashboardShell>;
}
