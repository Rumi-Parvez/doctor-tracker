import Link from "next/link";
import { InfoPageShell } from "@/components/public/info-page-shell";

const roles = [
  {
    title: "Patients",
    description:
      "Book and manage appointments, track live queue status, view reviewed lab reports and invoices, follow doctors and read health articles.",
  },
  {
    title: "Doctors",
    description:
      "Manage clinic appointments and queue, record consultations with diagnoses and follow-up plans, order diagnostics, author articles and review practice analytics.",
  },
  {
    title: "Reception, lab & accounts",
    description:
      "Front-desk check-in and booking, sample collection and result entry, independent report review, payments and refund approval — each in a focused portal.",
  },
  {
    title: "Branch & organization leadership",
    description:
      "Branch managers oversee their team, schedules, leaves, billing and audit trail. Super admins manage branches, doctors, staff, catalog and content across the network.",
  },
];

export default function AboutPage() {
  return (
    <InfoPageShell
      title="About CareGuid"
      subtitle="A multi-branch healthcare and diagnostic center platform built to keep patients, clinicians and operations connected — with privacy enforced on the server."
    >
      <div className="card-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">Why we built it</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Care works best when patients, doctors, laboratory staff and administrators share accurate, timely information
          without exposing private records outside the care team. CareGuid separates public discovery from private clinical
          and operational workflows, enforcing role-based permissions and branch isolation on every API request.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {roles.map((role) => (
          <div key={role.title} className="card-surface p-5">
            <h3 className="text-sm font-semibold text-slate-900">{role.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{role.description}</p>
          </div>
        ))}
      </div>

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-slate-900">How the platform is built</h2>
        <div className="mt-4 grid gap-4 text-xs leading-relaxed text-slate-600 sm:grid-cols-3">
          <div>
            <p className="font-semibold text-slate-800">Secure by default</p>
            <p className="mt-1">
              httpOnly cookie sessions, role-based route guards, branch-scoped data access and an immutable audit trail for
              sensitive actions.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800">Live & accurate</p>
            <p className="mt-1">
              Server-generated appointment slots, temporary holds with expiry, real-time queue updates and concurrency-safe
              booking.
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-800">Connected records</p>
            <p className="mt-1">
              Consultations, diagnostic orders, reviewed reports and invoices stay linked from the first booking to the final
              payment.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/doctors" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
          Browse doctors
        </Link>
        <Link href="/book" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
          Book an appointment
        </Link>
      </div>
    </InfoPageShell>
  );
}
