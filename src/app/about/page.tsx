import Link from "next/link";
import { InfoPageShell } from "@/components/info-page-shell";

const roles = [
  {
    title: "Patients",
    description:
      "View assigned clinicians, review personal care status history, follow specialists, and read approved health articles.",
  },
  {
    title: "Doctors",
    description:
      "Manage only assigned patient records, log timestamped care status updates, and submit health education articles for review.",
  },
  {
    title: "Administrators",
    description:
      "Provision accounts, assign care teams, moderate articles before publication, and monitor platform activity.",
  },
];

export default function AboutPage() {
  return (
    <InfoPageShell
      title="About Doctor Tracker"
      subtitle="A role-based healthcare coordination platform built to keep patient records private, care statuses clear, and medical education reviewed."
    >
      <div className="card-surface p-6 sm:p-8">
        <h2 className="text-lg font-semibold text-slate-900">Why we built it</h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-600">
          Care works best when patients, doctors, and administrators share accurate status without exposing private data
          outside the assigned care team. Doctor Tracker separates public discovery from private clinical workflows on
          both the client and server.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {roles.map((role) => (
          <div key={role.title} className="card-surface p-5">
            <h3 className="text-sm font-semibold text-slate-900">{role.title}</h3>
            <p className="mt-2 text-xs leading-relaxed text-slate-500">{role.description}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/doctors" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
          Browse doctors
        </Link>
        <Link href="/articles" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
          Read health articles
        </Link>
      </div>
    </InfoPageShell>
  );
}
