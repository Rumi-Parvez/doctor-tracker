"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CalendarPlus, LogIn, ShieldCheck } from "lucide-react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { useAuth } from "@/components/auth-provider";
import { BookingWizard } from "@/components/portal/booking-wizard";
import { FullPageLoader, buttonClasses } from "@/components/ui-kit";
import { roleHome } from "@/lib/utils";

function BookContent() {
  const searchParams = useSearchParams();
  const { user, loading } = useAuth();
  const doctorId = searchParams.get("doctorId");
  const branchId = searchParams.get("branchId");
  const next = `/book${typeof window !== "undefined" ? window.location.search : ""}`;

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Appointment booking"
        title="Book your appointment"
        description="Choose a branch, doctor, date and an available time slot. Availability is verified live by the clinic server, and your selected slot is held while you confirm."
      />
      <main className="page-shell py-8 lg:py-10">
        {loading ? (
          <FullPageLoader label="Checking your session..." />
        ) : !user ? (
          <div className="card-surface mx-auto max-w-xl p-8 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
              <CalendarPlus className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-xl font-semibold tracking-tight text-slate-900">Sign in to reserve your slot</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
              A patient account is required to hold and confirm appointments and to keep your bookings, reports and invoices
              together. New here? Registration takes less than a minute.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Link href={`/login?next=${encodeURIComponent(next)}`} className={buttonClasses("primary", "lg")}>
                <LogIn className="h-4 w-4" /> Sign in to book
              </Link>
              <Link href="/register" className={buttonClasses("outline", "lg")}>
                Create patient account
              </Link>
            </div>
            <p className="mt-5 inline-flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600" /> You can browse doctors without an account.
            </p>
          </div>
        ) : user.role === "PATIENT" ? (
          <BookingWizard
            mode="patient"
            initialBranchId={branchId}
            initialDoctorId={doctorId}
          />
        ) : user.role === "RECEPTIONIST" || user.role === "BRANCH_MANAGER" ? (
          <div className="card-surface mx-auto max-w-xl p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">Book from your workspace</h2>
            <p className="mt-2 text-sm text-slate-500">
              Staff accounts can book on behalf of patients from the {user.role === "RECEPTIONIST" ? "Reception" : "Manager"} workspace.
            </p>
            <Link
              href={user.role === "RECEPTIONIST" ? "/reception/book" : "/manager/appointments"}
              className={buttonClasses("primary", "md", "mt-5")}
            >
              Go to booking
            </Link>
          </div>
        ) : (
          <div className="card-surface mx-auto max-w-xl p-8 text-center">
            <h2 className="text-lg font-semibold text-slate-900">Patient booking is not available for this account</h2>
            <p className="mt-2 text-sm text-slate-500">
              You are signed in as {user.fullName}. Use your staff workspace or sign in with a patient account to book an
              appointment.
            </p>
            <Link href={roleHome(user.role)} className={buttonClasses("outline", "md", "mt-5")}>
              Go to my dashboard
            </Link>
          </div>
        )}
      </main>
    </PublicShell>
  );
}

export default function BookPage() {
  return (
    <Suspense fallback={<div className="page-shell py-16"><FullPageLoader label="Loading booking..." /></div>}>
      <BookContent />
    </Suspense>
  );
}
