"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, BadgeCheck, BookOpen, Eye, EyeOff, HeartPulse, ShieldCheck, Sparkles, Stethoscope, UserRound } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button, Field, Input } from "@/components/ui-kit";
import { useAuth } from "@/components/auth-provider";
import { authClient } from "@/lib/auth-client";
import { roleHome } from "@/lib/utils";

const registerSchema = z
  .object({
    fullName: z.string().min(2, "Enter your full name").max(120),
    email: z.string().min(1, "Email is required").email("Enter a valid email address"),
    phone: z.string().max(30).optional(),
    role: z.enum(["patient", "doctor"]),
    password: z.string().min(8, "Use at least 8 characters").max(72),
    confirmPassword: z.string().min(1, "Confirm your password"),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const { register: registerUser, user, loading } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { fullName: "", email: "", phone: "", role: "patient", password: "", confirmPassword: "" },
  });
  const signupRole = useWatch({ control, name: "role" });

  useEffect(() => {
    if (!loading && user) router.replace(roleHome(user.role));
  }, [loading, user, router]);

  async function onSubmit(values: RegisterValues) {
    try {
      const created = await registerUser({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
        role: values.role,
      });
      toast.success("Your account is ready");
      router.push(roleHome(created.role));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to create account";
      setError("root", { message });
      toast.error(message);
    }
  }

  async function signUpWithGoogle() {
    setGoogleLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/login`,
        additionalData: { role: signupRole },
      });
      if (result.error) throw new Error(result.error.message || "Google sign-up failed");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-up failed";
      setError("root", { message });
      toast.error(message);
    } finally {
      setGoogleLoading(false);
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
          <div className="w-full max-w-[440px] animate-fade-up">
            <div className="mb-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-[0_12px_28px_-14px_rgba(15,118,110,0.9)]">
                <UserRound className="h-6 w-6" />
              </div>
              <h1 className="text-[30px] font-semibold tracking-tight text-slate-900">Create your account</h1>
              <p className="mt-1.5 text-sm text-slate-500">Create an account to connect with your care team.</p>
            </div>

            <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-teal-100 bg-teal-50/60 px-3.5 py-3">
              <Stethoscope className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
              <p className="text-[11px] leading-relaxed text-teal-900/80">
                Choose whether you are joining as a patient or a doctor. Administrator access is managed separately.
              </p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field label="I am signing up as" htmlFor="role" error={errors.role?.message} required>
                <select
                  id="role"
                  className="flex h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 shadow-sm outline-none transition focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10"
                  {...register("role")}
                >
                  <option value="patient">Patient</option>
                  <option value="doctor">Doctor</option>
                </select>
              </Field>

              <Field label="Full name" htmlFor="fullName" error={errors.fullName?.message} required>
                <Input id="fullName" placeholder="Alex Morgan" autoComplete="name" {...register("fullName")} />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Email address" htmlFor="email" error={errors.email?.message} required>
                  <Input id="email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
                </Field>
                <Field label="Phone (optional)" htmlFor="phone" error={errors.phone?.message}>
                  <Input id="phone" placeholder="+1 415 555 0100" autoComplete="tel" {...register("phone")} />
                </Field>
              </div>

              <Field label="Password" htmlFor="password" error={errors.password?.message} hint="Use 8+ characters with a mix of letters and numbers." required>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a password"
                    autoComplete="new-password"
                    className="pr-11"
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute top-1/2 right-2 -translate-y-1/2 rounded-lg p-2 text-slate-400 transition hover:bg-slate-50 hover:text-slate-700"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              <Field label="Confirm password" htmlFor="confirmPassword" error={errors.confirmPassword?.message} required>
                <Input
                  id="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  placeholder="Repeat your password"
                  autoComplete="new-password"
                  {...register("confirmPassword")}
                />
              </Field>

              {errors.root?.message ? (
                <div className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errors.root.message}
                </div>
              ) : null}

              <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                Create account <ArrowRight />
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-100" />
              <span className="text-[10px] font-semibold tracking-[0.14em] text-slate-400 uppercase">Or continue with</span>
              <div className="h-px flex-1 bg-slate-100" />
            </div>

            <Button
              type="button"
              variant="outline"
              size="lg"
              className="w-full border-slate-200 bg-slate-50 text-slate-800 hover:bg-slate-100"
              loading={googleLoading}
              onClick={signUpWithGoogle}
            >
              <span className="mr-2 font-bold text-base">G</span> Sign up with Google
            </Button>

            <p className="mt-5 text-center text-[11px] leading-relaxed text-slate-400">
              By creating an account, you agree to use Doctor Tracker for your care needs. Health articles are general education, not medical advice.
            </p>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal-700 transition hover:text-teal-900">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-4 text-center text-[11px] text-slate-400 sm:px-10">
          Protected by Better Auth and server-side role checks.
        </div>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <div className="green-gradient absolute inset-0" />
        <div className="dot-grid absolute inset-0 opacity-[0.12]" />
        <div className="absolute -top-20 -left-24 h-72 w-72 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="absolute right-0 -bottom-24 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-teal-50 uppercase backdrop-blur">
              Patient workspace
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-300 text-teal-950">
              <Sparkles className="h-3 w-3" />
            </span>
          </div>

          <div className="max-w-md">
            <h2 className="text-[38px] font-semibold leading-[1.08] tracking-tight text-white xl:text-[44px]">
              Your care,
              <br />
              clearly connected.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-teal-50/85">
              See your assigned doctor, follow specialists you trust, and keep up with reviewed health education in one place.
            </p>

            <div className="mt-8 space-y-4">
              {[
                { icon: Stethoscope, title: "Find the right specialist", text: "Search by name, hospital, or specialization." },
                { icon: HeartPulse, title: "Follow doctors you trust", text: "Build a personal feed of their published articles." },
                { icon: BookOpen, title: "Read reviewed education", text: "Every public article passes admin moderation." },
              ].map((item) => (
                <div key={item.title} className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/5 p-3 backdrop-blur-sm">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-lime-300">
                    <item.icon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-white">{item.title}</p>
                    <p className="mt-0.5 text-[11px] text-teal-50/70">{item.text}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 rounded-2xl border border-white/15 bg-white/10 p-4 backdrop-blur">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-teal-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Privacy-first by design</p>
              <p className="mt-0.5 text-[11px] text-teal-50/70">Patients can only ever see their own private records.</p>
            </div>
            <BadgeCheck className="ml-auto h-5 w-5 text-lime-300" />
          </div>
        </div>
      </div>
    </div>
  );
}
