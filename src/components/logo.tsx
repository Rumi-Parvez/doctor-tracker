import Link from "next/link";
import { HeartPulse } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  compact = false,
  light = false,
  className,
}: {
  href?: string;
  compact?: boolean;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link href={href} className={cn("group inline-flex items-center gap-2.5", className)}>
      <span className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-white shadow-[0_8px_18px_-8px_rgba(15,118,110,0.8)] transition group-hover:scale-[1.03]">
        <HeartPulse className="h-[18px] w-[18px]" />
        <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-lime-400" />
      </span>
      {!compact ? (
        <span className="leading-tight">
          <span className={cn("block text-[15px] font-bold tracking-tight", light ? "text-white" : "text-slate-900")}>
            Doctor Tracker
          </span>
          <span className={cn("block text-[10px] font-medium tracking-[0.12em] uppercase", light ? "text-teal-100/80" : "text-slate-400")}>
            Care that connects
          </span>
        </span>
      ) : null}
    </Link>
  );
}
