import Link from "next/link";
import { ArrowUpRight, Building2, MapPin, Users } from "lucide-react";
import type { Doctor } from "@/types";
import { Avatar, Badge, buttonClasses } from "@/components/ui-kit";
import { FollowButton } from "@/components/follow-button";

export function DoctorCard({ doctor, showFollow = true }: { doctor: Doctor; showFollow?: boolean }) {
  return (
    <div className="card-surface group relative flex h-full flex-col overflow-hidden p-5 transition duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/10">
      <div className="pointer-events-none absolute -top-10 -right-10 h-32 w-32 rounded-full bg-gradient-to-br from-teal-100/70 to-lime-100/40 blur-2xl transition group-hover:scale-110" />

      <div className="relative flex items-start gap-3.5">
        <Avatar src={doctor.avatar} name={doctor.fullName} size={58} ring />
        <div className="min-w-0 flex-1">
          <Link href={`/doctors/${doctor._id}`} className="block truncate text-[15px] font-semibold text-slate-900 transition hover:text-teal-700">
            {doctor.fullName}
          </Link>
          <p className="mt-0.5 text-xs font-semibold text-teal-700">{doctor.doctorProfile?.specialization || "General Medicine"}</p>
          <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-500">
            <Building2 className="h-3 w-3" />
            <span className="truncate">{doctor.doctorProfile?.hospital || "Independent practice"}</span>
          </p>
        </div>
      </div>

      <p className="relative mt-3.5 line-clamp-2 min-h-[2.5rem] text-xs leading-relaxed text-slate-500">
        {doctor.doctorProfile?.bio || "Experienced clinician focused on clear, compassionate patient care."}
      </p>

      <div className="relative mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50/80 p-2.5 text-center">
        <div>
          <p className="text-sm font-semibold text-slate-900">{doctor.doctorProfile?.experienceYears ?? 0}<span className="text-[10px] font-normal text-slate-400"> yrs</span></p>
          <p className="text-[10px] text-slate-500">Experience</p>
        </div>
        <div className="border-x border-slate-200/70">
          <p className="text-sm font-semibold text-slate-900">{doctor.followerCount ?? doctor.stats?.followerCount ?? 0}</p>
          <p className="text-[10px] text-slate-500">Followers</p>
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">{doctor.patientCount ?? doctor.stats?.patientCount ?? 0}</p>
          <p className="text-[10px] text-slate-500">Patients</p>
        </div>
      </div>

      <div className="relative mt-auto flex items-center gap-2 pt-4">
        <Link href={`/doctors/${doctor._id}`} className={buttonClasses("outline", "sm", "flex-1")}>
          View profile <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        {showFollow ? <FollowButton doctorId={doctor._id} initialFollowing={Boolean(doctor.isFollowing)} size="sm" /> : null}
      </div>
    </div>
  );
}
