import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Building2,
  CalendarDays,
  CalendarOff,
  CalendarPlus,
  ClipboardList,
  Clock,
  FileText,
  FlaskConical,
  FolderTree,
  LayoutDashboard,
  ListOrdered,
  Microscope,
  Monitor,
  ReceiptText,
  ScrollText,
  Settings,
  Stethoscope,
  Tags,
  Undo2,
  UserCog,
  UserRound,
  Users,
  Wallet,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { NotificationItem, Role } from "@/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  exact?: boolean;
}

export interface NavGroup {
  label: string;
  items: NavItem[];
}

const PATIENT_NAV: NavGroup[] = [
  {
    label: "Care",
    items: [
      { href: "/patient/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/patient/book", label: "Book appointment", icon: CalendarPlus },
      { href: "/patient/appointments", label: "My appointments", icon: CalendarDays },
      { href: "/patient/queue", label: "Queue status", icon: ListOrdered },
    ],
  },
  {
    label: "Health record",
    items: [
      { href: "/patient/reports", label: "Lab reports", icon: FlaskConical },
      { href: "/patient/invoices", label: "Invoices", icon: ReceiptText },
      { href: "/patient/following", label: "Following doctors", icon: Stethoscope },
      { href: "/patient/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/patient/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/patient/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const DOCTOR_NAV: NavGroup[] = [
  {
    label: "Clinic",
    items: [
      { href: "/doctor/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/doctor/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/doctor/queue", label: "Queue console", icon: ListOrdered },
    ],
  },
  {
    label: "Clinical",
    items: [
      { href: "/doctor/consultations", label: "Consultations", icon: ClipboardList },
      { href: "/doctor/patients", label: "My patients", icon: Users },
      { href: "/doctor/lab-orders", label: "Lab orders", icon: FlaskConical },
      { href: "/doctor/schedule", label: "Schedule & leave", icon: CalendarOff },
    ],
  },
  {
    label: "Practice",
    items: [
      { href: "/doctor/articles", label: "My articles", icon: BookOpen },
      { href: "/doctor/analytics", label: "My analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/doctor/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/doctor/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const RECEPTION_NAV: NavGroup[] = [
  {
    label: "Front desk",
    items: [
      { href: "/reception/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/reception/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/reception/book", label: "Book appointment", icon: CalendarPlus },
      { href: "/reception/queue", label: "Queue console", icon: ListOrdered },
      { href: "/reception/display", label: "Waiting-room display", icon: Monitor },
    ],
  },
  {
    label: "Records",
    items: [
      { href: "/reception/patients", label: "Patients", icon: Users },
      { href: "/reception/lab-orders", label: "Lab orders", icon: FlaskConical },
    ],
  },
  {
    label: "Billing",
    items: [{ href: "/reception/invoices", label: "Invoices & payments", icon: ReceiptText }],
  },
  {
    label: "Account",
    items: [
      { href: "/reception/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/reception/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const LAB_TECH_NAV: NavGroup[] = [
  {
    label: "Laboratory",
    items: [
      { href: "/lab-technician/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/lab-technician/orders", label: "Sample & result worklist", icon: Microscope },
      { href: "/lab-technician/reports", label: "Reports", icon: FileText },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/lab-technician/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/lab-technician/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const LAB_REVIEWER_NAV: NavGroup[] = [
  {
    label: "Laboratory",
    items: [
      { href: "/lab-reviewer/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/lab-reviewer/review", label: "Report review", icon: FileText },
      { href: "/lab-reviewer/orders", label: "Lab orders", icon: Microscope },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/lab-reviewer/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/lab-reviewer/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const ACCOUNTANT_NAV: NavGroup[] = [
  {
    label: "Finance",
    items: [
      { href: "/accountant/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/accountant/invoices", label: "Invoices & payments", icon: ReceiptText },
      { href: "/accountant/refunds", label: "Refunds", icon: Undo2 },
      { href: "/accountant/analytics", label: "Revenue analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/accountant/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/accountant/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const MANAGER_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/manager/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/manager/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Care operations",
    items: [
      { href: "/manager/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/manager/queue", label: "Queue console", icon: ListOrdered },
      { href: "/manager/patients", label: "Patients", icon: Users },
      { href: "/manager/lab-orders", label: "Lab orders", icon: FlaskConical },
      { href: "/manager/invoices", label: "Invoices & billing", icon: ReceiptText },
      { href: "/manager/leaves", label: "Doctor leaves", icon: CalendarOff },
    ],
  },
  {
    label: "Team",
    items: [
      { href: "/manager/doctors", label: "Doctors", icon: Stethoscope },
      { href: "/manager/staff", label: "Staff accounts", icon: UserCog },
    ],
  },
  {
    label: "Branch governance",
    items: [
      { href: "/manager/articles", label: "Article moderation", icon: BookOpen },
      { href: "/manager/audit", label: "Audit logs", icon: ScrollText },
      { href: "/manager/settings", label: "Branch settings", icon: Settings },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/manager/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/manager/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

const ADMIN_NAV: NavGroup[] = [
  {
    label: "Overview",
    items: [
      { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    label: "Organization",
    items: [
      { href: "/admin/branches", label: "Branches", icon: Building2 },
      { href: "/admin/doctors", label: "Doctors", icon: Stethoscope },
      { href: "/admin/users", label: "Staff & users", icon: UserCog },
    ],
  },
  {
    label: "Operations",
    items: [
      { href: "/admin/appointments", label: "Appointments", icon: CalendarDays },
      { href: "/admin/queue", label: "Queue console", icon: ListOrdered },
      { href: "/admin/patients", label: "Patients", icon: Users },
      { href: "/admin/lab-orders", label: "Lab orders", icon: FlaskConical },
      { href: "/admin/invoices", label: "Invoices & billing", icon: ReceiptText },
      { href: "/admin/refunds", label: "Refunds", icon: Undo2 },
      { href: "/admin/leaves", label: "Doctor leaves", icon: CalendarOff },
    ],
  },
  {
    label: "Content & catalog",
    items: [
      { href: "/admin/articles", label: "Articles & categories", icon: BookOpen },
      { href: "/admin/catalog", label: "Diagnostic catalog", icon: Tags },
      { href: "/admin/specializations", label: "Specializations", icon: FolderTree },
    ],
  },
  {
    label: "Governance",
    items: [{ href: "/admin/audit", label: "Audit logs", icon: ScrollText }],
  },
  {
    label: "Account",
    items: [
      { href: "/admin/assistant", label: "AI Support Chat", icon: Bot },
      { href: "/admin/profile", label: "Profile & security", icon: UserRound },
    ],
  },
];

export const ROLE_NAV: Record<Role, NavGroup[]> = {
  PATIENT: PATIENT_NAV,
  DOCTOR: DOCTOR_NAV,
  RECEPTIONIST: RECEPTION_NAV,
  LAB_TECHNICIAN: LAB_TECH_NAV,
  LAB_REVIEWER: LAB_REVIEWER_NAV,
  ACCOUNTANT: ACCOUNTANT_NAV,
  BRANCH_MANAGER: MANAGER_NAV,
  SUPER_ADMIN: ADMIN_NAV,
};

export const ROLE_PORTAL_LABEL: Record<Role, string> = {
  PATIENT: "Patient Portal",
  DOCTOR: "Doctor Workspace",
  RECEPTIONIST: "Reception Desk",
  LAB_TECHNICIAN: "Laboratory Bench",
  LAB_REVIEWER: "Lab Review Board",
  ACCOUNTANT: "Accounts & Billing",
  BRANCH_MANAGER: "Branch Management",
  SUPER_ADMIN: "Organization Administration",
};

export function notificationHref(role: Role, notification: NotificationItem): string {
  const type = (notification.type || "").toUpperCase();
  const base = `/${role === "SUPER_ADMIN" ? "admin" : role === "BRANCH_MANAGER" ? "manager" : role === "DOCTOR" ? "doctor" : role === "RECEPTIONIST" ? "reception" : role === "LAB_TECHNICIAN" ? "lab-technician" : role === "LAB_REVIEWER" ? "lab-reviewer" : role === "ACCOUNTANT" ? "accountant" : "patient"}`;
  if (role === "PATIENT") {
    if (type === "LAB") return base + "/reports";
    if (type === "BILLING") return base + "/invoices";
    if (type === "QUEUE") return base + "/queue";
    if (type === "APPOINTMENT" || type === "WELCOME") return base + "/appointments";
    return base + "/notifications";
  }
  if (type === "LAB") return role === "LAB_TECHNICIAN" ? base + "/orders" : role === "LAB_REVIEWER" ? base + "/review" : base + "/lab-orders";
  if (type === "BILLING") return base + "/invoices";
  if (type === "CONTENT") return base + "/articles";
  if (type === "SCHEDULE") return role === "DOCTOR" ? base + "/schedule" : base + "/leaves";
  if (type === "QUEUE") return base + "/queue";
  if (type === "APPOINTMENT") return base + "/appointments";
  return base + "/dashboard";
}

export const QUICK_ICON = Activity;
