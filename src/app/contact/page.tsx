import Link from "next/link";
import { InfoPageShell } from "@/components/info-page-shell";

export default function ContactPage() {
  return (
    <InfoPageShell
      title="Contact & Support"
      subtitle="Reach the Doctor Tracker clinic operations team for account support or doctor onboarding inquiries."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase">Clinic address</p>
          <p className="mt-2 text-sm font-medium text-slate-800">24 Wellness Avenue, San Francisco, CA</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase">Phone</p>
          <p className="mt-2 text-sm font-medium text-slate-800">+1 415 555 0100</p>
        </div>
        <div className="card-surface p-5">
          <p className="text-xs font-semibold text-slate-400 uppercase">Email</p>
          <p className="mt-2 text-sm font-medium text-slate-800">hello@doctortracker.com</p>
        </div>
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-slate-900">Need workspace help?</h2>
        <p className="mt-2 text-sm text-slate-600">
          Patients can update their profile details from the patient workspace. Clinic administrators handle doctor
          assignments and account status updates.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
            Sign in to workspace
          </Link>
          <Link href="/doctors" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Find a doctor
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
