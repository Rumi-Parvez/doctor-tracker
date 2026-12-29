import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function AccountantPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="ACCOUNTANT">{children}</DashboardShell>;
}
