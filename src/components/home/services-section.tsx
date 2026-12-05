"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Avatar } from "@/components/ui-kit";
import type { Doctor } from "@/types";

const pillars = [
  {
    title: "Assigned Care Teams",
    text: "Doctors access only patients assigned to them, keeping every clinical record focused and private.",
  },
  {
    title: "Follow Trusted Specialists",
    text: "Patients follow doctors to build a personal feed of reviewed articles without sharing private data.",
  },
  {
    title: "Moderated Health Library",
    text: "Every public article is reviewed by an administrator and stored safely as plain text.",
  },
];

export function ServicesSection({ spotlightDoctor }: { spotlightDoctor?: Doctor }) {
  return (
    <section className="page-shell py-14 lg:py-20">
      <div className="grid gap-6 lg:grid-cols-2 lg:items-end">
        <h2 className="max-w-md text-3xl font-semibold leading-tight tracking-tight text-slate-900 sm:text-[36px]">
          We provide a clear path for connected care
        </h2>
        <p className="max-w-md text-sm leading-relaxed text-slate-500 lg:ml-auto">
          Three clear roles — administrators, doctors, and patients — working in one calm platform where everyone sees
          only what belongs to them.
        </p>
      </div>

      <div className="mt-8 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
        <div className="relative min-h-[260px] min-w-0 overflow-hidden rounded-3xl bg-[#eef6f8] sm:min-h-[290px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="https://images.unsplash.com/photo-1612349317150-e413f6a5b16d?auto=format&fit=crop&w=1000&q=85"
            alt="Clinician portrait"
            className="h-full max-h-[340px] w-full object-cover object-top"
          />
         
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-3xl border border-slate-200/80 bg-[#f6f9fb] p-6 sm:p-9">
          <div>
            <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase">Care continuity</p>
            <h3 className="mt-3 text-2xl font-semibold tracking-tight text-slate-900">
              Track every update with clarity
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              Care statuses move cleanly from active to follow-up required or completed, with every change recorded in a
              timestamped audit trail.
            </p>
          </div>
          <div className="mt-6">
            <Link
              href="/care-guide"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 transition hover:text-teal-700"
            >
              See how care tracking works <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {pillars.map((item) => (
          <div key={item.title} className="rounded-2xl border border-slate-200/80 bg-[#f8fbfc] p-6">
            <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
