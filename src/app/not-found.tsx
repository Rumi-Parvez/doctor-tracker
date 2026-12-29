import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, CalendarPlus, Home } from "lucide-react";
import notFoundImage from "@/assets/404.svg";
import { Logo } from "@/components/logo";
import { buttonClasses } from "@/lib/button-classes";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-[#f7fbfa]">
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="page-shell flex h-16 items-center justify-between">
          <Logo />
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-teal-700">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to CarePoint
          </Link>
        </div>
      </header>

      <main className="page-shell flex flex-1 flex-col items-center justify-center py-12 text-center sm:py-16">
        <div className="w-full max-w-md sm:max-w-lg">
          <Image
            src={notFoundImage}
            alt="Page not found illustration"
            priority
            className="mx-auto h-auto w-full select-none"
          />
        </div>

        <span className="mt-6 inline-flex rounded-full bg-teal-50 px-3 py-1 text-[11px] font-semibold tracking-[0.18em] text-teal-700 uppercase ring-1 ring-teal-200/70">
          Error 404
        </span>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2.5 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
          The page you&apos;re looking for may have moved, been renamed, or doesn&apos;t exist. Let CarePoint guide you back.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link href="/" className={buttonClasses("primary", "lg")}>
            <Home className="h-4 w-4" /> Back to home
          </Link>
          <Link href="/book" className={buttonClasses("outline", "lg")}>
            <CalendarPlus className="h-4 w-4" /> Book an appointment
          </Link>
        </div>
      </main>
    </div>
  );
}
