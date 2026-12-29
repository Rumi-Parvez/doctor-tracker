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
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="CareGuid home"
    >
      
      {!compact ? (
        <span className="leading-tight">
          <span className={cn("block text-[20px] font-bold tracking-tight", light ? "text-white" : "text-slate-900")}>
            Care<span className="text-teal-600">Guid</span>
          </span>
         
        </span>
      ) : null}
    </Link>
  );
}
