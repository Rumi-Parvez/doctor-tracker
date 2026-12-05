import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { buttonClasses } from "@/components/ui-kit";

export function CtaSection() {
  return (
    <section className="page-shell py-12 lg:py-16">
      <div className="rounded-[2rem] bg-gradient-to-br from-teal-800 via-teal-700 to-emerald-700 px-6 py-12 text-center text-white sm:px-12 sm:py-14">
        <div className="mx-auto max-w-xl">
          <h2 className="text-3xl font-semibold tracking-tight sm:text-[36px]">
            Care that stays connected, from first visit to follow-up.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-teal-50/85">
            Sign in to open your workspace or create a patient or doctor account to get started.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href="/register"
              className={buttonClasses("primary", "lg", "rounded-full bg-white px-6 text-teal-900 hover:bg-teal-50")}
            >
              Create account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/login"
              className={buttonClasses(
                "outline",
                "lg",
                "rounded-full border-white/30 bg-transparent px-6 text-white hover:bg-white/10 hover:text-white"
              )}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
