"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Mail, MapPin, Phone } from "lucide-react";
import { Logo } from "@/components/logo";
import { api } from "@/lib/api";
import type { Organization } from "@/types";

export function PublicFooter() {
  const { data: org } = useQuery({
    queryKey: ["public", "organization"],
    queryFn: () => api<Organization>("/public/organization"),
    staleTime: 5 * 60_000,
  });

  return (
    <footer className="mt-16 border-t border-slate-200 bg-white">
      <div className="page-shell grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-4">
        <div className="max-w-sm">
          <Logo />
          <p className="mt-4 text-sm leading-relaxed text-slate-500">
            {org?.name || "CarePoint Healthcare & Diagnostic Center"} brings doctor consultations, diagnostics and health
            education together across our branches.
          </p>
          <div className="mt-4 space-y-1.5 text-xs text-slate-500">
            {org?.phone ? (
              <p className="flex items-center gap-2">
                <Phone className="h-3.5 w-3.5 text-teal-600" /> {org.phone}
              </p>
            ) : null}
            {org?.email ? (
              <p className="flex items-center gap-2">
                <Mail className="h-3.5 w-3.5 text-teal-600" /> {org.email}
              </p>
            ) : null}
            {org?.address ? (
              <p className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-teal-600" /> {org.address}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Explore</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/doctors">Find doctors</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/book">Book appointment</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/diagnostics">Diagnostics &amp; tests</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/articles">Health articles</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/branches">Our branches</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/assistant">AI Support Chat</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Platform</h4>
          <ul className="mt-4 space-y-2.5 text-sm text-slate-500">
            <li><Link className="transition hover:text-teal-700" href="/about">About CarePoint</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/care-guide">Patient care guide</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/register">Create patient account</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/login">Staff &amp; patient sign in</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/privacy">Privacy policy</Link></li>
            <li><Link className="transition hover:text-teal-700" href="/terms">Terms &amp; disclaimer</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.14em] text-slate-900 uppercase">Branches</h4>
          <ul className="mt-4 space-y-3 text-sm text-slate-500">
            {(org?.branches || []).map((branch) => (
              <li key={branch.id}>
                <p className="font-semibold text-slate-700">{branch.name}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-500">{branch.address}, {branch.city}</p>
                <p className="mt-0.5 text-xs text-slate-400">{branch.openTime} – {branch.closeTime} · {branch.phone}</p>
              </li>
            ))}
            {!org?.branches?.length ? <li>Open 7 days across Dhaka &amp; Chattogram.</li> : null}
          </ul>
        </div>
      </div>
      <div className="border-t border-slate-100">
        <div className="page-shell flex flex-col items-center justify-between gap-2 pt-5 pb-20 text-center text-xs text-slate-400 sm:flex-row sm:pb-6 sm:text-left">
          <p>© {new Date().getFullYear()} CarePoint Healthcare &amp; Diagnostic Center. Care that stays connected.</p>
          <p>General health education only – not a substitute for professional medical advice.</p>
        </div>
      </div>
    </footer>
  );
}
