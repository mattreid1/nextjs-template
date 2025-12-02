import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { auth } from "@/lib/auth";

/**
 * Protected dashboard layout
 *
 * Redirects to /login if user is not authenticated.
 * All child routes are protected.
 */
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Add sidebar, header, etc. here */}
      <main className="p-8">{children}</main>
    </div>
  );
}
