"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Avatar, buttonClasses } from "@/components/ui-kit";
import type { Doctor } from "@/types";

export function HeroSection({
  featuredDoctor,
  doctorCount,
  articleCount,
}: {
  featuredDoctor?: Doctor;
  doctorCount: number;
  articleCount: number;
}) {
  return (
    <section className="page-shell pt-4 pb-10 sm:pt-6 sm:pb-12">
      <div className="overflow-hidden rounded-3xl bg-gradient-to-br from-[#eef6f8] via-[#f2f9f8] to-[#e7f3f2] px-5 py-8 sm:rounded-[2rem] sm:px-10 sm:py-10 lg:px-14 lg:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          <div className="min-w-0">
            <h1 className="max-w-xl text-[32px] font-semibold leading-[1.1] tracking-tight text-slate-900 sm:text-[48px] lg:text-[54px]">
              Connected Care, Guiding Every Patient.
            </h1>
            <p className="mt-4 max-w-lg text-[15px] leading-relaxed text-slate-600">
              Find trusted specialists, follow their reviewed health education, and keep every patient&apos;s care status
              organized in one clear workspace.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                href="/doctors"
                className={buttonClasses("primary", "lg", "rounded-full bg-slate-900 px-6 text-white hover:bg-slate-800")}
              >
                Find a doctor
              </Link>
              <Link
                href="/articles"
                className={buttonClasses("outline", "lg", "rounded-full border-slate-300 bg-white/80 px-6 hover:bg-white")}
              >
                Health articles <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-3">
              <div className="flex -space-x-2">
                {[47, 12, 32, 44].map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={img}
                    src={`https://i.pravatar.cc/80?img=${img}`}
                    alt=""
                    className="h-8 w-8 rounded-full border-2 border-white object-cover"
                  />
                ))}
              </div>
              <p className="text-xs font-medium text-slate-600">Trusted by patients, doctors, and care teams</p>
            </div>

            <div className="mt-7 flex flex-wrap gap-6 border-t border-slate-200/70 pt-6 sm:mt-8 sm:gap-10">
              <div>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{doctorCount || 8}+</p>
                <p className="mt-0.5 text-xs text-slate-500">Verified Specialists</p>
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">{articleCount || 12}+</p>
                <p className="mt-0.5 text-xs text-slate-500">Reviewed Health Guides</p>
              </div>
            </div>
          </div>

          <div className="relative mx-auto w-full min-w-0 max-w-[480px]">
            <div className="relative h-[300px] overflow-hidden rounded-2xl bg-white shadow-sm sm:h-[420px] sm:rounded-[1.75rem] lg:h-[440px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1000&q=85"
                alt="Doctor in clinic"
                className="h-full w-full object-cover object-top"
              />
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-900/40 to-transparent" />

              
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
