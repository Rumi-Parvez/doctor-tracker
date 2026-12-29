import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function ReceptionPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="RECEPTIONIST">{children}</DashboardShell>;
}
