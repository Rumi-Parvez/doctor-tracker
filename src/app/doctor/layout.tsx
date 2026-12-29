import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function DoctorPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="DOCTOR">{children}</DashboardShell>;
}
