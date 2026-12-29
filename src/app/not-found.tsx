import Link from "next/link";
import { Compass } from "lucide-react";
import { buttonClasses } from "@/lib/button-classes";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#f7fbfa] px-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600 ring-1 ring-teal-100">
        <Compass className="h-6 w-6" />
      </div>
      <p className="mt-6 text-xs font-semibold tracking-[0.2em] text-teal-700 uppercase">Error 404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-900">Page not found</h1>
      <p className="mt-2 max-w-md text-sm text-slate-500">
        The page you are looking for may have moved or no longer exists. Let us guide you back to care.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link href="/" className={buttonClasses("primary", "md")}>
          Back to home
        </Link>
        <Link href="/book" className={buttonClasses("outline", "md")}>
          Book an appointment
        </Link>
      </div>
    </div>
  );
}
