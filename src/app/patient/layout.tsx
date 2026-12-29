import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function PatientPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="PATIENT">{children}</DashboardShell>;
}
