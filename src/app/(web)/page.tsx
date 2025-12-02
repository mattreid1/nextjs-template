import Link from "next/link";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Next.js Template</CardTitle>
          <CardDescription>
            A modern stack with tRPC, Better Auth, Zustand, and Shadcn
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex gap-2 justify-center">
            <Button asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/signup">Sign Up</Link>
            </Button>
          </div>
          <div className="text-center text-sm text-muted-foreground">
            <p>Features:</p>
            <ul className="mt-2 space-y-1">
              <li>Next.js 16 App Router</li>
              <li>tRPC with React Query</li>
              <li>Better Auth (snake_case DB)</li>
              <li>Zustand state management</li>
              <li>Shadcn UI components</li>
              <li>Neon PostgreSQL</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
