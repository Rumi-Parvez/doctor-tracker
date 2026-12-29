import { InfoPageShell } from "@/components/public/info-page-shell";

const sections = [
  {
    title: "Role-scoped access control",
    body: "Patient records are accessible only to the patient, the care team involved in their treatment, and authorized staff within the relevant branch. Following a doctor never creates a clinical assignment or exposes private records.",
  },
  {
    title: "Session security",
    body: "Authentication uses httpOnly cookies managed by the server, with role and permission checks enforced on every API request. Suspended accounts are blocked immediately and cannot access the platform.",
  },
  {
    title: "Branch isolation",
    body: "Reception, laboratory, accounts and branch management accounts only see data for their assigned branch. Organization administrators can oversee all branches with a complete audit trail.",
  },
  {
    title: "Safe content storage",
    body: "Health education articles are stored and rendered as plain text rather than raw HTML, preventing stored cross-site scripting.",
  },
  {
    title: "Audit trails",
    body: "Important actions such as bookings, consultations, lab report approvals, payments, refunds and administrative changes are logged with the actor, timestamp and branch context for accountability.",
  },
];

export default function PrivacyPage() {
  return (
    <InfoPageShell
      title="Privacy Policy"
      subtitle="How CareGuid protects patient privacy, session credentials and role-scoped records."
    >
      <div className="card-surface divide-y divide-slate-100">
        {sections.map((section) => (
          <div key={section.title} className="p-6">
            <h2 className="text-base font-semibold text-slate-900">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{section.body}</p>
          </div>
        ))}
      </div>
    </InfoPageShell>
  );
}
