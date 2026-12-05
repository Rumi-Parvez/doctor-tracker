"use client";

import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import { KeyRound, Save, ShieldCheck, UserRound } from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Field,
  Input,
  Select,
  Textarea,
} from "@/components/ui-kit";
import { api } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { SPECIALIZATIONS } from "@/lib/constants";
import { formatDate, titleCase } from "@/lib/utils";
import type { Role, User } from "@/types";

function AccountSettingsForm({ role, user }: { role: Role; user: User }) {
  const { refresh } = useAuth();
  const [fullName, setFullName] = useState(user.fullName);
  const [phone, setPhone] = useState(user.phone || "");
  const [avatar, setAvatar] = useState(user.avatar || "");
  const [specialization, setSpecialization] = useState(user.doctorProfile?.specialization || "General Medicine");
  const [hospital, setHospital] = useState(user.doctorProfile?.hospital || "");
  const [qualification, setQualification] = useState(user.doctorProfile?.qualification || "");
  const [experienceYears, setExperienceYears] = useState(user.doctorProfile?.experienceYears || 0);
  const [bio, setBio] = useState(user.doctorProfile?.bio || "");
  const [gender, setGender] = useState((user.patientProfile?.gender as string) || "");
  const [dateOfBirth, setDateOfBirth] = useState(
    user.patientProfile?.dateOfBirth ? String(user.patientProfile.dateOfBirth).slice(0, 10) : ""
  );
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const profileMutation = useMutation({
    mutationFn: () => {
      const body: Record<string, unknown> = { fullName, phone, avatar };
      if (role === "doctor") {
        body.doctorProfile = {
          specialization,
          hospital,
          qualification,
          experienceYears: Number(experienceYears) || 0,
          bio,
        };
      }
      if (role === "patient") {
        body.patientProfile = { gender, dateOfBirth: dateOfBirth || undefined };
      }
      return api("/auth/me", { method: "PATCH", body });
    },
    onSuccess: async () => {
      await refresh();
      toast.success("Profile updated successfully");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const passwordMutation = useMutation({
    mutationFn: async () => {
      const result = await authClient.changePassword({ currentPassword, newPassword });
      if (result.error) throw new Error(result.error.message || "Unable to change password");
      return result.data;
    },
    onSuccess: () => {
      toast.success("Password changed successfully");
      setCurrentPassword("");
      setNewPassword("");
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_340px]">
      <div className="min-w-0 space-y-4">
        <Card>
          <CardHeader>
            <div>
              <CardTitle>Profile details</CardTitle>
              <p className="mt-1 text-xs text-slate-500">This information appears across your workspace.</p>
            </div>
            <Badge tone="teal">{titleCase(role)}</Badge>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Avatar src={avatar || user.avatar} name={fullName} size={72} ring />
              <div className="flex-1">
                <Field label="Avatar image URL" hint="Leave blank to use generated initials.">
                  <Input value={avatar} onChange={(event) => setAvatar(event.target.value)} placeholder="https://..." />
                </Field>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name" required>
                <Input value={fullName} onChange={(event) => setFullName(event.target.value)} />
              </Field>
              <Field label="Phone">
                <Input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+1 415 555 0100" />
              </Field>
            </div>

            {role === "doctor" ? (
              <>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Specialization">
                    <Select value={specialization} onChange={(event) => setSpecialization(event.target.value)}>
                      {SPECIALIZATIONS.map((item) => <option key={item} value={item}>{item}</option>)}
                    </Select>
                  </Field>
                  <Field label="Hospital">
                    <Input value={hospital} onChange={(event) => setHospital(event.target.value)} />
                  </Field>
                  <Field label="Qualification">
                    <Input value={qualification} onChange={(event) => setQualification(event.target.value)} placeholder="MD, FACC" />
                  </Field>
                  <Field label="Experience (years)">
                    <Input type="number" min={0} max={70} value={experienceYears} onChange={(event) => setExperienceYears(Number(event.target.value))} />
                  </Field>
                </div>
                <Field label="Biography">
                  <Textarea rows={4} value={bio} onChange={(event) => setBio(event.target.value)} />
                </Field>
              </>
            ) : null}

            {role === "patient" ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Date of birth">
                  <Input type="date" value={dateOfBirth} onChange={(event) => setDateOfBirth(event.target.value)} />
                </Field>
                <Field label="Gender">
                  <Select value={gender} onChange={(event) => setGender(event.target.value)}>
                    <option value="">Not specified</option>
                    <option value="female">Female</option>
                    <option value="male">Male</option>
                    <option value="other">Other</option>
                  </Select>
                </Field>
              </div>
            ) : null}

            <Button onClick={() => profileMutation.mutate()} loading={profileMutation.isPending}>
              <Save /> Save profile
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-nowrap items-center">
            <div className="min-w-0 flex-1">
              <CardTitle>Change password</CardTitle>
              <p className="mt-1 text-xs text-slate-500">Use at least 8 characters. You stay signed in after changing it.</p>
            </div>
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <KeyRound className="h-4 w-4" />
            </span>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Current password" required>
                <Input type="password" value={currentPassword} onChange={(event) => setCurrentPassword(event.target.value)} autoComplete="current-password" />
              </Field>
              <Field label="New password" required>
                <Input type="password" value={newPassword} onChange={(event) => setNewPassword(event.target.value)} autoComplete="new-password" />
              </Field>
            </div>
            <Button
              variant="outline"
              onClick={() => passwordMutation.mutate()}
              loading={passwordMutation.isPending}
              disabled={!currentPassword || newPassword.length < 8}
            >
              Update password
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="min-w-0 space-y-4">
        <Card className="p-5">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <UserRound className="h-4 w-4 text-teal-600" /> Account
          </div>
          <div className="mt-3 space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Email</span>
              <span className="max-w-[180px] truncate font-medium text-slate-800">{user.email}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Role</span>
              <Badge tone="teal">{titleCase(user.role)}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Status</span>
              <Badge tone="green" dot>{titleCase(user.status)}</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Member since</span>
              <span className="font-medium text-slate-800">{formatDate(user.createdAt)}</span>
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
            <ShieldCheck className="h-4 w-4 text-teal-600" /> Security
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
            Sessions are managed by Better Auth with httpOnly cookies and server-side role checks on every request.
          </p>
        </Card>
      </div>
    </div>
  );
}

export function AccountSettings({ role }: { role: Role }) {
  const { user } = useAuth();
  if (!user) return null;
  return <AccountSettingsForm key={`${user._id}:${user.updatedAt}`} role={role} user={user} />;
}
