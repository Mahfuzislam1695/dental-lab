"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";

import { StorageNotice } from "@/components/shared/storage-notice";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { createQueryClient } from "@/lib/query-client";

/** App-wide client providers: server-state cache, tooltips and toasts. */
export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>{children}</TooltipProvider>
      <StorageNotice />
      <Toaster position="top-center" duration={2000} visibleToasts={1} richColors />
    </QueryClientProvider>
  );
}
