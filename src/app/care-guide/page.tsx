import Link from "next/link";
import { InfoPageShell } from "@/components/public/info-page-shell";

const steps = [
  {
    step: "01",
    title: "Create your patient account",
    text: "Register with your name, email and phone. Staff accounts (doctors, reception, laboratory, accounts, managers, admins) are provisioned by your organization administrator for security.",
  },
  {
    step: "02",
    title: "Choose a doctor, branch and time",
    text: "Browse specialists and their branch schedules. Pick a real-time available slot — it is held for you for a few minutes while you confirm, and double-booking is prevented on the server.",
  },
  {
    step: "03",
    title: "Check in on appointment day",
    text: "Arrive 10 minutes early and check in at reception. You'll receive a queue token and can follow your live queue position from your patient portal.",
  },
  {
    step: "04",
    title: "Consultation & diagnostics",
    text: "Your doctor records the consultation, diagnosis and follow-up plan, and can order laboratory tests. Visit the lab collection desk for sample collection.",
  },
  {
    step: "05",
    title: "Reports, billing & follow-up",
    text: "Laboratory results are entered by technologists, reviewed by a lab reviewer and published to your portal. Invoices and payments are tracked against your visit, and you can reschedule follow-ups anytime.",
  },
];

const faqs = [
  {
    q: "How do I reschedule or cancel?",
    a: "Open My appointments in your patient portal. You can cancel or choose a new date and time; the server re-validates the new slot before confirming.",
  },
  {
    q: "When is a lab report available?",
    a: "Reports are published after results are entered and independently reviewed. You'll receive a notification and the report appears under Lab reports.",
  },
  {
    q: "Can someone else book for me?",
    a: "Yes. Reception and branch staff can book on behalf of patients at their branch. Contact your branch for assistance.",
  },
];

export default function CareGuidePage() {
  return (
    <InfoPageShell
      title="Patient care guide"
      subtitle="A straightforward walkthrough of booking, visiting, diagnostics and follow-up at CareGuid."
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

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-slate-900">Frequently asked questions</h2>
        <div className="mt-4 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q} className="border-t border-slate-100 pt-4 first:border-0 first:pt-0">
              <p className="text-sm font-semibold text-slate-800">{faq.q}</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{faq.a}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/register" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
          Create patient account
        </Link>
        <Link href="/book" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
          Book an appointment
        </Link>
      </div>
    </InfoPageShell>
  );
}
