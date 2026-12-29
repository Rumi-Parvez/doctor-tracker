"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BadgeCheck,
  Building2,
  Eye,
  EyeOff,
  HeartPulse,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { QueryState } from "@/components/feedback";
import { StatusBadge } from "@/components/status-badge";
import {
  Avatar,
  Badge,
  Button,
  Card,
  Field,
  Input,
  PageHeader,
  Select,
  Textarea,
} from "@/components/ui-kit";
import { api, apiFetch, errorMessage } from "@/lib/api";
import { formatDate, roleLabel, toDateInput } from "@/lib/utils";
import type { Me, PatientProfile } from "@/types";

/* ------------------------------ Account details ---------------------------- */

function AccountCard({ user }: { user: Me }) {
  const { refresh } = useAuth();
  const [fullName, setFullName] = useState(user.fullName || "");
  const [phone, setPhone] = useState(user.phone || "");
  const [avatar, setAvatar] = useState(user.avatar || "");

  const dirty = fullName !== (user.fullName || "") || phone !== (user.phone || "") || avatar !== (user.avatar || "");

  const mutation = useMutation({
    mutationFn: () => {
      if (fullName.trim().length < 2) throw new Error("Full name must be at least 2 characters");
      return api("/auth/me", {
        method: "PATCH",
        body: { fullName: fullName.trim(), phone: phone.trim(), avatar: avatar.trim() },
      });
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Profile updated");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <UserRound className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Personal information</h2>
          <p className="mt-0.5 text-xs text-slate-500">Shown across the portal and on appointments you are part of.</p>
        </div>
      </div>

      <div className="mb-5 flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
        <Avatar src={avatar.trim() || undefined} name={fullName || user.fullName} size={60} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-slate-900">{fullName || user.fullName}</p>
          <p className="mt-0.5 truncate text-xs text-slate-500">{user.email}</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Badge tone="teal">{roleLabel(user.role)}</Badge>
            <StatusBadge status={user.status} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" htmlFor="profile-name" required>
          <Input id="profile-name" value={fullName} onChange={(event) => setFullName(event.target.value)} autoComplete="name" />
        </Field>
        <Field label="Email" htmlFor="profile-email" hint="Email is your login and cannot be changed here.">
          <Input id="profile-email" value={user.email} disabled />
        </Field>
        <Field label="Phone" htmlFor="profile-phone">
          <Input id="profile-phone" value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+880 17…" autoComplete="tel" />
        </Field>
        <Field label="Avatar image URL" htmlFor="profile-avatar" hint="Optional. Paste a square image URL.">
          <Input id="profile-avatar" value={avatar} onChange={(event) => setAvatar(event.target.value)} placeholder="https://…" />
        </Field>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <Button
          variant="outline"
          disabled={!dirty || mutation.isPending}
          onClick={() => {
            setFullName(user.fullName || "");
            setPhone(user.phone || "");
            setAvatar(user.avatar || "");
          }}
        >
          Reset
        </Button>
        <Button loading={mutation.isPending} disabled={!dirty} onClick={() => mutation.mutate()}>
          Save profile
        </Button>
      </div>
    </Card>
  );
}

/* ---------------------------- Patient health record ------------------------ */

function PatientHealthForm({ patient }: { patient: PatientProfile }) {
  const { refresh } = useAuth();
  const queryClient = useQueryClient();
  const [dateOfBirth, setDateOfBirth] = useState(toDateInput(patient.dateOfBirth));
  const [gender, setGender] = useState(patient.gender || "");
  const [bloodGroup, setBloodGroup] = useState(patient.bloodGroup || "");
  const [address, setAddress] = useState(patient.address || "");
  const [emergencyContactName, setEmergencyContactName] = useState(patient.emergencyContactName || "");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(patient.emergencyContactPhone || "");

  const mutation = useMutation({
    mutationFn: () =>
      api<PatientProfile>("/patients/me", {
        method: "PATCH",
        body: {
          dateOfBirth: dateOfBirth || null,
          gender: gender as "" | "male" | "female" | "other",
          bloodGroup: bloodGroup.trim(),
          address: address.trim(),
          emergencyContactName: emergencyContactName.trim(),
          emergencyContactPhone: emergencyContactPhone.trim(),
        },
      }),
    onSuccess: async () => {
      toast.success("Health profile updated");
      await refresh();
      queryClient.invalidateQueries({ queryKey: ["patient", "me"] });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Date of birth" htmlFor="health-dob">
          <Input id="health-dob" type="date" value={dateOfBirth} max={toDateInput(new Date())} onChange={(event) => setDateOfBirth(event.target.value)} />
        </Field>
        <Field label="Gender" htmlFor="health-gender">
          <Select id="health-gender" value={gender} onChange={(event) => setGender(event.target.value)}>
            <option value="">Not specified</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
            <option value="other">Other</option>
          </Select>
        </Field>
        <Field label="Blood group" htmlFor="health-blood">
          <Select id="health-blood" value={bloodGroup} onChange={(event) => setBloodGroup(event.target.value)}>
            <option value="">Not specified</option>
            {["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"].map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Address" htmlFor="health-address">
          <Textarea id="health-address" value={address} onChange={(event) => setAddress(event.target.value)} className="min-h-10" placeholder="House, road, area, city" />
        </Field>
        <Field label="Emergency contact name" htmlFor="health-emergency-name">
          <Input id="health-emergency-name" value={emergencyContactName} onChange={(event) => setEmergencyContactName(event.target.value)} placeholder="e.g. Fatema Begum (spouse)" />
        </Field>
        <Field label="Emergency contact phone" htmlFor="health-emergency-phone">
          <Input id="health-emergency-phone" value={emergencyContactPhone} onChange={(event) => setEmergencyContactPhone(event.target.value)} placeholder="+880 17…" />
        </Field>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <Button loading={mutation.isPending} onClick={() => mutation.mutate()}>
          Save health profile
        </Button>
      </div>
    </div>
  );
}

function PatientHealthCard() {
  const query = useQuery({
    queryKey: ["patient", "me"],
    queryFn: () => apiFetch<PatientProfile>("/patients/me").then((r) => r.data),
  });

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <HeartPulse className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Health profile</h2>
          <p className="mt-0.5 text-xs text-slate-500">Clinical and emergency details used by doctors and the front desk.</p>
        </div>
      </div>
      <QueryState
        isLoading={query.isLoading}
        error={query.error}
        onRetry={() => query.refetch()}
        skeleton={<div className="h-48 animate-pulse rounded-xl bg-slate-100" />}
      >
        {query.data ? <PatientHealthForm key={query.data.id} patient={query.data} /> : null}
      </QueryState>
    </Card>
  );
}

/* -------------------------------- Security --------------------------------- */

function SecurityCard() {
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);

  const mutation = useMutation({
    mutationFn: () => {
      if (!currentPassword) throw new Error("Enter your current password");
      if (newPassword.length < 8) throw new Error("New password must be at least 8 characters");
      if (newPassword !== confirmPassword) throw new Error("New password and confirmation do not match");
      if (newPassword === currentPassword) throw new Error("Choose a new password that is different from the current one");
      return api("/auth/change-password", {
        method: "POST",
        body: { currentPassword, newPassword },
      });
    },
    onSuccess: () => {
      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const strength = newPassword.length === 0 ? 0 : newPassword.length < 8 ? 1 : newPassword.length < 12 ? 2 : 3;

  return (
    <Card className="p-5">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <KeyRound className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Change password</h2>
          <p className="mt-0.5 text-xs text-slate-500">Use at least 8 characters. You stay signed in on this device after changing.</p>
        </div>
      </div>

      <div className="space-y-4">
        <Field label="Current password" htmlFor="security-current" required>
          <div className="relative">
            <Input
              id="security-current"
              type={showCurrent ? "text" : "password"}
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
              autoComplete="current-password"
              className="pr-11"
              placeholder="Enter current password"
            />
            <button
              type="button"
              onClick={() => setShowCurrent((value) => !value)}
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
              aria-label={showCurrent ? "Hide current password" : "Show current password"}
            >
              {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="New password" htmlFor="security-new" required>
            <div className="relative">
              <Input
                id="security-new"
                type={showNew ? "text" : "password"}
                value={newPassword}
                onChange={(event) => setNewPassword(event.target.value)}
                autoComplete="new-password"
                className="pr-11"
                placeholder="At least 8 characters"
              />
              <button
                type="button"
                onClick={() => setShowNew((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label={showNew ? "Hide new passwords" : "Show new passwords"}
              >
                {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </Field>
          <Field label="Confirm new password" htmlFor="security-confirm" required>
            <Input
              id="security-confirm"
              type={showNew ? "text" : "password"}
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              autoComplete="new-password"
              placeholder="Repeat new password"
            />
          </Field>
        </div>
        {newPassword ? (
          <div className="flex items-center gap-2">
            <div className="flex flex-1 gap-1">
              {[1, 2, 3].map((level) => (
                <span
                  key={level}
                  className={`h-1.5 flex-1 rounded-full ${
                    strength >= level ? (strength === 1 ? "bg-red-400" : strength === 2 ? "bg-amber-400" : "bg-emerald-500") : "bg-slate-200"
                  }`}
                />
              ))}
            </div>
            <span className="text-[11px] font-medium text-slate-500">{strength === 1 ? "Too short" : strength === 2 ? "Good" : "Strong"}</span>
          </div>
        ) : null}
        {confirmPassword && newPassword !== confirmPassword ? <p className="text-[11px] font-medium text-red-600">Passwords do not match yet.</p> : null}
      </div>

      <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
        <Button loading={mutation.isPending} disabled={!currentPassword || !newPassword || !confirmPassword} onClick={() => mutation.mutate()}>
          <Lock /> Update password
        </Button>
      </div>
    </Card>
  );
}

/* ------------------------------ Account summary ---------------------------- */

function AccountSummaryCard({ user }: { user: Me }) {
  const rows: { label: string; value: string }[] = [
    { label: "Role", value: roleLabel(user.role) },
    { label: "Account status", value: user.status === "ACTIVE" ? "Active" : "Suspended" },
    { label: "Branch", value: user.branch?.name ? `${user.branch.name} (${user.branch.code})` : "Organization-wide" },
  ];
  if (user.role === "PATIENT" && user.patient?.patientCode) rows.push({ label: "Patient ID", value: user.patient.patientCode });
  if (user.role === "DOCTOR" && user.doctor) {
    rows.push({ label: "Doctor ID", value: user.doctor.doctorCode });
    rows.push({ label: "Specialization", value: user.doctor.specialization?.name || "—" });
    rows.push({ label: "Consultation fee", value: String(user.doctor.consultationFee ?? "—") });
    rows.push({ label: "Assigned branches", value: (user.doctor.assignments || []).filter((a) => a.isActive).map((a) => a.branch?.name).filter(Boolean).join(", ") || "—" });
  }
  rows.push({ label: "Member since", value: formatDate(user.createdAt) });

  return (
    <Card className="p-5">
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
          <BadgeCheck className="h-4.5 w-4.5" />
        </span>
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Account overview</h2>
          <p className="mt-0.5 text-xs text-slate-500">Role, branch and identifiers linked to this login.</p>
        </div>
      </div>
      <dl className="divide-y divide-slate-100">
        {rows.map((row) => (
          <div key={row.label} className="flex items-start justify-between gap-4 py-2.5 text-xs">
            <dt className="text-slate-500">{row.label}</dt>
            <dd className="max-w-[60%] text-right font-semibold break-words text-slate-800">{row.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-2.5 rounded-2xl bg-slate-50 p-4 text-[11px] leading-relaxed text-slate-600">
        <p className="flex items-start gap-2">
          <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>
            Signed in with <span className="font-semibold text-slate-800">{user.email}</span>
          </span>
        </p>
        <p className="flex items-start gap-2">
          <Building2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>{user.branch ? `Your workspace is scoped to ${user.branch.name}.` : "Your workspace spans all branches."}</span>
        </p>
        <p className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span>Sessions are protected with an httpOnly cookie. Sign out from the account menu when using a shared computer.</span>
        </p>
      </div>
    </Card>
  );
}

/* -------------------------------- Workspace -------------------------------- */

export function ProfileWorkspace() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <div>
      <PageHeader
        eyebrow="Account"
        title="Profile & security"
        description="Manage your personal information, contact details and password. Role, branch and identifiers are controlled by administrators."
      />
      <div className="grid gap-5 xl:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <AccountCard key={`account-${user.id}`} user={user} />
          {user.role === "PATIENT" ? <PatientHealthCard /> : null}
          <SecurityCard />
        </div>
        <div className="space-y-5">
          <AccountSummaryCard user={user} />
        </div>
      </div>
    </div>
  );
}
