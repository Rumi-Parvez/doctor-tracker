"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Button, Field, Input } from "@/components/ui-kit";
import { errorMessage } from "@/lib/api";

export default function RegisterPage() {
  const { register: registerUser, user, loading } = useAuth();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) router.replace("/patient/dashboard");
  }, [loading, user, router]);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    if (fullName.trim().length < 2) return setError("Enter your full name.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (password.length < 8) return setError("Password must be at least 8 characters long.");
    if (password !== confirmPassword) return setError("Passwords do not match.");

    setSubmitting(true);
    try {
      await registerUser({
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        password,
        ...(phone.trim() ? { phone: phone.trim() } : {}),
      });
      toast.success("Welcome to CareGuid! Your patient account is ready.");
      router.replace("/patient/dashboard");
    } catch (err) {
      const message = errorMessage(err, "Unable to create your account");
      setError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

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
          <div className="w-full max-w-[440px]">
            <div className="mb-7">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-teal-700 uppercase ring-1 ring-teal-100">
                Patient registration
              </span>
              <h1 className="mt-3 text-[30px] font-semibold tracking-tight text-slate-900">Create your patient account</h1>
              <p className="mt-1.5 text-sm text-slate-500">
                Book appointments, follow doctors and keep your reports and bills in one place.
              </p>
            </div>

            <form onSubmit={onSubmit} className="space-y-4">
              <Field label="Full name" htmlFor="fullName" required>
                <Input
                  id="fullName"
                  placeholder="e.g. Rahim Uddin"
                  autoComplete="name"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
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
                <Field label="Phone" htmlFor="phone" hint="Optional">
                  <Input
                    id="phone"
                    placeholder="+880 17xx-xxxxxx"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                  />
                </Field>
              </div>

              <Field label="Password" htmlFor="password" hint="At least 8 characters." required>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    autoComplete="new-password"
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

              <Field label="Confirm password" htmlFor="confirmPassword" required>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Re-enter your password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </Field>

              {error ? (
                <div className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">{error}</div>
              ) : null}

              <Button type="submit" size="lg" className="w-full" loading={submitting}>
                Create patient account <ArrowRight />
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already registered?{" "}
              <Link href="/login" className="font-semibold text-teal-700 transition hover:text-teal-900">
                Sign in
              </Link>
            </p>
            <p className="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-center text-[11px] leading-relaxed text-slate-500">
              Public registration is for patients only. Doctors and clinic staff accounts are created by your branch or
              organization administrator.
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-4 text-center text-[11px] text-slate-400 sm:px-10">
          Your health information is protected with role-based access controls.
        </div>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <div className="green-gradient absolute inset-0" />
        <div className="dot-grid absolute inset-0 opacity-20" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <p className="text-xs font-semibold tracking-[0.14em] text-teal-100/80 uppercase">CareGuid patient portal</p>
          <div className="max-w-md">
            <h2 className="text-[38px] leading-[1.1] font-semibold tracking-tight text-white xl:text-[42px]">
              Your health, organized in one calm place.
            </h2>
            <div className="mt-8 space-y-4 border-t border-white/15 pt-6 text-sm text-teal-50/90">
              {[
                "Book real-time slots across all branches",
                "Reschedule or cancel without a phone call",
                "Track your live queue position on clinic day",
                "Read reviewed lab reports the moment they're published",
                "View invoices and payment history anytime",
                "Follow your preferred doctors and their health articles",
              ].map((item) => (
                <p key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-200" /> {item}
                </p>
              ))}
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-xs text-teal-100/70">
            <ShieldCheck className="h-3.5 w-3.5" /> Private by design — only you and your care team see your records.
          </p>
        </div>
      </div>
    </div>
  );
}
