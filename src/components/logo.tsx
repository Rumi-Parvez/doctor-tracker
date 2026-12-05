import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  light = false,
  className,
}: {
  href?: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center text-lg font-bold tracking-tight",
        light ? "text-white" : "text-slate-900",
        className
      )}
      aria-label="Doctor Tracker home"
    >
      Doctor Tracker
    </Link>
  );
}
