import Link from "next/link";
import { BriefcaseMedical, Building2, CalendarPlus, GraduationCap } from "lucide-react";
import { Avatar, buttonClasses } from "@/components/ui-kit";
import { formatMoney } from "@/lib/utils";
import type { Doctor } from "@/types";

export function DoctorCard({ doctor }: { doctor: Doctor }) {
  const branches = doctor.assignments || [];
  const fee = Math.min(
    doctor.consultationFee || 0,
    ...branches.map((a) => a.consultationFee ?? doctor.consultationFee ?? 0).filter((v) => v > 0)
  );
  return (
    <article className="card-surface group flex h-full flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-teal-900/5">
      <div className="flex items-start gap-3.5">
        <Avatar src={doctor.user?.avatar} name={doctor.user?.fullName} size={58} ring />
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-base font-semibold text-slate-900">Dr. {doctor.user?.fullName}</h3>
          <p className="mt-0.5 truncate text-xs font-semibold text-teal-700">{doctor.specialization?.name}</p>
          {doctor.qualifications ? (
            <p className="mt-1 flex items-start gap-1 text-[11px] leading-snug text-slate-500">
              <GraduationCap className="mt-0.5 h-3 w-3 shrink-0 text-slate-400" />
              <span className="line-clamp-1">{doctor.qualifications}</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-slate-500">
        {doctor.experienceYears > 0 ? (
          <span className="inline-flex items-center gap-1">
            <BriefcaseMedical className="h-3.5 w-3.5 text-teal-600" /> {doctor.experienceYears} yrs experience
          </span>
        ) : null}
        {doctor.languages ? <span>{doctor.languages}</span> : null}
      </div>

      <p className="mt-3 line-clamp-2 flex-1 text-xs leading-relaxed text-slate-500">
        {doctor.bio || "Dedicated specialist providing patient-centred care at CarePoint."}
      </p>

      {branches.length ? (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {branches.slice(0, 3).map((a) => (
            <span
              key={a.id}
              className="inline-flex items-center gap-1 rounded-full bg-slate-50 px-2.5 py-1 text-[10px] font-medium text-slate-600 ring-1 ring-slate-200/70"
            >
              <Building2 className="h-3 w-3 text-teal-600" /> {a.branch?.name}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-[10px] tracking-wide text-slate-400 uppercase">Consultation</p>
          <p className="text-sm font-semibold text-slate-900">{fee > 0 ? `From ${formatMoney(fee)}` : "—"}</p>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/doctors/${doctor.id}`} className={buttonClasses("outline", "sm")}>
            Profile
          </Link>
          <Link href={`/book?doctorId=${doctor.id}`} className={buttonClasses("primary", "sm")}>
            <CalendarPlus className="h-3.5 w-3.5" /> Book
          </Link>
        </div>
      </div>
    </article>
  );
}
