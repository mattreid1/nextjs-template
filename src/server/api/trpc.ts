import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import { neon } from "@neondatabase/serverless";

import { auth } from "@/lib/auth";
import { env } from "@/env";

/**
 * tRPC Context
 *
 * Contains:
 * - db: Neon PostgreSQL client for direct queries
 * - session: Current user session (null if unauthenticated)
 * - headers: Request headers
 */
export const createTRPCContext = async (opts: { headers: Headers }) => {
  const db = neon(env.DATABASE_URL);
  const session = await auth.api.getSession({
    headers: opts.headers,
  });

  return {
    headers: opts.headers,
    db,
    session,
  };
};

/**
 * tRPC initialization with SuperJSON transformer
 *
 * SuperJSON handles serialization of:
 * - Dates
 * - BigInts
 * - Maps/Sets
 * - undefined values
 */
const t = initTRPC
  .context<Awaited<ReturnType<typeof createTRPCContext>>>()
  .create({
    transformer: superjson,
    errorFormatter({ shape, error }) {
      return {
        ...shape,
        data: {
          ...shape.data,
          // Include Zod validation errors in response
          zodError:
            error.cause instanceof ZodError ? error.cause.flatten() : null,
        },
      };
    },
  });

// Router and middleware exports
export const createTRPCRouter = t.router;
export const createCallerFactory = t.createCallerFactory;

/**
 * Timing middleware - logs procedure execution time
 */
const timingMiddleware = t.middleware(async ({ next, path }) => {
  const start = Date.now();

  const result = await next();

  const duration = Date.now() - start;
  console.log(`[tRPC] ${path} took ${duration}ms`);

  return result;
});

/**
 * Public procedure - no authentication required
 *
 * Use for:
 * - Public data fetching
 * - Health checks
 * - Unauthenticated actions
 */
export const publicProcedure = t.procedure.use(timingMiddleware);

/**
 * Protected procedure - requires authenticated user
 *
 * Use for:
 * - User-specific data
 * - Actions requiring authentication
 *
 * Context includes:
 * - ctx.user: Authenticated user object
 * - ctx.session: Full session data
 */
export const protectedProcedure = t.procedure
  .use(timingMiddleware)
  .use(async ({ ctx, next }) => {
    if (!ctx.session?.session || !ctx.session?.user) {
      throw new TRPCError({ code: "UNAUTHORIZED" });
    }

    return next({
      ctx: {
        ...ctx,
        session: ctx.session,
        user: ctx.session.user,
      },
    });
  });

/**
 * Admin procedure - requires admin role
 *
 * Use for:
 * - Admin-only operations
 * - System management
 * - User management
 */
export const adminProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (!ctx.session?.user?.role || ctx.session.user.role !== "admin") {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  return next({ ctx });
});
