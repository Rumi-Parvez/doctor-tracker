"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { FcGoogle } from "react-icons/fc";
import { toast } from "sonner";
import { z } from "zod";

import { useAuth } from "@/components/auth-provider";
import { Logo } from "@/components/logo";
import { Button, Field, Input } from "@/components/ui-kit";
import { authClient } from "@/lib/auth-client";
import { cn, roleHome } from "@/lib/utils";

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

const roleOptions = [
  {
    value: "patient" as const,
    title: "Patient",
    description: "Follow doctors, view care status, and read health guides.",
  },
  {
    value: "doctor" as const,
    title: "Doctor",
    description: "Manage assigned patients and publish health articles.",
  },
];

export default function RegisterPage() {
  const { register: registerUser, user, loading } = useAuth();
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const {
    register,
    control,
    setValue,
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

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthError = params.get("error_description") || params.get("error");
    if (oauthError) {
      const message = oauthError.replace(/_/g, " ");
      setError("root", { message });
      toast.error(message);
    }
  }, [setError]);

  async function onSubmit(values: RegisterValues) {
    try {
      const created = await registerUser({
        fullName: values.fullName,
        email: values.email,
        phone: values.phone || undefined,
        password: values.password,
        role: values.role,
      });
      toast.success(`Your account is ready as a ${created.role}.`);
      router.push("/");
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
        errorCallbackURL: `${window.location.origin}/register`,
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
          <div className="w-full max-w-[440px]">
            <div className="mb-6">
              <h1 className="text-[30px] font-semibold tracking-tight text-slate-900">Create your account</h1>
              <p className="mt-1.5 text-sm text-slate-500">Choose your account type and enter your details.</p>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field label="I am signing up as" error={errors.role?.message} required>
                <input type="hidden" {...register("role")} />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 sm:gap-3" role="radiogroup" aria-label="Account role">
                  {roleOptions.map((option) => {
                    const selected = signupRole === option.value;
                    return (
                      <div
                        key={option.value}
                        role="radio"
                        aria-checked={selected}
                        tabIndex={0}
                        onClick={() => setValue("role", option.value, { shouldValidate: true })}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault();
                            setValue("role", option.value, { shouldValidate: true });
                          }
                        }}
                        className={cn(
                          "cursor-pointer rounded-xl border p-3.5 text-left transition select-none",
                          selected
                            ? "border-teal-600 bg-teal-50/60 ring-2 ring-teal-600/15"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                        )}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className={cn("text-sm font-semibold", selected ? "text-teal-900" : "text-slate-800")}>
                            {option.title}
                          </span>
                          <span
                            className={cn(
                              "flex h-4 w-4 items-center justify-center rounded-full border",
                              selected ? "border-teal-600 bg-teal-600" : "border-slate-300 bg-white"
                            )}
                          >
                            {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] leading-snug text-slate-500">{option.description}</p>
                      </div>
                    );
                  })}
                </div>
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
              <span className="mr-2 font-bold text-base"><FcGoogle />
</span> Sign up with Google
            </Button>

            <p className="mt-6 text-center text-sm text-slate-500">
              Already have an account?{" "}
              <Link href="/login" className="font-semibold text-teal-700 transition hover:text-teal-900">
                Sign in
              </Link>
            </p>
          </div>
        </div>

        <div className="border-t border-slate-100 px-6 py-4 text-center text-[11px] text-slate-400 sm:px-10">
          Administrator access is provisioned separately.
        </div>
      </div>

      <div className="relative hidden overflow-hidden lg:block">
        <div className="green-gradient absolute inset-0" />
        <div className="relative flex h-full flex-col justify-between p-12 xl:p-16">
          <p className="text-xs font-semibold tracking-[0.14em] text-teal-100/80 uppercase">Doctor Tracker</p>

          <div className="max-w-md">
            <h2 className="text-[38px] font-semibold leading-[1.1] tracking-tight text-white xl:text-[42px]">
              Your care, clearly connected.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-teal-50/85">
              See your assigned doctor, follow specialists you trust, and keep up with reviewed health education in one place.
            </p>

            <div className="mt-8 space-y-4 border-t border-white/15 pt-6">
              {[
                { title: "Find the right specialist", text: "Search by name, hospital, or specialization." },
                { title: "Follow doctors you trust", text: "Build a personal feed of their published articles." },
                { title: "Read reviewed education", text: "Every public article passes admin moderation." },
              ].map((item) => (
                <div key={item.title}>
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="mt-0.5 text-xs text-teal-50/75">{item.text}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-teal-100/70">
            Privacy-first by design — patients only ever see their own private records.
          </p>
        </div>
      </div>
    </div>
  );
}
