import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { BadgeTone } from "@/components/ui-kit";
import type { Role } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function initials(name?: string) {
  if (!name) return "CG";
  return name
    .replace(/^Dr\.?\s+/i, "")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

const TIMEZONE = "Asia/Dhaka";

function asDate(value?: string | Date | null) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value?: string | Date | null, options?: Intl.DateTimeFormatOptions) {
  const date = asDate(value);
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: TIMEZONE,
    ...options,
  }).format(date);
}

export function formatDateTime(value?: string | Date | null) {
  const date = asDate(value);
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: TIMEZONE,
  }).format(date);
}

export function formatTime(value?: string | Date | null) {
  if (!value) return "-";
  if (typeof value === "string" && /^\d{2}:\d{2}$/.test(value)) {
    const [h, m] = value.split(":").map(Number);
    const suffix = h >= 12 ? "PM" : "AM";
    const hour12 = h % 12 === 0 ? 12 : h % 12;
    return `${hour12}:${String(m).padStart(2, "0")} ${suffix}`;
  }
  const date = asDate(value);
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: TIMEZONE }).format(date);
}

export function formatDay(value?: string | Date | null) {
  const date = asDate(value);
  if (!date) return "-";
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: TIMEZONE }).format(date);
}

export function formatMoney(value?: number | string | null) {
  const amount = Number(value ?? 0);
  if (Number.isNaN(amount)) return "৳0";
  return `৳${amount.toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
}

export function timeAgo(value?: string | Date | null) {
  const date = asDate(value);
  if (!date) return "-";
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return `${months}mo ago`;
  return `${Math.floor(months / 12)}y ago`;
}

export function ageFromDob(dob?: string | Date | null) {
  const birth = asDate(dob);
  if (!birth) return null;
  const age = Math.floor((Date.now() - birth.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 0 && age < 130 ? age : null;
}

export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: "/admin/dashboard",
  BRANCH_MANAGER: "/manager/dashboard",
  DOCTOR: "/doctor/dashboard",
  RECEPTIONIST: "/reception/dashboard",
  LAB_TECHNICIAN: "/lab-technician/dashboard",
  LAB_REVIEWER: "/lab-reviewer/dashboard",
  ACCOUNTANT: "/accountant/dashboard",
  PATIENT: "/patient/dashboard",
};

export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  BRANCH_MANAGER: "Branch Manager",
  DOCTOR: "Doctor",
  RECEPTIONIST: "Receptionist",
  LAB_TECHNICIAN: "Lab Technician",
  LAB_REVIEWER: "Lab Reviewer",
  ACCOUNTANT: "Accountant",
  PATIENT: "Patient",
};

export function roleHome(role?: string | null) {
  if (role && role in ROLE_HOME) return ROLE_HOME[role as Role];
  return "/login";
}

export function roleLabel(role?: string | null) {
  if (role && role in ROLE_LABELS) return ROLE_LABELS[role as Role];
  return titleCase(role);
}

export function readTime(content?: string) {
  const words = (content || "").trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 210));
}

export function titleCase(value?: string | null) {
  if (!value) return "-";
  return value
    .toString()
    .replace(/_/g, " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Date string (YYYY-MM-DD) in the clinic timezone. */
export function todayStr() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export function addDaysStr(dateStr: string, days: number) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d + days));
  return date.toISOString().slice(0, 10);
}

export function monthStrOf(dateStr: string) {
  return dateStr.slice(0, 7);
}

export function shiftMonth(month: string, delta: number) {
  const [y, m] = month.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + delta, 1));
  return date.toISOString().slice(0, 7);
}

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 1)));
}

export function toDateInput(value?: string | Date | null) {
  const date = asDate(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function statusTone(status?: string | null): BadgeTone {
  const s = (status || "").toUpperCase();
  if (["ACTIVE", "COMPLETED", "PAID", "PUBLISHED", "APPROVED", "NORMAL", "CONFIRMED"].includes(s)) return "green";
  if (["PENDING", "PARTIAL", "UNDER_REVIEW", "SUBMITTED", "REQUESTED", "WAITING", "DRAFT", "PROCESSING"].includes(s)) return "amber";
  if (["CANCELLED", "NO_SHOW", "REJECTED", "SUSPENDED", "CRITICAL", "HIGH", "SKIPPED"].includes(s)) return "red";
  if (["CHECKED_IN", "CALLED", "IN_CONSULTATION", "IN_PROGRESS", "SAMPLE_COLLECTED", "RESULT_ENTERED", "AUTHORIZED", "CONFIRMED"].includes(s)) return "blue";
  if (["LOW", "ABNORMAL"].includes(s)) return "purple";
  if (["RESCHEDULED", "EXPIRED"].includes(s)) return "slate";
  return "slate";
}

export function uniqueId(prefix = "req") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}
