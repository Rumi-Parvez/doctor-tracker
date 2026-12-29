"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Building2, CalendarPlus, Clock3, Mail, MapPin, Phone, Stethoscope } from "lucide-react";
import { PublicShell, PublicPageHeader } from "@/components/public/public-shell";
import { Badge, buttonClasses } from "@/components/ui-kit";
import { apiFetch } from "@/lib/api";
import { formatTime } from "@/lib/utils";
import type { Branch } from "@/types";

export default function BranchesPage() {
  const { data, isLoading } = useQuery({
    queryKey: ["public", "branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    staleTime: 5 * 60_000,
  });
  const branches = data?.data || [];

  return (
    <PublicShell>
      <PublicPageHeader
        eyebrow="Locations"
        title="Our branches"
        description="Visit us at any of our branches for consultations, sample collection and diagnostics. Each branch has its own opening hours and specialist team."
      />
      <main className="page-shell py-10">
        {isLoading ? (
          <div className="grid gap-5 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-72 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        ) : (
          <div className="grid gap-5 lg:grid-cols-3">
            {branches.map((branch) => (
              <div key={branch.id} className="card-surface overflow-hidden">
                <div className="green-gradient px-5 py-5 text-white">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
                      <Building2 className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-white/15 px-2.5 py-1 font-mono text-[10px] font-semibold">{branch.code}</span>
                  </div>
                  <h2 className="mt-4 text-xl font-semibold tracking-tight">{branch.name}</h2>
                  <p className="mt-0.5 text-xs text-teal-50/80">CareGuid Healthcare &amp; Diagnostic Center</p>
                </div>
                <div className="space-y-3 p-5 text-sm">
                  <p className="flex items-start gap-2 text-slate-600">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> {branch.address}, {branch.city}
                  </p>
                  <p className="flex items-center gap-2 text-slate-600">
                    <Clock3 className="h-4 w-4 shrink-0 text-teal-600" /> {formatTime(branch.openTime)} – {formatTime(branch.closeTime)} daily
                  </p>
                  {branch.phone ? (
                    <p className="flex items-center gap-2 text-slate-600">
                      <Phone className="h-4 w-4 shrink-0 text-teal-600" /> {branch.phone}
                    </p>
                  ) : null}
                  {branch.email ? (
                    <p className="flex items-center gap-2 text-slate-600">
                      <Mail className="h-4 w-4 shrink-0 text-teal-600" /> {branch.email}
                    </p>
                  ) : null}
                  <div className="flex items-center gap-2 pt-1">
                    <Badge tone="green" dot>
                      Open daily
                    </Badge>
                    <Badge tone="slate">{branch.timezone}</Badge>
                  </div>
                  <div className="grid gap-2 pt-2 sm:grid-cols-2">
                    <Link href={`/book?branchId=${branch.id}`} className={buttonClasses("primary", "md", "w-full")}>
                      <CalendarPlus className="h-4 w-4" /> Book
                    </Link>
                    <Link href={`/doctors?branchId=${branch.id}`} className={buttonClasses("outline", "md", "w-full")}>
                      <Stethoscope className="h-4 w-4" /> Doctors
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-10 grid gap-4 rounded-2xl border border-teal-100 bg-teal-50/50 p-6 sm:grid-cols-3">
          <div>
            <p className="text-sm font-semibold text-teal-900">Need help choosing a branch?</p>
            <p className="mt-1 text-xs leading-relaxed text-teal-800/75">
              Pick the branch most convenient for you — your doctor, lab reports and invoices stay connected across all
              CareGuid locations.
            </p>
          </div>
          <div className="sm:col-span-2 sm:pl-6">
            <p className="text-xs font-semibold tracking-wide text-teal-900 uppercase">Before you visit</p>
            <ul className="mt-2 grid gap-1.5 text-xs text-teal-800/80 sm:grid-cols-2">
              <li>• Arrive 10 minutes before your appointment time.</li>
              <li>• Check in at the reception desk with your booking code.</li>
              <li>• Bring previous prescriptions and reports if relevant.</li>
              <li>• Fasting tests require 8–12 hours of fasting.</li>
            </ul>
          </div>
        </div>
      </main>
    </PublicShell>
  );
}
