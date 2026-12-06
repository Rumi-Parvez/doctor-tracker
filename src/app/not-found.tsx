import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Home, Stethoscope } from "lucide-react";

import NotFountPage from "../assets/404.svg";

export const metadata: Metadata = {
  title: "404 — Page Not Found | Doctor Tracker",
  description:
    "The page you're looking for could not be found. Return to Doctor Tracker.",
};

export default function NotFound() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-16">
      <div className="mx-auto w-full max-w-3xl text-center">
        <Image
          src={NotFountPage}
          alt="404 Page Not Found"
          className="mx-auto mb-8 w-48 sm:w-56"
          priority
        />

        <div className="mx-auto max-w-xl">
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-4xl">
            Oops! This page is{" "}
            <span className="text-primary">missing.</span>
          </h1>

          <p className="mx-auto mt-5 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
            {`It looks like the page you are trying to reach doesn't exist,
            has been moved, or the link might be incorrect.
            Don't worry, let's get you back on the right track.`}
          </p>
        </div>

        <div className="mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3.5 text-sm font-semibold text-primary-foreground transition-colors hover:opacity-90 sm:w-auto"
          >
            <Home size={17} />
            Back to Homepage
            <ArrowRight size={16} />
          </Link>

          <Link
            href="/doctors"
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-card px-6 py-3.5 text-sm font-semibold text-foreground transition-colors hover:border-primary/40 hover:bg-primary/5 sm:w-auto"
          >
            <Stethoscope size={17} />
            Explore Doctors
          </Link>
        </div>
      </div>
    </main>
  );
}
