import Link from "next/link";
import { Logo } from "@/components/logo";

export function PublicFooter() {
  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="page-shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            A connected care platform for administrators, doctors, and patients. Manage care, follow trusted
            specialists, and read reviewed health education.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/doctors">Find doctors</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/articles">Health articles</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/register">Create account</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/login">Sign in</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/about">About us</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/care-guide">Care workflow</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/privacy">Privacy policy</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/terms">Terms & disclaimer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Contact</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/contact">Support & clinic info</Link></li>
            <li>24 Wellness Avenue, San Francisco</li>
            <li>+1 415 555 0100</li>
            <li>hello@doctortracker.com</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="page-shell flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Doctor Tracker. Care that stays connected.</p>
          <p>General health education only — not a substitute for professional medical advice.</p>
        </div>
      </div>
    </footer>
  );
}
