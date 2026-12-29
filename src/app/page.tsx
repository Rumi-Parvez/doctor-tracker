"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  Clock3,
  FileHeart,
  FlaskConical,
  HeartPulse,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import { PublicShell } from "@/components/public/public-shell";
import { DoctorCard } from "@/components/public/doctor-card";
import { ArticleCard } from "@/components/public/article-card";
import { buttonClasses } from "@/components/ui-kit";
import { apiFetch } from "@/lib/api";
import { formatTime } from "@/lib/utils";
import type { Article, Branch, DiagnosticCategory, Doctor, Specialization } from "@/types";

const SERVICES = [
  {
    icon: Stethoscope,
    title: "Doctor consultations",
    description: "Book in-person consultations with experienced specialists across all our branches.",
  },
  {
    icon: FlaskConical,
    title: "Diagnostics & laboratory",
    description: "From routine blood work to specialist panels, with reports reviewed before release.",
  },
  {
    icon: FileHeart,
    title: "Connected health records",
    description: "Appointments, lab reports and invoices stay together in your patient portal.",
  },
  {
    icon: CalendarCheck2,
    title: "Smart queue & reminders",
    description: "Check in at reception, track your queue position and receive timely notifications.",
  },
];

const STEPS = [
  { title: "Choose a doctor & branch", text: "Search by specialization, compare experience, fees and branch locations." },
  { title: "Pick a real-time slot", text: "Only unbooked slots are shown. Your reserved slot is held while you confirm." },
  { title: "Visit & consult", text: "Check in at reception, get a queue token, and meet your doctor." },
  { title: "Reports & payments online", text: "Access reviewed lab reports, invoices and payment history anytime." },
];

