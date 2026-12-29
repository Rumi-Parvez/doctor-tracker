import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function LabTechnicianPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="LAB_TECHNICIAN">{children}</DashboardShell>;
}
