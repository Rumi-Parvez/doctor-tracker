"use client";

import { Suspense, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import type { Role } from "@/types";
import { useAuth } from "@/components/auth-provider";
import { FullPageLoader, PageHeader } from "@/components/ui-kit";
import { ArticlesWorkspace } from "@/components/portal/article-workspace";
import { AnalyticsDashboard } from "@/components/portal/analytics-dashboard";
import { AppointmentsWorkspace } from "@/components/portal/appointments-workspace";
import { AssistantWorkspace } from "@/components/portal/assistant-workspace";
import { AuditWorkspace } from "@/components/portal/audit-workspace";
import { BookingWizard } from "@/components/portal/booking-wizard";
import { BranchSettingsWorkspace, BranchesAdminWorkspace } from "@/components/portal/branches-workspace";
import { CatalogWorkspace, SpecializationsWorkspace } from "@/components/portal/catalog-workspace";
import { ConsultationsWorkspace } from "@/components/portal/consultations-workspace";
import { PortalHome } from "@/components/portal/dashboard-home";
import { DoctorsAdminWorkspace } from "@/components/portal/doctors-admin-workspace";
import { FollowingWorkspace } from "@/components/portal/following-workspace";
import { InvoicesWorkspace, RefundsWorkspace } from "@/components/portal/billing-workspace";
import { LabOrdersWorkspace, LabReportsWorkspace } from "@/components/portal/lab-workspace";
import { LeavesWorkspace } from "@/components/portal/leave-workspace";
import { NotificationsWorkspace } from "@/components/portal/notifications-workspace";
import { PatientsWorkspace } from "@/components/portal/patients-workspace";
import { ProfileWorkspace } from "@/components/portal/profile-workspace";
import { PatientQueue, QueueConsole, QueueDisplay } from "@/components/portal/queue-workspace";
import { DoctorSchedulePage } from "@/components/portal/schedule-workspace";
import { UsersWorkspace } from "@/components/portal/users-workspace";

function BookingSection({ mode }: { mode: "patient" | "staff" }) {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const doctorId = searchParams.get("doctorId") || undefined;
  const branchId = searchParams.get("branchId") || undefined;

  return (
    <div>
      <PageHeader
        eyebrow={mode === "patient" ? "My care" : "Front desk"}
        title={mode === "patient" ? "Book an appointment" : "Book for a patient"}
        description={
          mode === "patient"
            ? "Choose a branch and doctor, pick from real-time available slots and confirm. Your selected slot is held briefly while you complete the booking."
            : "Reserve an available slot on behalf of a patient at your branch. Search for an existing patient by name, phone, email or patient ID — new patients can be registered from the Patients page."
        }
      />
      <BookingWizard
        mode={mode}
        initialBranchId={branchId}
        initialDoctorId={doctorId}
        lockedBranchId={mode === "staff" ? user?.branchId : undefined}
      />
    </div>
  );
}

function renderSection(role: Role, section: string): ReactNode {
  if (section === "dashboard") return <PortalHome role={role} />;
  if (section === "assistant") {
    return (
      <Suspense fallback={<FullPageLoader label="Loading AI Assistant..." />}>
        <AssistantWorkspace />
      </Suspense>
    );
  }
  if (section === "profile") return <ProfileWorkspace />;

  switch (section) {
    case "book":
      return (
        <Suspense fallback={<FullPageLoader label="Loading booking wizard..." />}>
          <BookingSection mode={role === "RECEPTIONIST" ? "staff" : "patient"} />
        </Suspense>
      );

    case "appointments":
      if (role === "PATIENT") return <AppointmentsWorkspace mode="patient" bookHref="/patient/book" />;
      if (role === "DOCTOR") return <AppointmentsWorkspace mode="doctor" />;
      return <AppointmentsWorkspace mode="staff" bookHref={role === "RECEPTIONIST" ? "/reception/book" : undefined} />;

    case "queue":
      if (role === "PATIENT") return <PatientQueue />;
      if (role === "DOCTOR") {
        return (
          <QueueConsole
            title="Queue console"
            description="Patients checked in for you today. Call the next in line and start the consultation when you are ready — updates arrive live."
          />
        );
      }
      return <QueueConsole />;

    case "display":
      return <QueueDisplay />;

    case "reports":
      if (role === "LAB_TECHNICIAN") {
        return (
          <LabReportsWorkspace
            title="Lab reports"
            description="Track reports submitted from the bench, reviewer decisions and what has been released to patients."
          />
        );
      }
      return <LabReportsWorkspace />;

    case "invoices":
      return <InvoicesWorkspace />;

    case "refunds":
      return <RefundsWorkspace />;

    case "following":
      return <FollowingWorkspace />;

    case "notifications":
      return <NotificationsWorkspace />;

    case "consultations":
      if (role === "PATIENT") return <ConsultationsWorkspace mode="patient" />;
      if (role === "DOCTOR") return <ConsultationsWorkspace mode="doctor" />;
      return <ConsultationsWorkspace mode="staff" />;

    case "patients":
      if (role === "DOCTOR") {
        return <PatientsWorkspace title="My patients" description="Patients who have booked with you or consulted with you at CareGuid." />;
      }
      return <PatientsWorkspace />;

    case "lab-orders":
      return <LabOrdersWorkspace />;

    case "schedule":
      return <DoctorSchedulePage />;

    case "articles":
      if (role === "BRANCH_MANAGER") {
        return (
          <ArticlesWorkspace
            title="Article moderation"
            description="Review doctor-submitted health articles, approve them for publication, reject with feedback or unpublish published content."
          />
        );
      }
      if (role === "DOCTOR") {
        return (
          <ArticlesWorkspace
            title="My articles"
            description="Write health articles from your drafts, submit them for moderation and track their publication status."
          />
        );
      }
      return <ArticlesWorkspace title="Articles & categories" description="Manage health articles across the organization, moderate submissions and curate article categories." />;

    case "analytics":
      return <AnalyticsDashboard showBranchFilter={role === "SUPER_ADMIN"} />;

    case "leaves":
      return <LeavesWorkspace />;

    case "doctors":
      return <DoctorsAdminWorkspace />;

    case "users":
    case "staff":
      return <UsersWorkspace />;

    case "branches":
      return <BranchesAdminWorkspace />;

    case "settings":
      return <BranchSettingsWorkspace />;

    case "catalog":
      return <CatalogWorkspace />;

    case "specializations":
      return <SpecializationsWorkspace />;

    case "audit":
      return <AuditWorkspace />;

    case "orders":
      return (
        <LabOrdersWorkspace
          title={role === "LAB_TECHNICIAN" ? "Sample & result worklist" : "Lab orders"}
          description={
            role === "LAB_TECHNICIAN"
              ? "Authorized orders waiting for sample collection, result entry and report submission. Updates arrive live."
              : "Diagnostic order pipeline at your branch: authorization, sample collection, result entry and report status."
          }
        />
      );

    case "review":
      return (
        <LabReportsWorkspace
          title="Report review"
          description="Review reports submitted by the laboratory bench. Approve with notes, reject back to the bench or publish approved reports to patients."
        />
      );

    default:
      return null;
  }
}

export function PortalSection({ role, section }: { role: Role; section: string }) {
  return <>{renderSection(role, section)}</>;
}
