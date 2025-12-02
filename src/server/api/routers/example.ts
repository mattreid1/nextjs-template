import { z } from "zod";

import {
  createTRPCRouter,
  publicProcedure,
  protectedProcedure,
  adminProcedure,
} from "@/server/api/trpc";

/**
 * Output schemas - define what the API returns (camelCase)
 *
 * These are separate from database types and hide internal structure.
 */
const itemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  createdAt: z.date(),
});

type Item = z.infer<typeof itemSchema>;

/**
 * Example router demonstrating tRPC patterns
 *
 * Access via: api.example.<procedure>
 */
export const exampleRouter = createTRPCRouter({
  /**
   * Public procedure - accessible without authentication
   *
   * Example: Health check, public data
   */
  hello: publicProcedure
    .input(z.object({ name: z.string().optional() }))
    .output(z.object({ greeting: z.string() }))
    .query(({ input }) => {
      return {
        greeting: `Hello, ${input.name ?? "world"}!`,
      };
    }),

  /**
   * Protected query - list items for current user
   *
   * Best practices demonstrated:
   * - Explicit column selection (never SELECT *)
   * - Map snake_case DB columns to camelCase response
   * - Define explicit output schema
   * - Return constructed objects, not raw DB rows
   */
  listItems: protectedProcedure
    .output(z.array(itemSchema))
    .query(async ({ ctx }) => {
      // Select only needed columns (never SELECT *)
      const rows = await ctx.db`
        SELECT id, name, description, created_at
        FROM items
        WHERE user_id = ${ctx.user.id}
        ORDER BY created_at DESC
      `;

      // Map snake_case DB columns to camelCase response
      return rows.map(
        (row): Item => ({
          id: row.id,
          name: row.name,
          description: row.description,
          createdAt: row.created_at,
        })
      );
    }),

  /**
   * Protected query - get single item by ID
   *
   * Demonstrates:
   * - Input validation with UUID
   * - Ownership check (user can only access their items)
   * - Nullable output for not found
   */
  getItem: protectedProcedure
    .input(z.object({ id: z.string().uuid() }))
    .output(itemSchema.nullable())
    .query(async ({ ctx, input }) => {
      const rows = await ctx.db`
        SELECT id, name, description, created_at
        FROM items
        WHERE id = ${input.id} AND user_id = ${ctx.user.id}
        LIMIT 1
      `;

      const row = rows[0];
      if (!row) return null;

      // Map to response shape
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: row.created_at,
      };
    }),

  /**
   * Protected mutation - create item
   *
   * Demonstrates:
   * - Input validation with Zod
   * - Output type definition
   * - Return mapped response, not raw insert result
   */
  createItem: protectedProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100),
        description: z.string().max(500).optional(),
      })
    )
    .output(itemSchema)
    .mutation(async ({ ctx, input }) => {
      const rows = await ctx.db`
        INSERT INTO items (id, name, description, user_id, created_at, updated_at)
        VALUES (
          gen_random_uuid(),
          ${input.name},
          ${input.description ?? null},
          ${ctx.user.id},
          NOW(),
          NOW()
        )
        RETURNING id, name, description, created_at
      `;

      const row = rows[0]!;

      // Map to response shape (camelCase)
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: row.created_at,
      };
    }),

  /**
   * Protected mutation - update item
   *
   * Demonstrates ownership check before update
   */
  updateItem: protectedProcedure
    .input(
      z.object({
        id: z.string().uuid(),
        name: z.string().min(1).max(100).optional(),
        description: z.string().max(500).nullable().optional(),
      })
    )
    .output(itemSchema)
    .mutation(async ({ ctx, input }) => {
      const rows = await ctx.db`
        UPDATE items
        SET
          name = COALESCE(${input.name ?? null}, name),
          description = COALESCE(${input.description}, description),
          updated_at = NOW()
        WHERE id = ${input.id} AND user_id = ${ctx.user.id}
        RETURNING id, name, description, created_at
      `;

      const row = rows[0];
      if (!row) {
        throw new Error("Item not found");
      }

      return {
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: row.created_at,
      };
    }),

  /**
   * Admin procedure - requires admin role
   *
   * Only accessible to users with role === "admin"
   */
  getAdminStats: adminProcedure
    .output(
      z.object({
        adminEmail: z.string(),
        stats: z.object({
          totalUsers: z.number(),
          activeToday: z.number(),
        }),
      })
    )
    .query(async ({ ctx }) => {
      // Example: Aggregate queries for admin dashboard
      // const [{ count }] = await ctx.db`SELECT COUNT(*)::int as count FROM users`;

      return {
        adminEmail: ctx.user.email,
        stats: {
          totalUsers: 0,
          activeToday: 0,
        },
      };
    }),
});
