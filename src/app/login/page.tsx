"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, Eye, EyeOff, ShieldCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Button, Field, FullPageLoader, Input, Select } from "@/components/ui-kit";
import { errorMessage } from "@/lib/api";
import { roleHome, roleLabel } from "@/lib/utils";
import type { Role } from "@/types";

const DEMO_PASSWORD = "Admin@12345";

const DEMO_ACCOUNTS: { role: Role; email: string; label: string }[] = [
  { role: "SUPER_ADMIN", email: "admin@careguid.com", label: "Super Admin" },
  { role: "BRANCH_MANAGER", email: "manager.dhanmondi@careguid.com", label: "Branch Manager (Dhanmondi)" },
  { role: "DOCTOR", email: "dr.ayesha.rahman@careguid.com", label: "Doctor (Dhanmondi)" },
  { role: "RECEPTIONIST", email: "reception.dhanmondi@careguid.com", label: "Receptionist (Dhanmondi)" },
  { role: "LAB_TECHNICIAN", email: "lab.tech@careguid.com", label: "Lab Technician" },
  { role: "LAB_REVIEWER", email: "lab.reviewer@careguid.com", label: "Lab Reviewer" },
  { role: "ACCOUNTANT", email: "accountant@careguid.com", label: "Accountant" },
  { role: "PATIENT", email: "patient@careguid.com", label: "Patient (Rahim Uddin)" },
];

function LoginContent() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : roleHome(user.role);
      router.replace(target);
    }
  }, [loading, user, router, next]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await login(email.trim(), password);
      toast.success(`Welcome back, ${signedIn.fullName.split(" ")[0]}!`);
      const target = next && next.startsWith("/") && !next.startsWith("//") ? next : roleHome(signedIn.role);
      router.replace(target);
    } catch (err) {
      const message = errorMessage(err, "Unable to sign in");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  function fillDemo(demoEmail: string) {
    setEmail(demoEmail);
    setPassword(DEMO_PASSWORD);
    setError(null);
  }

  if (loading) return <FullPageLoader label="Checking your session..." />;

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_0.95fr]">
      <div className="flex flex-col bg-white">
        <div className="flex items-center justify-between px-6 py-6 sm:px-10">
          <Logo />
          <Link href="/" className="text-xs font-semibold text-slate-500 transition hover:text-teal-700">
            ← Back to website
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center px-6 py-8 sm:px-10">
          <div className="w-full max-w-[420px]">
            <div className="mb-7">
              <h1 className="text-[30px] font-semibold tracking-tight text-slate-900">Welcome back</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Sign in to your CareGuid workspace. You&apos;ll be taken to the portal for your role.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <Field label="Email address" htmlFor="email" required>
                <Input
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </Field>

              <Field label="Password" htmlFor="password" required>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    className="pr-11"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              {error ? (
                <div className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">{error}</div>
              ) : null}

              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                Sign in <ArrowRight />
              </Button>
            </form>

            <div className="my-6 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                <p className="text-xs font-semibold text-slate-800">Try a demo account</p>
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-500">
                Pick any role to pre-fill its demo credentials. All demo accounts use the password{" "}
                <code className="rounded bg-white px-1 py-0.5 font-mono text-[10px] text-teal-700 ring-1 ring-slate-200">{DEMO_PASSWORD}</code>
              </p>
              <Select
                value=""
                onChange={(event) => {
                  if (event.target.value) fillDemo(event.target.value);
                }}
                className="mt-3 w-full"
                aria-label="Choose a demo account"
              >
                <option value="">Select a role to fill credentials…</option>
                {DEMO_ACCOUNTS.map((account) => (
                  <option key={account.email} value={account.email}>
                    {roleLabel(account.role)} · {account.email}
                  </option>
                ))}
              </Select>
            </div>

            <p className="mt-6 text-center text-sm text-slate-500">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold text-teal-700 transition hover:text-teal-900">
                Create a patient account
              </Link>
            </p>
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Clinic staff accounts are provisioned by your branch or organization administrator.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-4 text-center text-[11px] text-slate-400 sm:px-10">
          Protected by server-side role and session verification.
        </div>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <div className="green-gradient absolute inset-0" />
        <div className="dot-grid absolute inset-0 opacity-20" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <p className="text-xs font-semibold tracking-[0.14em] text-teal-100/80 uppercase">CareGuid</p>

          <div className="max-w-md">
            <h2 className="text-[38px] leading-[1.1] font-semibold tracking-tight text-white xl:text-[42px]">
              One platform for every care team.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-teal-50/85">
              Patients, doctors, reception, laboratory, accounts and branch leadership each get a focused workspace backed by
              role-based access control.
            </p>

            <div className="mt-8 space-y-3 border-t border-white/15 pt-6 text-sm text-teal-50/90">
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /> Role-based access for 8 distinct portals
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /> Live appointment holds with double-booking protection
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /> End-to-end diagnostic workflow with reviewed reports
              </p>
              <p className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /> Billing with idempotent payments and refund approvals
              </p>
            </div>
          </div>

          <p className="text-xs text-teal-100/70">One account, scoped to your role automatically on sign in.</p>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<FullPageLoader label="Loading sign in..." />}>
      <LoginContent />
    </Suspense>
  );
}
