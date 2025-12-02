"use client";

import { useState } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { httpBatchStreamLink, loggerLink } from "@trpc/client";
import { createTRPCReact } from "@trpc/react-query";
import SuperJSON from "superjson";

import type { AppRouter } from "@/server/api/root";
import { env } from "@/env";
import { getQueryClient } from "./query-client";

/**
 * tRPC React client
 *
 * Usage in components:
 *   import { api } from "@/trpc/react";
 *
 *   // Query
 *   const { data } = api.example.hello.useQuery({ name: "World" });
 *
 *   // Mutation
 *   const mutation = api.example.createItem.useMutation();
 *   await mutation.mutateAsync({ name: "Item" });
 */
export const api = createTRPCReact<AppRouter>();

/**
 * Get base URL for API requests
 */
function getBaseUrl() {
  if (typeof window !== "undefined") return window.location.origin;
  if (env.NEXT_PUBLIC_APP_URL) return env.NEXT_PUBLIC_APP_URL;
  if (env.VERCEL_URL) return `https://${env.VERCEL_URL}`;
  return `http://localhost:${env.PORT}`;
}

/**
 * tRPC Provider component
 *
 * Wrap your app with this provider:
 *   <TRPCReactProvider>
 *     <App />
 *   </TRPCReactProvider>
 */
export function TRPCReactProvider(props: { children: React.ReactNode }) {
  const queryClient = getQueryClient();

  const [trpcClient] = useState(() =>
    api.createClient({
      links: [
        // Log errors in development
        loggerLink({
          enabled: (op) =>
            env.NODE_ENV === "development" ||
            (op.direction === "down" && op.result instanceof Error),
        }),
        // HTTP batch streaming for efficient requests
        httpBatchStreamLink({
          transformer: SuperJSON,
          url: getBaseUrl() + "/api/trpc",
          headers: () => {
            const headers = new Headers();
            headers.set("x-trpc-source", "nextjs-react");
            return headers;
          },
        }),
      ],
    })
  );

  return (
    <QueryClientProvider client={queryClient}>
      <api.Provider client={trpcClient} queryClient={queryClient}>
        {props.children}
      </api.Provider>
    </QueryClientProvider>
  );
}
