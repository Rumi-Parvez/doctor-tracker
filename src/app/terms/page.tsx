import { InfoPageShell } from "@/components/info-page-shell";

export default function TermsPage() {
  return (
    <InfoPageShell
      title="Terms & Medical Disclaimer"
      subtitle="Guidelines for using the Doctor Tracker platform and reading published health education."
    >
      <div className="card-surface space-y-5 p-6 sm:p-8 text-sm leading-relaxed text-slate-600">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Educational content only</h2>
          <p className="mt-2">
            Articles published in the Doctor Tracker health library are reviewed for general clarity before publication,
            but they are general health education only and are not a substitute for professional medical advice,
            diagnosis, or treatment.
          </p>
        </div>

        <div>
          <h2 className="text-base font-semibold text-slate-900">Emergency situations</h2>
          <p className="mt-2">
            Doctor Tracker is not an emergency medical service. If you experience a medical emergency, contact local
            emergency services immediately.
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
