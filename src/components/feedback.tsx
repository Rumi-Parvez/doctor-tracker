"use client";

import type { ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button, Skeleton } from "@/components/ui-kit";
import { errorMessage } from "@/lib/api";

export function QueryState({
  isLoading,
  error,
  onRetry,
  children,
  skeleton,
}: {
  isLoading: boolean;
  error?: unknown;
  onRetry?: () => void;
  children: ReactNode;
  skeleton?: ReactNode;
}) {
  if (isLoading) {
    return (
      <>
        {skeleton || (
          <div className="space-y-3">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        )}
      </>
    );
  }
  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-100 bg-red-50/50 px-6 py-10 text-center">
        <AlertCircle className="h-6 w-6 text-red-500" />
        <p className="mt-2 text-sm font-semibold text-slate-900">Could not load data</p>
        <p className="mt-1 max-w-md text-xs text-slate-500">{errorMessage(error)}</p>
        {onRetry ? (
          <Button variant="outline" size="sm" className="mt-4" onClick={onRetry}>
            <RefreshCw /> Try again
          </Button>
        ) : null}
      </div>
    );
  }
  return <>{children}</>;
}

export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <p className="mt-1 text-xs font-medium text-red-600">{message}</p>;
}
