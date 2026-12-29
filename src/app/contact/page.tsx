"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Mail, MapPin, Phone } from "lucide-react";
import { InfoPageShell } from "@/components/public/info-page-shell";
import { apiFetch } from "@/lib/api";
import type { Organization } from "@/types";

export default function ContactPage() {
  const { data: org } = useQuery({
    queryKey: ["public", "organization"],
    queryFn: () => apiFetch<Organization>("/public/organization").then((r) => r.data),
    staleTime: 5 * 60_000,
  });

  return (
    <InfoPageShell
      title="Contact & Support"
      subtitle="Reach the CareGuid team for appointment help, account support or branch inquiries."
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card-surface p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            <MapPin className="h-3.5 w-3.5 text-teal-600" /> Head office
          </p>
          <p className="mt-2 text-sm font-medium text-slate-800">
            {org?.address || "House 27, Road 3, Dhanmondi, Dhaka"} {org?.address ? "" : ""}
          </p>
        </div>
        <div className="card-surface p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            <Phone className="h-3.5 w-3.5 text-teal-600" /> Phone
          </p>
          <p className="mt-2 text-sm font-medium text-slate-800">{org?.phone || "+880 1711-000100"}</p>
        </div>
        <div className="card-surface p-5">
          <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-400 uppercase">
            <Mail className="h-3.5 w-3.5 text-teal-600" /> Email
          </p>
          <p className="mt-2 text-sm font-medium text-slate-800">{org?.email || "hello@careguid.com"}</p>
        </div>
      </div>

      {org?.branches?.length ? (
        <div className="card-surface p-6">
          <h2 className="text-base font-semibold text-slate-900">Our branches</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-3">
            {org.branches.map((branch) => (
              <div key={branch.id} className="rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                <p className="text-sm font-semibold text-slate-800">{branch.name}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  {branch.address}, {branch.city}
                </p>
                <p className="mt-2 text-xs text-slate-600">
                  {branch.phone} {branch.email ? `· ${branch.email}` : ""}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="card-surface p-6">
        <h2 className="text-base font-semibold text-slate-900">Need workspace help?</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          Patients can update their profile details, reschedule appointments and download reports from the patient portal.
          Clinic staff should contact their branch manager for account changes; branch managers can provision reception,
          laboratory and accounts accounts directly.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/login" className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-teal-800">
            Sign in to workspace
          </Link>
          <Link href="/doctors" className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
            Find a doctor
          </Link>
        </div>
      </div>
    </InfoPageShell>
  );
}
