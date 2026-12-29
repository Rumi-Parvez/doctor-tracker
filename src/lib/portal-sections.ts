import type { Role } from "@/types";

/** Sections available under each role's portal URL prefix (e.g. /patient/[section]). */
export const ROLE_SECTIONS: Record<Role, readonly string[]> = {
  PATIENT: ["dashboard", "book", "appointments", "queue", "reports", "invoices", "following", "notifications", "assistant", "profile"],
  DOCTOR: ["dashboard", "appointments", "queue", "consultations", "patients", "lab-orders", "schedule", "articles", "analytics", "assistant", "profile"],
  RECEPTIONIST: ["dashboard", "appointments", "book", "queue", "display", "patients", "lab-orders", "invoices", "assistant", "profile"],
  LAB_TECHNICIAN: ["dashboard", "orders", "reports", "assistant", "profile"],
  LAB_REVIEWER: ["dashboard", "review", "orders", "assistant", "profile"],
  ACCOUNTANT: ["dashboard", "invoices", "refunds", "analytics", "assistant", "profile"],
  BRANCH_MANAGER: [
    "dashboard",
    "analytics",
    "appointments",
    "queue",
    "patients",
    "lab-orders",
    "invoices",
    "leaves",
    "doctors",
    "staff",
    "articles",
    "audit",
    "settings",
    "assistant",
    "profile",
  ],
  SUPER_ADMIN: [
    "dashboard",
    "analytics",
    "branches",
    "doctors",
    "users",
    "appointments",
    "queue",
    "patients",
    "lab-orders",
    "invoices",
    "refunds",
    "leaves",
    "articles",
    "catalog",
    "specializations",
    "audit",
    "assistant",
    "profile",
  ],
};

export const ROLE_PORTAL_PREFIX: Record<Role, string> = {
  PATIENT: "/patient",
  DOCTOR: "/doctor",
  RECEPTIONIST: "/reception",
  LAB_TECHNICIAN: "/lab-technician",
  LAB_REVIEWER: "/lab-reviewer",
  ACCOUNTANT: "/accountant",
  BRANCH_MANAGER: "/manager",
  SUPER_ADMIN: "/admin",
};

export function isValidSection(role: Role, section: string): boolean {
  return ROLE_SECTIONS[role].includes(section);
}
