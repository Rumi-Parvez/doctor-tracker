"use client";

import { useState, type ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { AuthProvider } from "@/components/auth-provider";
import { AiChatWidget } from "@/components/ai-chat-widget";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        {children}
        <AiChatWidget />
        <Toaster position="top-right" richColors closeButton toastOptions={{ style: { borderRadius: "14px" } }} />
      </AuthProvider>
    </QueryClientProvider>
  );
}
