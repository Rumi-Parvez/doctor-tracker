import Link from "next/link";
import { HeartPulse, Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/logo";

export function PublicFooter() {
  return (
    <footer className="mt-20 border-t border-slate-200 bg-white">
      <div className="page-shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            A secure, connected care platform for administrators, doctors, and patients. Manage care, follow trusted
            specialists, and read reviewed health education.
          </p>
          <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
            <HeartPulse className="h-3.5 w-3.5 text-teal-600" />
            Built with privacy and clarity in mind.
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/doctors">Find doctors</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/articles">Health articles</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/register">Create patient account</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/login">Sign in</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li>Role-based access</li>
            <li>Care status tracking</li>
            <li>Doctor following</li>
            <li>Reviewed medical content</li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Demo clinic</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-500">
            <li className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 text-teal-600" /> 24 Wellness Avenue, San Francisco</li>
            <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-teal-600" /> +1 415 555 0100</li>
            <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-teal-600" /> hello@doctortracker.com</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="page-shell flex flex-col items-center justify-between gap-2 py-5 text-xs text-slate-400 sm:flex-row">
          <p>© {new Date().getFullYear()} Doctor Tracker. Educational demo with fictional data.</p>
          <p>General health education only — not a substitute for professional medical advice.</p>
        </div>
      </div>
    </footer>
  );
}
