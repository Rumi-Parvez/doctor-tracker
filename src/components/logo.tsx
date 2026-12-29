import Link from "next/link";
import { HeartPulse } from "lucide-react";

import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  light = false,
  compact = false,
  className,
}: {
  href?: string;
  light?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href='/'
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="CarePoint home"
    >
     
      {!compact ? (
        <span className="leading-tight">
          <span className={cn("block text-[19px] font-bold tracking-tight", light ? "text-white" : "text-slate-900")}>
            Care<span className={light ? "text-teal-200" : "text-teal-600"}>Point</span>
          </span>
        </span>
      ) : null}
    </Link>
  );
}
