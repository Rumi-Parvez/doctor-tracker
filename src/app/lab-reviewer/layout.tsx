import type { ReactNode } from "react";
import { DashboardShell } from "@/components/dashboard-shell";

export default function LabReviewerPortalLayout({ children }: { children: ReactNode }) {
  return <DashboardShell role="LAB_REVIEWER">{children}</DashboardShell>;
}
