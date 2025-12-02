import { createAuthClient } from "better-auth/react";
import { inferAdditionalFields } from "better-auth/client/plugins";

import type { auth } from "./auth";

/**
 * Better Auth client for React components
 *
 * Usage:
 *   import { authClient } from "@/lib/auth-client";
 *
 *   // Sign in
 *   await authClient.signIn.email({ email, password });
 *
 *   // Sign up
 *   await authClient.signUp.email({ email, password, name, firstName, lastName });
 *
 *   // Sign out
 *   await authClient.signOut();
 *
 *   // Get session (React hook)
 *   const { data: session } = authClient.useSession();
 */
export const authClient = createAuthClient({
  plugins: [inferAdditionalFields<typeof auth>()],
});
