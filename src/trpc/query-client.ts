import {
  defaultShouldDehydrateQuery,
  QueryClient,
} from "@tanstack/react-query";
import SuperJSON from "superjson";

/**
 * Create a new QueryClient instance
 *
 * Configuration:
 * - 30 second stale time for caching
 * - SuperJSON serialization for hydration
 */
export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        // Data is considered fresh for 30 seconds
        staleTime: 30 * 1000,
      },
      dehydrate: {
        serializeData: SuperJSON.serialize,
        shouldDehydrateQuery: (query) =>
          defaultShouldDehydrateQuery(query) ||
          query.state.status === "pending",
      },
      hydrate: {
        deserializeData: SuperJSON.deserialize,
      },
    },
  });

// Singleton for client-side
let clientQueryClient: QueryClient | undefined;

export const getQueryClient = () => {
  // Server: Always create new client
  if (typeof window === "undefined") {
    return createQueryClient();
  }

  // Browser: Reuse existing client
  if (!clientQueryClient) {
    clientQueryClient = createQueryClient();
  }

  return clientQueryClient;
};