export default function HomePage() {
  const doctorsQuery = useQuery({
    queryKey: ["public", "doctors", "featured"],
    queryFn: () => apiFetch<Doctor[]>("/doctors", { query: { limit: 4 } }),
  });
  const articlesQuery = useQuery({
    queryKey: ["public", "articles", "featured"],
    queryFn: () => apiFetch<Article[]>("/articles", { query: { limit: 3 } }),
  });
  const branchesQuery = useQuery({
    queryKey: ["public", "branches"],
    queryFn: () => apiFetch<Branch[]>("/branches"),
    staleTime: 5 * 60_000,
  });
  const specializationsQuery = useQuery({
    queryKey: ["public", "specializations"],
    queryFn: () => apiFetch<Specialization[]>("/public/specializations"),
    staleTime: 5 * 60_000,
  });
  const catalogQuery = useQuery({
    queryKey: ["public", "catalog"],
    queryFn: () => apiFetch<DiagnosticCategory[]>("/diagnostics/catalog"),
    staleTime: 5 * 60_000,
  });

  const doctors = doctorsQuery.data?.data || [];
  const doctorCount = doctorsQuery.data?.meta?.total ?? doctors.length;
  const articles = articlesQuery.data?.data || [];
  const branches = branchesQuery.data?.data || [];
  const specializations = specializationsQuery.data?.data || [];
  const catalog = catalogQuery.data?.data || [];
  const testCount = catalog.reduce((sum, c) => sum + (c.tests?.length || 0), 0);

  return (
    <PublicShell>
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 soft-mint" />
        <div className="dot-grid pointer-events-none absolute inset-y-0 right-0 hidden w-1/2 opacity-60 [mask-image:linear-gradient(to_left,black,transparent)] lg:block" />
        <div className="page-shell relative grid items-center gap-10 py-10 sm:py-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12 lg:py-20">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200/70 bg-white/80 px-3 py-1 text-[11px] font-semibold tracking-wide text-teal-800 shadow-sm backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> One connected healthcare network
            </span>
            <h1 className="mt-5 text-4xl leading-[1.08] font-semibold tracking-tight text-slate-900 sm:text-5xl xl:text-[56px]">
              Care that stays <span className="text-gradient">connected</span> at every step.
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600">
              Book doctor consultations, complete diagnostic tests, follow reviewed lab reports and manage payments across
              all CarePoint branches — from one calm, secure platform.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/book" className={buttonClasses("primary", "lg")}>
                <CalendarCheck2 className="h-4 w-4" /> Book an appointment
              </Link>
              <Link href="/doctors" className={buttonClasses("outline", "lg")}>
                <Stethoscope className="h-4 w-4" /> Find a doctor
              </Link>
            </div>
            <div className="mt-8 grid max-w-lg grid-cols-1 gap-3 min-[400px]:grid-cols-3">
              <Stat value={`${doctorCount}+`} label="Specialist doctors" />
              <Stat value={`${testCount || 20}+`} label="Diagnostic tests" />
              <Stat value={`${branches.length || 3}`} label="Care branches" />
            </div>
            <p className="mt-4 flex items-center gap-1.5 text-[11px] text-slate-400">
              <ShieldCheck className="h-3.5 w-3.5 text-teal-600" /> Role-based access keeps every record private to your care team.
            </p>
          </div>

          <div className="relative">
            <div className="card-surface relative overflow-hidden p-5">
              <div className="green-gradient rounded-2xl p-5 text-white">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/15">
                      <HeartPulse className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold">Your care journey</p>
                      <p className="text-[11px] text-teal-50/80">Live from booking to report</p>
                    </div>
                  </div>
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-semibold tracking-wide uppercase">Today</span>
                </div>
                <div className="mt-5 space-y-3">
                  {[
                    { icon: CalendarCheck2, label: "Appointment booked", note: "Slot confirmed & held securely" },
                    { icon: Users, label: "Reception check-in", note: "Queue token assigned at branch" },
                    { icon: Stethoscope, label: "Doctor consultation", note: "Diagnosis & tests recorded" },
                    { icon: FlaskConical, label: "Lab report published", note: "Reviewed by lab specialist" },
                  ].map((item, i) => (
                    <div key={item.label} className="flex items-center gap-3 rounded-xl bg-white/10 p-3 backdrop-blur-sm">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                        <item.icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-semibold">{item.label}</p>
                        <p className="truncate text-[11px] text-teal-50/75">{item.note}</p>
                      </div>
                      <span className="text-[10px] font-semibold text-teal-100/80">0{i + 1}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <Clock3 className="h-4 w-4 text-teal-600" />
                  <p className="mt-2 text-xs font-semibold text-slate-800">Real-time availability</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Booked, held and past slots are always disabled live.</p>
                </div>
                <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                  <BookOpen className="h-4 w-4 text-teal-600" />
                  <p className="mt-2 text-xs font-semibold text-slate-800">Doctor-reviewed articles</p>
                  <p className="mt-1 text-[11px] leading-relaxed text-slate-500">Practical health reading moderated before publishing.</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services */}
      <section className="page-shell py-12 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">What we offer</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Complete care under one roof</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-500">
            Clinical consultations, diagnostics, billing and follow-up organized around you.
          </p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((service) => (
            <div key={service.title} className="card-surface p-5">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                <service.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">{service.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{service.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Specializations */}
      {specializations.length ? (
        <section className="border-y border-slate-200/70 bg-white py-16">
          <div className="page-shell">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">Specialties</p>
                <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Find the right specialist</h2>
              </div>
              <Link href="/doctors" className={buttonClasses("outline", "md")}>
                Browse all doctors <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {specializations.slice(0, 8).map((spec) => (
                <Link
                  key={spec.id}
                  href={`/doctors?specializationId=${spec.id}`}
                  className="group rounded-2xl border border-slate-200/80 bg-white p-4 transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md hover:shadow-teal-900/5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
                      <Stethoscope className="h-4 w-4" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-teal-600" />
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-900">{spec.name}</p>
                  <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{spec.description}</p>
                  {typeof spec.doctorCount === "number" ? (
                    <p className="mt-2 text-[10px] font-semibold tracking-wide text-teal-700 uppercase">
                      {spec.doctorCount} doctor{spec.doctorCount === 1 ? "" : "s"}
                    </p>
                  ) : null}
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Featured doctors */}
      <section className="page-shell py-12 sm:py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">Our specialists</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Meet the doctors</h2>
            <p className="mt-2 max-w-xl text-sm text-slate-500">Experienced clinicians across our branches, ready to see you.</p>
          </div>
          <Link href="/doctors" className={buttonClasses("outline", "md")}>
            View all doctors <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {doctorsQuery.isLoading
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-2xl bg-white" />)
            : doctors.map((doctor) => <DoctorCard key={doctor.id} doctor={doctor} />)}
        </div>
      </section>

      {/* Diagnostics */}
      <section className="border-y border-slate-200/70 bg-white py-16">
        <div className="page-shell grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">Diagnostics</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Accurate tests, reviewed reports</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Our laboratory covers routine and specialized testing. Every result is entered by a lab technologist and
              reviewed before your report is published to your portal.
            </p>
            <ul className="mt-6 space-y-2.5">
              {[
                "Sample collection at your consultation branch",
                "Results entered by trained lab technologists",
                "Independent review before reports are released",
                "Published reports accessible anytime in your portal",
              ].map((point) => (
                <li key={point} className="flex items-start gap-2 text-sm text-slate-600">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" /> {point}
                </li>
              ))}
            </ul>
            <Link href="/diagnostics" className={buttonClasses("primary", "md", "mt-7")}>
              See tests &amp; prices <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {catalog.slice(0, 4).map((category) => (
              <div key={category.id} className="rounded-2xl border border-slate-200/80 bg-[#f7fbfa] p-4">
                <div className="flex items-center justify-between">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-teal-700 ring-1 ring-teal-100">
                    <FlaskConical className="h-4 w-4" />
                  </span>
                  <span className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                    {category.tests?.length || 0} tests
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-slate-900">{category.name}</p>
                <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-slate-500">{category.description}</p>
              </div>
            ))}
            {!catalog.length && !catalogQuery.isLoading
              ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-2xl bg-slate-50" />)
              : null}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="page-shell py-12 sm:py-16">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">How it works</p>
          <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">From booking to report in four steps</h2>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <div key={step.title} className="card-surface p-5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-600 text-xs font-bold text-white">0{i + 1}</span>
              <h3 className="mt-4 text-sm font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{step.text}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Articles */}
      <section className="border-y border-slate-200/70 bg-white py-16">
        <div className="page-shell">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">Health library</p>
              <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Practical reading, reviewed by doctors</h2>
            </div>
            <Link href="/articles" className={buttonClasses("outline", "md")}>
              All articles <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {articlesQuery.isLoading
              ? Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-80 animate-pulse rounded-2xl bg-slate-50" />)
              : articles.map((article) => <ArticleCard key={article.id} article={article} />)}
          </div>
        </div>
      </section>

      {/* Branches */}
      <section className="page-shell py-12 sm:py-16">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-700 uppercase">Our branches</p>
            <h2 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Care close to home</h2>
          </div>
          <Link href="/branches" className={buttonClasses("outline", "md")}>
            Branch details <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {branches.map((branch) => (
            <div key={branch.id} className="card-surface flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-50 text-teal-700 ring-1 ring-teal-100">
                  <Building2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-slate-50 px-2.5 py-1 font-mono text-[10px] font-semibold text-slate-500 ring-1 ring-slate-200/70">
                  {branch.code}
                </span>
              </div>
              <h3 className="mt-4 text-base font-semibold text-slate-900">{branch.name}</h3>
              <p className="mt-1 flex items-start gap-1.5 text-xs text-slate-500">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" /> {branch.address}, {branch.city}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-slate-100 pt-3.5 text-[11px] text-slate-500">
                <span className="inline-flex items-center gap-1">
                  <Clock3 className="h-3.5 w-3.5 text-teal-600" /> {formatTime(branch.openTime)} – {formatTime(branch.closeTime)}
                </span>
                {branch.phone ? (
                  <span className="inline-flex items-center gap-1">
                    <Phone className="h-3.5 w-3.5 text-teal-600" /> {branch.phone}
                  </span>
                ) : null}
              </div>
              <div className="mt-4 flex-1" />
              <Link href={`/book?branchId=${branch.id}`} className={buttonClasses("soft", "md", "mt-2 w-full")}>
                <CalendarCheck2 className="h-4 w-4" /> Book at {branch.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CarePoint AI Support Section */}
      <section className="border-t border-slate-200/70 bg-white py-12 sm:py-16">
        <div className="page-shell grid items-center gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold tracking-[0.14em] text-teal-800 uppercase ring-1 ring-teal-200/70">
              <Sparkles className="h-3.5 w-3.5" /> 24/7 AI Digital Help Desk
            </span>
            <h2 className="mt-4 text-3xl font-semibold tracking-tight text-slate-900">
              Meet <span className="text-gradient">CarePoint AI</span> Support
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-600">
              Get instant, formatted guidance tailored to your role — from booking appointments and understanding lab report
              pipelines to printing verified invoices and managing branch operations.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link href="/assistant" className={buttonClasses("primary", "lg")}>
                <Bot className="h-4 w-4" /> Open AI Support Chat
              </Link>
              <Link href="/care-guide" className={buttonClasses("outline", "lg")}>
                Patient care guide
              </Link>
            </div>
          </div>

          <div className="card-surface p-5 sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div className="flex items-center gap-2.5">
                <span className="green-gradient flex h-9 w-9 items-center justify-center rounded-xl text-white">
                  <Bot className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold text-slate-900">Ask anything about CarePoint</p>
                  <p className="text-[11px] text-slate-400">Powered by Google GenAI · Role-aware answers</p>
                </div>
              </div>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                Online
              </span>
            </div>
            <div className="mt-4 space-y-2.5">
              {[
                "How do I book a doctor appointment?",
                "Where are CarePoint branches located and what are the opening hours?",
                "How do diagnostic tests and lab reports work?",
                "What payment methods and refund policies are supported?",
              ].map((question) => (
                <Link
                  key={question}
                  href={`/assistant?q=${encodeURIComponent(question)}`}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-3.5 py-2.5 text-xs font-medium text-slate-700 transition hover:border-teal-300 hover:bg-teal-50/60 hover:text-teal-900"
                >
                  <span>{question}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="page-shell pb-16">
        <div className="green-gradient relative overflow-hidden rounded-3xl px-6 py-10 sm:px-10 sm:py-12">
          <div className="dot-grid pointer-events-none absolute inset-0 opacity-20" />
          <div className="relative flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-2xl">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-teal-100/80 uppercase">Get started</p>
              <h2 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Your next appointment is a few clicks away.
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-teal-50/85">
                Create a patient account to book, reschedule and keep every report and invoice in one place. Clinic staff
                accounts are provisioned by your branch administrator.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className={buttonClasses("primary", "lg", "bg-white !text-teal-800 hover:bg-teal-50")}>
                Create patient account
              </Link>
              <Link
                href="/book"
                className={buttonClasses("outline", "lg", "border-white/30 bg-white/10 !text-white hover:bg-white/20 hover:!text-white")}
              >
                Book appointment
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/80 px-3.5 py-3 shadow-sm backdrop-blur">
      <p className="text-2xl font-semibold tracking-tight text-slate-900">{value}</p>
      <p className="mt-0.5 text-[11px] text-slate-500">{label}</p>
    </div>
  );
}
