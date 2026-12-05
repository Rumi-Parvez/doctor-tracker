"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DoctorCard } from "@/components/doctor-card";
import { buttonClasses, Skeleton } from "@/components/ui-kit";
import type { Doctor } from "@/types";

export function TeamSection({
  doctors,
  loading,
}: {
  doctors: Doctor[];
  loading: boolean;
}) {
  return (
    <section className="bg-[#f4f9fa] py-16 lg:py-20">
      <div className="page-shell">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="text-3xl font-semibold tracking-tight text-slate-900 sm:text-[36px]">
            Highly Qualified Team
          </h2>
          <p className="mt-2.5 text-sm text-slate-500">
            Meet verified specialists across cardiology, neurology, pediatrics, and family medicine.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {loading
            ? Array.from({ length: 3 }).map((_, index) => (
                <div key={index} className="card-surface p-5">
                  <div className="flex gap-3">
                    <Skeleton className="h-14 w-14 rounded-full" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-3 w-1/2" />
                    </div>
                  </div>
                  <Skeleton className="mt-4 h-12 w-full" />
                  <Skeleton className="mt-4 h-9 w-full" />
                </div>
              ))
            : doctors.slice(0, 3).map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}
        </div>

        <div className="mt-8 text-center">
          <Link href="/doctors" className={buttonClasses("outline", "md", "rounded-full bg-white px-6")}>
            View all doctors <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
