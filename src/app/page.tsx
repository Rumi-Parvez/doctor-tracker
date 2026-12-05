"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CalendarCheck,
  CheckCircle2,
  HeartPulse,
  MapPin,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Users,
} from "lucide-react";
import { PublicNavbar } from "@/components/public-navbar";
import { PublicFooter } from "@/components/public-footer";
import { DoctorCard } from "@/components/doctor-card";
import { ArticleCard } from "@/components/article-card";
import { Badge, buttonClasses, Skeleton } from "@/components/ui-kit";
import { apiFetch } from "@/lib/api";
import type { Article, Doctor } from "@/types";

export default function HomePage() {
  const { data: doctorsResponse, isLoading: doctorsLoading } = useQuery({
    queryKey: ["doctors", "featured"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 4 } }),
  });

  const { data: articlesResponse, isLoading: articlesLoading } = useQuery({
    queryKey: ["articles", "featured"],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { limit: 3 } }),
  });

  const doctors = doctorsResponse?.data || [];
  const articles = articlesResponse?.data || [];

  return (
    <div className="min-h-screen bg-white">
      <PublicNavbar />

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 soft-mint" />
        <div className="dot-grid absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_85%)]" />
        <div className="absolute -top-24 right-0 h-80 w-80 rounded-full bg-lime-200/30 blur-3xl" />
        <div className="page-shell relative grid gap-12 pt-14 pb-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center lg:pt-20 lg:pb-24">
          <div className="animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-200/70 bg-white/80 py-1.5 pr-3 pl-1.5 shadow-sm backdrop-blur">
              <span className="flex items-center gap-1 rounded-full bg-teal-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                <Sparkles className="h-2.5 w-2.5" /> New
              </span>
              <span className="text-[11px] font-medium text-teal-900">Connected care for every role</span>
            </div>

            <h1 className="mt-6 max-w-xl text-[42px] font-semibold leading-[1.06] tracking-tight text-slate-900 sm:text-[54px] lg:text-[60px]">
              Your health, with a doctor who <span className="text-gradient">actually knows you.</span>
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-slate-600">
              Doctor Tracker brings patients, doctors, and care teams into one calm workspace. Discover specialists,
              follow their guidance, and keep your care status clear — all in one secure place.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/doctors" className={buttonClasses("primary", "lg", "shadow-lg shadow-teal-900/15")}>
                <Search className="h-4 w-4" /> Find a doctor
              </Link>
              <Link href="/articles" className={buttonClasses("outline", "lg", "bg-white/80 backdrop-blur")}>
                <BookOpen className="h-4 w-4" /> Read health articles
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <div className="flex -space-x-2.5">
                {[47, 12, 32, 44, 15].map((img) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={img}
                    src={`https://i.pravatar.cc/80?img=${img}`}
                    alt=""
                    className="h-8 w-8 rounded-full border-2 border-white object-cover shadow-sm"
                  />
                ))}
              </div>
              <div>
                <div className="flex items-center gap-1 text-amber-500">
                  {[0, 1, 2, 3, 4].map((star) => (
                    <Star key={star} className="h-3 w-3 fill-current" />
                  ))}
                  <span className="ml-1 text-[11px] font-semibold text-slate-700">4.9</span>
                </div>
                <p className="text-[11px] text-slate-500">Loved by connected care teams</p>
              </div>
              <div className="h-8 w-px bg-slate-200" />
              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 text-teal-600" />
                Private by default
              </div>
            </div>
          </div>

          {/* Hero visual */}
          <div className="relative mx-auto w-full max-w-[520px] animate-fade-up [animation-delay:120ms]">
            <div className="absolute -inset-5 rounded-[2.6rem] bg-gradient-to-br from-teal-200/50 via-lime-100/40 to-white/10 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/80 bg-white p-2.5 shadow-[0_30px_80px_-35px_rgba(15,118,110,0.55)]">
              <div className="relative h-[390px] overflow-hidden rounded-[1.55rem] sm:h-[430px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://images.unsplash.com/photo-1559839734-2b71ea197ec2?auto=format&fit=crop&w=1000&q=85"
                  alt="Doctor smiling in a bright clinic"
                  className="h-full w-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-teal-950/85 via-teal-950/10 to-transparent" />
                <div className="absolute top-4 left-4 flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1.5 text-[10px] font-semibold text-teal-800 shadow-sm backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Accepting patients
                </div>
                <div className="absolute top-4 right-4 flex items-center gap-1.5 rounded-full bg-teal-900/60 px-2.5 py-1.5 text-[10px] font-semibold text-white backdrop-blur">
                  <ShieldCheck className="h-3 w-3 text-lime-300" /> Verified profile
                </div>

                <div className="absolute inset-x-4 bottom-4">
                  <div className="rounded-2xl border border-white/20 bg-white/95 p-3.5 shadow-lg backdrop-blur">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">Dr. Sarah Ahmed</p>
                        <p className="text-[11px] text-teal-700">Cardiology · City Medical Center</p>
                      </div>
                      <Badge tone="green" dot>Active</Badge>
                    </div>
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-100 pt-2.5 text-center">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">12</p>
                        <p className="text-[9px] text-slate-500">Years exp.</p>
                      </div>
                      <div className="border-x border-slate-100">
                        <p className="text-sm font-semibold text-slate-900">18</p>
                        <p className="text-[9px] text-slate-500">Followers</p>
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">4</p>
                        <p className="text-[9px] text-slate-500">Articles</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="absolute -left-3 top-24 hidden rounded-xl border border-slate-100 bg-white p-3 shadow-xl sm:block animate-float [animation-delay:1s]">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-teal-700">
                  <CalendarCheck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">Care status</p>
                  <p className="text-[11px] font-semibold text-slate-800">Follow-up scheduled</p>
                </div>
              </div>
            </div>

            <div className="absolute -right-2 bottom-24 hidden rounded-xl border border-slate-100 bg-white p-3 shadow-xl sm:block animate-float">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-lime-50 text-lime-700">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[9px] font-medium tracking-wide text-slate-400 uppercase">Moderation</p>
                  <p className="text-[11px] font-semibold text-slate-800">Article approved</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Trust strip */}
        <div className="page-shell relative pb-12">
          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-4 shadow-sm backdrop-blur sm:grid-cols-4 sm:gap-6 sm:p-5">
            {[
              { icon: Stethoscope, value: "8", label: "Specialist profiles" },
              { icon: Users, value: "30", label: "Patient records" },
              { icon: BookOpen, value: "20", label: "Health articles" },
              { icon: HeartPulse, value: "35", label: "Care connections" },
            ].map((stat) => (
              <div key={stat.label} className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                  <stat.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-lg font-semibold text-slate-900">{stat.value}</p>
                  <p className="text-[10px] text-slate-500">{stat.label}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="page-shell py-16 lg:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <Badge tone="teal">Simple by design</Badge>
          <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-[36px]">Care that feels effortless</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Three clear roles, one connected experience. Everyone sees exactly what they need — and nothing they shouldn&apos;t.
          </p>
        </div>

        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Search,
              title: "Discover trusted doctors",
              text: "Search by name, hospital, or specialization. View profiles, experience, and published articles.",
              tone: "bg-teal-50 text-teal-700",
            },
            {
              icon: HeartPulse,
              title: "Stay connected to care",
              text: "Patients follow doctors and see their latest guidance. Doctors track assigned patient care status.",
              tone: "bg-lime-50 text-lime-700",
            },
            {
              icon: ShieldCheck,
              title: "Keep everything private",
              text: "Role-based access and ownership checks are enforced by the API, not just the interface.",
              tone: "bg-sky-50 text-sky-700",
            },
          ].map((item) => (
            <div key={item.title} className="card-surface group p-6 transition hover:-translate-y-1 hover:shadow-xl hover:shadow-teal-900/5">
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${item.tone}`}>
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-5 text-base font-semibold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">{item.text}</p>
              <div className="mt-5 flex items-center gap-1 text-xs font-semibold text-teal-700 opacity-0 transition group-hover:opacity-100">
                Learn more <ArrowRight className="h-3 w-3" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Featured doctors */}
      <section className="relative overflow-hidden bg-[#f4faf8] py-16 lg:py-20">
        <div className="absolute -top-20 right-0 h-72 w-72 rounded-full bg-teal-100/50 blur-3xl" />
        <div className="page-shell relative">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <Badge tone="teal">Our specialists</Badge>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Meet doctors who listen</h2>
              <p className="mt-2 max-w-lg text-sm text-slate-500">Experienced clinicians across cardiology, pediatrics, neurology, and more.</p>
            </div>
            <Link href="/doctors" className={buttonClasses("outline", "md", "bg-white")}>
              View all doctors <ArrowUpRight />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {doctorsLoading
              ? Array.from({ length: 4 }).map((_, index) => (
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
              : doctors.map((doctor) => <DoctorCard key={doctor._id} doctor={doctor} />)}
          </div>
        </div>
      </section>

      {/* Care clarity split */}
      <section className="page-shell py-16 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative order-2 lg:order-1">
            <div className="green-gradient relative overflow-hidden rounded-[2rem] p-7 text-white shadow-2xl shadow-teal-900/20 sm:p-9">
              <div className="dot-grid absolute inset-0 opacity-10" />
              <div className="relative">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[10px] font-semibold tracking-[0.16em] text-teal-100/70 uppercase">Care snapshot</p>
                    <h3 className="mt-1 text-lg font-semibold">Good morning, Dr. Ahmed</h3>
                  </div>
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10">
                    <Stethoscope className="h-4 w-4 text-lime-300" />
                  </span>
                </div>

                <div className="mt-6 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                    <p className="text-2xl font-semibold">30</p>
                    <p className="mt-0.5 text-[10px] text-teal-50/70">Assigned patients</p>
                    <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-3/4 rounded-full bg-lime-300" />
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/10 p-4 backdrop-blur">
                    <p className="text-2xl font-semibold">6</p>
                    <p className="mt-0.5 text-[10px] text-teal-50/70">Follow-ups due</p>
                    <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
                      <div className="h-full w-1/3 rounded-full bg-amber-300" />
                    </div>
                  </div>
                </div>

                <div className="mt-3 rounded-2xl bg-white/10 p-4 backdrop-blur">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-teal-50/70">Care status distribution</span>
                    <span className="font-semibold text-lime-300">This month</span>
                  </div>
                  <div className="mt-3 flex items-end gap-1.5">
                    {[45, 62, 38, 74, 56, 82, 68, 90, 72, 86].map((height, index) => (
                      <span key={index} className="flex-1 rounded-t-sm bg-gradient-to-t from-lime-400/70 to-lime-200" style={{ height: `${height * 0.42}px` }} />
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -right-3 -bottom-4 rounded-xl border border-slate-100 bg-white p-3 shadow-xl">
              <div className="flex items-center gap-2">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-[10px] font-semibold text-slate-800">Status updated</p>
                  <p className="text-[9px] text-slate-400">Audit trail recorded</p>
                </div>
              </div>
            </div>
          </div>

          <div className="order-1 lg:order-2">
            <Badge tone="teal">Built for clarity</Badge>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900 sm:text-[36px]">
              Every role sees exactly what matters.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Administrators get platform-wide visibility. Doctors see only their assigned patients. Patients keep their
              own private records and a feed of doctors they choose to follow.
            </p>
            <div className="mt-6 space-y-3">
              {[
                "Admin dashboards with real MongoDB analytics and date filters",
                "Doctors update care status with a complete history trail",
                "Patients follow doctors without gaining access to private records",
                "Article moderation keeps published health content reviewed",
              ].map((item) => (
                <div key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <p className="text-sm text-slate-600">{item}</p>
                </div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/login" className={buttonClasses("primary", "md")}>
                Explore the demo <ArrowRight />
              </Link>
              <Link href="/register" className={buttonClasses("outline", "md")}>
                Create patient account
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Articles */}
      <section className="bg-[#f4faf8] py-16 lg:py-20">
        <div className="page-shell">
          <div className="mb-8 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <Badge tone="lime">Health library</Badge>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900">Read something useful</h2>
              <p className="mt-2 max-w-lg text-sm text-slate-500">Reviewed education from our doctors, written for real life.</p>
            </div>
            <Link href="/articles" className={buttonClasses("outline", "md", "bg-white")}>
              Browse articles <ArrowUpRight />
            </Link>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {articlesLoading
              ? Array.from({ length: 3 }).map((_, index) => (
                  <div key={index} className="card-surface overflow-hidden">
                    <Skeleton className="h-48 w-full rounded-none" />
                    <div className="space-y-2 p-4">
                      <Skeleton className="h-4 w-5/6" />
                      <Skeleton className="h-3 w-full" />
                      <Skeleton className="h-3 w-2/3" />
                    </div>
                  </div>
                ))
              : articles.map((article) => <ArticleCard key={article._id} article={article} />)}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="page-shell py-16 lg:py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 px-6 py-12 text-center shadow-2xl shadow-teal-900/20 sm:px-12 sm:py-14">
          <div className="dot-grid absolute inset-0 opacity-10" />
          <div className="absolute -top-16 -right-10 h-48 w-48 rounded-full bg-lime-300/20 blur-3xl" />
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-[10px] font-semibold tracking-[0.14em] text-teal-50 uppercase backdrop-blur">
              <Sparkles className="h-3 w-3 text-lime-300" /> Start with the demo
            </span>
            <h2 className="mt-5 text-3xl font-semibold tracking-tight text-white sm:text-[38px]">
              Care that stays connected, from first visit to follow-up.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-teal-50/80">
              Sign in with a demo account to explore the admin, doctor, and patient workspaces with real seeded data.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link href="/login" className={buttonClasses("primary", "lg", "bg-white text-teal-800 shadow-lg hover:bg-teal-50")}>
                Sign in to the demo <ArrowRight />
              </Link>
              <Link href="/doctors" className={buttonClasses("outline", "lg", "border-white/25 bg-white/5 text-white hover:bg-white/10 hover:text-white")}>
                Browse doctors
              </Link>
            </div>
            <p className="mt-4 text-[11px] text-teal-100/60">Fictional demo data only · No real patient records</p>
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
