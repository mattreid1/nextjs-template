# Project Documentation

A modern Next.js 16 template with tRPC, Better Auth, Zustand, Shadcn UI, and Neon PostgreSQL.

## AI Assistant Guidelines

**IMPORTANT**: Before completing any task and returning control to the user, you MUST run the validation script to ensure code quality:

```bash
pnpm validate
```

This script performs the following checks in order:

1. **Format** - Automatically formats all code with Prettier
2. **Type Check** - Validates TypeScript types with `tsc --noEmit`
3. **Lint** - Checks code quality and best practices with ESLint

If linting fails with fixable issues, run `pnpm lint:fix` to automatically fix them, then run `pnpm validate` again.

Only return to the user after all validation steps pass successfully. If any step fails, fix the issues before proceeding.

## Package Manager

**This project uses pnpm exclusively.** Do not use npm or yarn.

```bash
# Install dependencies
pnpm install

# Add a package
pnpm add <package>

# Add a dev dependency
pnpm add -D <package>

# Run scripts
pnpm dev
pnpm build
```

## Tech Stack

- **Framework**: Next.js 16 (App Router, React 19)
- **API**: tRPC v11 with React Query
- **Auth**: Better Auth
- **Database**: Neon PostgreSQL (serverless)
- **State**: Zustand v5
- **UI**: Shadcn (New York style), Tailwind CSS v4
- **Validation**: Zod, T3 Env

## Project Structure

```
src/
├── app/                    # Next.js App Router
│   ├── (web)/             # Public pages
│   ├── (auth)/            # Auth pages (login, signup)
│   │   ├── login/
│   │   └── signup/
│   ├── dashboard/         # Protected pages
│   │   └── _components/   # Dashboard-specific components
│   └── api/
│       ├── auth/[...all]/ # Better Auth routes
│       └── trpc/[trpc]/   # tRPC endpoint
├── server/
│   └── api/
│       ├── routers/       # tRPC routers
│       ├── root.ts        # Router aggregation
│       └── trpc.ts        # tRPC setup & middleware
├── trpc/
│   ├── react.tsx          # Client-side tRPC provider
│   ├── query-client.ts    # React Query config
│   └── server.ts          # Server-side tRPC caller
├── lib/
│   ├── store/             # Zustand stores
│   ├── auth.ts            # Better Auth server config
│   ├── auth-client.ts     # Better Auth client
│   └── utils.ts           # Utility functions
├── components/
│   └── ui/                # Shadcn components
├── hooks/                 # Custom React hooks
├── styles/
│   └── globals.css        # Tailwind styles
└── env.ts                 # Environment validation
```

## Database Conventions

All database tables and columns use **snake_case** (PostgreSQL convention):

- **Tables**: `users`, `sessions`, `accounts`, `verifications`
- **Columns**: `created_at`, `updated_at`, `user_id`, `email_verified`
- **IDs**: UUIDs for public-facing identifiers

### Better Auth Field Mappings

The auth configuration maps camelCase JavaScript fields to snake_case database columns:

```typescript
// src/lib/auth.ts
user: {
  fields: {
    emailVerified: "email_verified",  // camelCase -> snake_case
    createdAt: "created_at",
    updatedAt: "updated_at",
  },
  additionalFields: {
    firstName: {
      type: "string",
      fieldName: "first_name",  // Custom field mapping
    },
  },
}
```

### Database Schema (Auto-created by Better Auth)

```sql
-- Users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE NOT NULL,
  email_verified BOOLEAN DEFAULT FALSE,
  image TEXT,
  role VARCHAR(50) DEFAULT 'user',
  first_name VARCHAR(255),
  last_name VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Sessions table
CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token TEXT UNIQUE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## tRPC Patterns

### Router Organization

Routers are organized in `src/server/api/routers/` and aggregated in `root.ts`:

```typescript
// src/server/api/root.ts
export const appRouter = createTRPCRouter({
  example: exampleRouter,
  // Add more routers here
});
```

### Procedure Types

Three authorization levels are available:

```typescript
// Public - no auth required
export const publicProcedure = t.procedure;

// Protected - requires authenticated user
export const protectedProcedure = t.procedure.use(authMiddleware);

// Admin - requires admin role
export const adminProcedure = protectedProcedure.use(adminMiddleware);
```

### Creating a Router

**Important rules:**

- Never use `SELECT *` - always specify columns explicitly
- Never return raw database rows - map to camelCase response objects
- Always define `.output()` schema for type safety
- Database uses snake_case, API responses use camelCase

```typescript
// src/server/api/routers/items.ts
import { z } from "zod";
import { createTRPCRouter, protectedProcedure } from "@/server/api/trpc";

// Define output schema (camelCase) - separate from DB structure
const itemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable(),
  createdAt: z.date(),
});

type Item = z.infer<typeof itemSchema>;

