import { InfoPageShell } from "@/components/info-page-shell";

const sections = [
  {
    title: "Role-scoped access control",
    body: "Patient records are accessible only to the patient, their explicitly assigned doctors, and platform administrators. Following a doctor never creates a clinical assignment or exposes private records.",
  },
  {
    title: "Session security",
    body: "Authentication uses httpOnly session cookies managed by Better Auth alongside server-side role verification on every API request. Suspended accounts are blocked immediately and active sessions are revoked.",
  },
  {
    title: "Safe content storage",
    body: "Health education articles are stored and rendered as plain text rather than raw HTML, preventing stored cross-site scripting.",
  },
  {
    title: "Audit trails",
    body: "Important administrative actions, profile updates, and care status changes are logged with actor identity and timestamp for accountability.",
  },
];

export default function PrivacyPage() {
  return (
    <InfoPageShell
      title="Privacy Policy"
      subtitle="How Doctor Tracker protects patient privacy, session credentials, and role-scoped records."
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
