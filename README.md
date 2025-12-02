# Next.js Template

A modern Next.js 16 template with tRPC, Better Auth, Zustand, Shadcn UI, and Neon PostgreSQL.

## Features

- **Next.js 16** - App Router with React 19
- **tRPC** - End-to-end typesafe APIs with React Query
- **Better Auth** - Flexible authentication with snake_case database schema
- **Zustand** - Lightweight state management
- **Shadcn UI** - Beautiful UI components (New York style)
- **Tailwind CSS v4** - Utility-first styling
- **Neon PostgreSQL** - Serverless Postgres database
- **TypeScript** - Full type safety

## Getting Started

### 1. Install Dependencies

```bash
pnpm install
```

### 2. Set Up Environment Variables

Copy `.env.example` to `.env` and fill in the values:

```bash
cp .env.example .env
```

Required variables:

- `DATABASE_URL` - Neon PostgreSQL connection string
- `BETTER_AUTH_SECRET` - Generate with: `openssl rand -base64 32`
- `BETTER_AUTH_URL` - Your app URL (http://localhost:3000 for dev)

### 3. Set Up Database Tables

After configuring your `DATABASE_URL`, run the Better Auth migration to create the authentication tables:

```bash
pnpm dlx @better-auth/cli migrate -y
```

### 4. Run Development Server

```bash
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Project Structure

See [CLAUDE.md](./CLAUDE.md) for detailed documentation on:

- Database conventions (snake_case, UUIDs, timestamps)
- tRPC patterns (routers, procedures, client/server usage)
- Zustand store pattern
- Authentication flows
- Adding new features

## Scripts

| Command              | Description                             |
| -------------------- | --------------------------------------- |
| `pnpm run dev`       | Start development server with Turbopack |
| `pnpm run build`     | Build for production                    |
| `pnpm run start`     | Start production server                 |
| `pnpm run typecheck` | Run TypeScript type checking            |
| `pnpm run lint`      | Run ESLint                              |
| `pnpm run format`    | Format code with Prettier               |

## Adding Components

```bash
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add card
# etc.
```
