"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { ArrowRight, CheckCircle2, Eye, EyeOff, HeartPulse, Sparkles, Stethoscope } from "lucide-react";
import { Logo } from "@/components/logo";
import { Button, Field, Input } from "@/components/ui-kit";
import { useAuth } from "@/components/auth-provider";
import { authClient } from "@/lib/auth-client";
import { roleHome } from "@/lib/utils";

const loginSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login, user, loading } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  function fillDemo(email: string, password: string) {
    setValue("email", email, { shouldValidate: true });
    setValue("password", password, { shouldValidate: true });
  }

  useEffect(() => {
    if (!loading && user) router.replace(roleHome(user.role));
  }, [loading, user, router]);

  async function onSubmit(values: LoginValues) {
    try {
      const signedIn = await login(values.email, values.password);
      const displayName = /^Dr\.?\s+/i.test(signedIn.fullName)
        ? signedIn.fullName
        : signedIn.fullName.split(" ")[0];
      toast.success(`Welcome back, ${displayName}!`);
      router.push(roleHome(signedIn.role));
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unable to sign in";
      setError("root", { message });
      toast.error(message);
    }
  }

  async function signInWithGoogle() {
    setGoogleLoading(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: `${window.location.origin}/login`,
      });
      if (result.error) throw new Error(result.error.message || "Google sign-in failed");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Google sign-in failed";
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
          <div className="w-full max-w-[420px] animate-fade-up">
            <div className="mb-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-white shadow-[0_12px_28px_-14px_rgba(15,118,110,0.9)]">
                <Stethoscope className="h-6 w-6" />
              </div>
              <h1 className="text-[30px] font-semibold tracking-tight text-slate-900">Welcome back</h1>
              <p className="mt-1.5 text-sm text-slate-500">Sign in to your care workspace to continue.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field label="Email address" htmlFor="email" error={errors.email?.message} required>
                <Input id="email" type="email" placeholder="you@example.com" autoComplete="email" {...register("email")} />
              </Field>

              <Field label="Password" htmlFor="password" error={errors.password?.message} required>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    autoComplete="current-password"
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

              <div className="flex items-center justify-between text-xs">
                <label className="flex cursor-pointer items-center gap-2 text-slate-500">
                  <input type="checkbox" className="h-3.5 w-3.5 rounded border-slate-300 text-teal-600 accent-teal-600" defaultChecked />
                  Remember me
                </label>
                <span className="text-slate-400">Your account is protected</span>
              </div>

              {errors.root?.message ? (
                <div className="rounded-xl border border-red-100 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                  {errors.root.message}
                </div>
              ) : null}

              <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>
                Sign in <ArrowRight />
              </Button>
            </form>

            <div className="my-6 flex items-center gap-3">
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
              onClick={signInWithGoogle}
            >
              <span className="mr-2 font-bold text-base">G</span> Sign in with Google
            </Button>

            <div className="mt-6 rounded-2xl border border-teal-100 bg-teal-50/50 p-3.5">
              <p className="text-[11px] font-semibold tracking-wide text-teal-900 uppercase">Demo accounts (click to fill)</p>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {[
                  { label: "Admin", email: "admin@doctortracker.com", pass: "Admin@123" },
                  { label: "Doctor", email: "sarah.ahmed@doctortracker.com", pass: "Doctor@123" },
                  { label: "Patient", email: "patient1@doctortracker.com", pass: "Patient@123" },
                ].map((demo) => (
                  <button
                    key={demo.label}
                    type="button"
                    onClick={() => fillDemo(demo.email, demo.pass)}
                    className="rounded-xl border border-teal-200/80 bg-white px-2.5 py-2 text-left transition hover:border-teal-400 hover:bg-teal-50"
                  >
                    <span className="block text-xs font-semibold text-teal-800">{demo.label}</span>
                    <span className="block truncate text-[10px] text-slate-400">{demo.email.split("@")[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            <p className="mt-7 text-center text-sm text-slate-500">
              Don&apos;t have an account?{" "}
              <Link href="/register" className="font-semibold text-teal-700 transition hover:text-teal-900">
                Create an account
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
        <div className="absolute -top-24 -right-24 h-72 w-72 rounded-full bg-lime-300/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal-300/20 blur-3xl" />

        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.16em] text-teal-50 uppercase backdrop-blur">
              Trusted care workspace
            </span>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-lime-300 text-teal-950">
              <Sparkles className="h-3 w-3" />
            </span>
          </div>

          <div className="max-w-md">
            <h2 className="text-[38px] font-semibold leading-[1.08] tracking-tight text-white xl:text-[44px]">
              Care that stays
              <br />
              one step ahead.
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-teal-50/85">
              Coordinate patients, follow trusted doctors, and read reviewed health education from one calm, secure workspace.
            </p>

            <div className="mt-7 space-y-3">
              {[
                "Role-based access for admins, doctors, and patients",
                "Care status tracking with a complete audit trail",
                "Admin-reviewed medical articles, never raw HTML",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5 text-sm text-teal-50/90">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-lime-300" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative mt-10">
            <div className="animate-float rounded-2xl border border-white/20 bg-white/95 p-4 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                    <HeartPulse className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold text-slate-800">Today&apos;s care overview</p>
                    <p className="text-[9px] text-slate-400">Secure care workspace</p>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">All systems normal</span>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: "Assigned patients", value: "30", tone: "text-teal-700 bg-teal-50" },
                  { label: "Follow-ups due", value: "6", tone: "text-amber-700 bg-amber-50" },
                  { label: "Published articles", value: "12", tone: "text-emerald-700 bg-emerald-50" },
                ].map((stat) => (
                  <div key={stat.label} className={`rounded-xl p-2.5 ${stat.tone}`}>
                    <p className="text-lg font-semibold">{stat.value}</p>
                    <p className="text-[9px] opacity-70">{stat.label}</p>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-end gap-1.5">
                {[38, 52, 45, 66, 58, 78, 64, 84, 72, 92, 80, 96].map((height, index) => (
                  <span key={index} className="flex-1 rounded-t-sm bg-gradient-to-t from-teal-600 to-lime-400" style={{ height: `${height * 0.55}px`, opacity: 0.55 + index * 0.035 }} />
                ))}
              </div>
            </div>

            <div className="absolute -top-6 -right-3 rounded-xl border border-white/30 bg-white p-3 shadow-xl">
              <p className="text-[9px] font-semibold tracking-wide text-slate-400 uppercase">Care update</p>
              <p className="mt-0.5 text-[11px] font-semibold text-slate-800">Follow-up required</p>
              <div className="mt-1.5 flex -space-x-1.5">
                {[47, 12, 32].map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={img} src={`https://i.pravatar.cc/60?img=${img}`} alt="" className="h-5 w-5 rounded-full border border-white object-cover" />
                ))}
                <span className="flex h-5 w-5 items-center justify-center rounded-full border border-white bg-teal-600 text-[8px] font-semibold text-white">+6</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
