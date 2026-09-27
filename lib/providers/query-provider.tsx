"use client";

import { QueryCache, QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactNode, useState } from "react";
import toast from "react-hot-toast";

import { ApiError } from "../api/client";

const FORBIDDEN_TOAST_ID = "admin-forbidden";

function isForbidden(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 403 || error.code === "FORBIDDEN");
}

export function QueryProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        // A read the admin isn't allowed to make should say so, not render an
        // empty list. Mutations toast their own errors, so only queries here.
        // The fixed toast id collapses a burst of 403s into a single toast.
        queryCache: new QueryCache({
          onError: (error) => {
            if (isForbidden(error)) {
              toast.error("You don't have permission to do that", {
                id: FORBIDDEN_TOAST_ID,
              });
            }
          },
        }),
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            refetchOnWindowFocus: false,
            retry: (failureCount, error) => {
              if (error instanceof ApiError) {
                if (error.status === 401 || error.status === 403) return false;
                if (error.status >= 400 && error.status < 500) return false;
              }
              return failureCount < 1;
            },
          },
          mutations: {
            retry: false,
          },
        },
      }),
  );

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
