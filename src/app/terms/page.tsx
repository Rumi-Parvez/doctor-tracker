import { InfoPageShell } from "@/components/public/info-page-shell";

export default function TermsPage() {
  return (
    <InfoPageShell
      title="Terms & Medical Disclaimer"
      subtitle="Guidelines for using the CareGuid platform and reading published health education."
    >
      <div className="card-surface space-y-5 p-6 text-sm leading-relaxed text-slate-600 sm:p-8">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Educational content only</h2>
          <p className="mt-2">
            Articles published in the CareGuid health library are reviewed for general clarity before publication, but they
            are general health education only and are not a substitute for professional medical advice, diagnosis, or
            treatment.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-slate-900">Emergency situations</h2>
          <p className="mt-2">
            CareGuid is not an emergency medical service. If you experience a medical emergency, contact local emergency
            services or go to the nearest emergency department immediately.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-slate-900">Appointments & payments</h2>
          <p className="mt-2">
            Appointment slots are subject to doctor availability and may be rescheduled or cancelled in line with branch
            policy. Consultation and diagnostic charges are shown at the time of booking or ordering; invoices are settled
            at the branch or through supported payment methods. Refund requests are reviewed by the branch accounts team.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-slate-900">Account responsibilities</h2>
          <p className="mt-2">
            Users are responsible for keeping login credentials confidential and providing accurate account details.
            Administrators may suspend accounts that misuse the platform.
          </p>
        </div>
      </div>
    </InfoPageShell>
  );
}
