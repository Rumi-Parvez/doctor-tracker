import Link from "next/link";
import { InfoPageShell } from "@/components/info-page-shell";

const steps = [
  {
    step: "01",
    title: "Account setup & role verification",
    text: "Patients and doctors can register directly, while administrator accounts are provisioned separately. All permissions are checked on the API.",
  },
  {
    step: "02",
    title: "Care team assignment",
    text: "Clinic administrators assign doctors to patients. Doctors only ever see and update patients assigned to them.",
  },
  {
    step: "03",
    title: "Care status & audit history",
    text: "Every change between Active, Follow-up Required, Completed, and Archived writes an immutable care-status history record with notes and timestamps.",
  },
  {
    step: "04",
    title: "Doctor following & health library",
    text: "Patients can follow any active doctor to build a personal feed of admin-reviewed health articles without altering clinical assignments.",
  },
];

export default function CareGuidePage() {
  return (
    <InfoPageShell
      title="How Care Tracking Works"
      subtitle="A straightforward workflow connecting doctor discovery, assigned patient care, and moderated health reading."
    >
      <div className="space-y-4">
        {steps.map((item) => (
          <div key={item.step} className="card-surface flex gap-4 p-6">
            <span className="text-sm font-semibold text-teal-700">{item.step}</span>
            <div>
              <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{item.text}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
          Create an account
        </Link>
        <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
          Sign in
        </Link>
      </div>
    </InfoPageShell>
  );
}