export const itemsRouter = createTRPCRouter({
  // Query - explicit columns, map to camelCase response
  list: protectedProcedure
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

  // Mutation - validate input, return mapped response
  create: protectedProcedure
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
        VALUES (gen_random_uuid(), ${input.name}, ${input.description ?? null}, ${ctx.user.id}, NOW(), NOW())
        RETURNING id, name, description, created_at
      `;

      const row = rows[0]!;

      // Map to camelCase response (never return raw row)
      return {
        id: row.id,
        name: row.name,
        description: row.description,
        createdAt: row.created_at,
      };
    }),
});
```

### Client Usage

```typescript
// In React components (client)
import { api } from "@/trpc/react";

function MyComponent() {
  const utils = api.useUtils();

  // Query - returns typed Item[]
  const { data: items, isLoading } = api.example.listItems.useQuery();

  // Mutation with cache invalidation
  const createItem = api.example.createItem.useMutation({
    onSuccess: () => {
      utils.example.listItems.invalidate();
    },
  });

  return (
    <button onClick={() => createItem.mutate({ name: "New Item" })}>
      Create
    </button>
  );
}
```

```typescript
// In Server Components
import { api } from "@/trpc/server";

async function ServerComponent() {
  // Direct call - returns typed Item[]
  const items = await api.example.listItems();
  return <div>{items.length} items</div>;
}
```

## Zustand Store Pattern

Stores follow a specific structure with separated state and actions:

```typescript
// src/lib/store/useExampleStore.ts
import { create } from "zustand";

// 1. Define state interface (data only)
interface ExampleState {
  items: Item[];
  selectedId: string | null;
}

// 2. Define actions interface
interface ExampleActions {
  addItem: (item: Item) => void;
  selectItem: (id: string | null) => void;
  reset: () => void;
}

// 3. Combine with actions nested
interface ExampleStore extends ExampleState {
  actions: ExampleActions;
}

// 4. Define initial state
const initialState: ExampleState = {
  items: [],
  selectedId: null,
};

// 5. Create store
export const useExampleStore = create<ExampleStore>()((set) => ({
  ...initialState,
  actions: {
    addItem: (item) => set((state) => ({ items: [...state.items, item] })),
    selectItem: (id) => set({ selectedId: id }),
    reset: () => set(initialState),
  },
}));

// 6. Export action selector hook
export const useExampleActions = () =>
  useExampleStore((state) => state.actions);
```

### Usage Pattern

```typescript
// Access state (causes re-render on change)
const items = useExampleStore((state) => state.items);

// Access actions (stable reference, no re-renders)
const actions = useExampleActions();
actions.addItem({ id: "1", name: "Item" });
```

## Authentication

### Server-Side Session Check

```typescript
// In Server Components or layouts
import { headers } from "next/headers";
import { auth } from "@/lib/auth";

const session = await auth.api.getSession({
  headers: await headers(),
});

if (!session) {
  redirect("/login");
}
```

### Client-Side Auth

```typescript
import { authClient } from "@/lib/auth-client";

// Sign in
await authClient.signIn.email({ email, password });

// Sign up
await authClient.signUp.email({
  email,
  password,
  name: "John Doe",
  firstName: "John",
  lastName: "Doe",
});

// Sign out
await authClient.signOut();

// Get session (React hook)
const { data: session } = authClient.useSession();
```

## Environment Variables

**Important**: Always use `import { env } from "@/env"` instead of `process.env` directly. This ensures type safety and build-time validation.

**This project uses `.env` (not `.env.local`).**

### Required Variables

```bash
DATABASE_URL=           # Neon PostgreSQL connection string
BETTER_AUTH_SECRET=     # Auth session secret (generate with: openssl rand -base64 32)
BETTER_AUTH_URL=        # App URL (http://localhost:3000 for dev)
```

### Database Setup

After configuring your `DATABASE_URL`, run the Better Auth migration to create the authentication tables:

```bash
pnpm dlx @better-auth/cli migrate -y
```

This creates the `users`, `sessions`, `accounts`, and `verifications` tables automatically.

### Optional Variables

```bash
NEXT_PUBLIC_APP_URL=    # Override app URL for production
VERCEL_URL=             # Auto-set by Vercel
PORT=3000               # Server port (default: 3000)
```

### Adding New Environment Variables

1. Add to schema in `src/env.ts`:

```typescript
export const env = createEnv({
  server: {
    // Server-only vars (not exposed to client)
    MY_SECRET: z.string(),
  },
  client: {
    // Client vars (must be prefixed with NEXT_PUBLIC_)
    NEXT_PUBLIC_API_URL: z.string().optional(),
  },
  runtimeEnv: {
    MY_SECRET: process.env.MY_SECRET,
    NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  },
});
```

2. Use in code:

```typescript
import { env } from "@/env";

// Type-safe access
const secret = env.MY_SECRET;
const apiUrl = env.NEXT_PUBLIC_API_URL;
```

**Never use `process.env` directly** - always go through the `env` import.

## Adding Shadcn Components

```bash
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add card
pnpm dlx shadcn@latest add input
# etc.
```

Components are added to `src/components/ui/`.

## Common Commands

```bash
pnpm dev          # Start dev server with Turbopack
pnpm build        # Build for production
pnpm typecheck    # Run TypeScript checks
pnpm lint         # Run ESLint
pnpm lint:fix     # Run ESLint and auto-fix issues
pnpm format       # Format with Prettier
pnpm format:check # Check formatting without writing
pnpm validate     # Run format, typecheck, and lint (use before committing)
```

## File Naming Conventions

- **Components**: PascalCase (`Button.tsx`, `UserCard.tsx`)
- **Hooks**: camelCase with `use` prefix (`useAuth.ts`, `useStore.ts`)
- **Utilities**: camelCase (`utils.ts`, `helpers.ts`)
- **Routes**: kebab-case folders (`/api/auth/[...all]/`)
- **Database**: snake_case (`user_id`, `created_at`)

## Adding New Features

### 1. New tRPC Router

1. Create router in `src/server/api/routers/newfeature.ts`
2. Add to `src/server/api/root.ts`
3. Use via `api.newfeature.<procedure>`

### 2. New Zustand Store

1. Create store in `src/lib/store/useNewStore.ts`
2. Follow the state/actions/store pattern
3. Export action selector hook

### 3. New Protected Page

1. Create in `src/app/dashboard/newpage/page.tsx`
2. Automatically protected by dashboard layout
3. Access session via `auth.api.getSession()`

### 4. New Database Table

1. Use snake_case for table and column names
2. Include `created_at` and `updated_at` timestamps
3. Use UUIDs for public-facing IDs
4. Add foreign keys with `_id` suffix (e.g., `user_id`)
