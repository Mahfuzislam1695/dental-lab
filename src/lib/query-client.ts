import { QueryClient } from "@tanstack/react-query";

import { isApiError } from "@/lib/api-error";

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // Data lives in the browser, so retrying cannot fix a failure.
        retry: false,
      },
      mutations: {
        retry: false,
        onError: (error) => {
          if (!isApiError(error)) console.error(error);
        },
      },
    },
  });
}
