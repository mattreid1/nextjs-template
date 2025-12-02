import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { createCaller } from "@/server/api/root";
import { createTRPCContext } from "@/server/api/trpc";

/**
 * Server-side tRPC caller
 *
 * Use in Server Components:
 *   import { api } from "@/trpc/server";
 *
 *   export default async function Page() {
 *     const result = await api.example.hello({ name: "World" });
 *     return <div>{result.greeting}</div>;
 *   }
 *
 * Note: This is cached per request using React's cache()
 */
const createContext = cache(async () => {
  const heads = new Headers(await headers());
  heads.set("x-trpc-source", "rsc");

  return createTRPCContext({
    headers: heads,
  });
});

export const api = createCaller(createContext);
