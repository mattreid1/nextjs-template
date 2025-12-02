import { createCallerFactory, createTRPCRouter } from "@/server/api/trpc";
import { exampleRouter } from "@/server/api/routers/example";

/**
 * Root router - aggregates all sub-routers
 *
 * Add new routers here:
 *   import { newRouter } from "@/server/api/routers/new";
 *   export const appRouter = createTRPCRouter({
 *     example: exampleRouter,
 *     new: newRouter,
 *   });
 */
export const appRouter = createTRPCRouter({
  example: exampleRouter,
});

// Export type for client
export type AppRouter = typeof appRouter;

/**
 * Server-side caller factory
 *
 * Use in Server Components or API routes:
 *   const caller = createCaller(ctx);
 *   const result = await caller.example.hello({ name: "World" });
 */
export const createCaller = createCallerFactory(appRouter);
