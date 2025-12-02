import { betterAuth } from "better-auth";
import { NeonDialect } from "kysely-neon";
import { neon } from "@neondatabase/serverless";

import { env } from "@/env";

/**
 * Better Auth server configuration
 *
 * Database conventions:
 * - All table/column names use snake_case (PostgreSQL convention)
 * - Timestamps: created_at, updated_at
 * - Foreign keys: user_id, account_id, etc.
 * - UUIDs for public-facing IDs
 */
export const auth = betterAuth({
  database: {
    dialect: new NeonDialect({
      neon: neon(env.DATABASE_URL),
    }),
    type: "postgres",
  },

  // User table configuration with snake_case field mappings
  user: {
    modelName: "users",
    fields: {
      // Map camelCase fields to snake_case columns
      emailVerified: "email_verified",
      createdAt: "created_at",
      updatedAt: "updated_at",
      image: "image",
      name: "name",
      email: "email",
    },
    additionalFields: {
      // Role for authorization (user, admin, etc.)
      role: {
        type: "string",
        required: false,
        defaultValue: "user",
        input: false, // Cannot be set by user during signup
      },
      // Additional user fields with snake_case mapping
      firstName: {
        type: "string",
        fieldName: "first_name",
      },
      lastName: {
        type: "string",
        fieldName: "last_name",
      },
    },
  },

  // Session table configuration
  session: {
    modelName: "sessions",
    fields: {
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
      ipAddress: "ip_address",
      userAgent: "user_agent",
      userId: "user_id",
      token: "token",
    },
  },

  // Account table (for OAuth providers)
  account: {
    modelName: "accounts",
    fields: {
      accountId: "account_id",
      providerId: "provider_id",
      userId: "user_id",
      accessToken: "access_token",
      refreshToken: "refresh_token",
      idToken: "id_token",
      accessTokenExpiresAt: "access_token_expires_at",
      refreshTokenExpiresAt: "refresh_token_expires_at",
      scope: "scope",
      password: "password",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },

  // Verification table (email verification, password reset)
  verification: {
    modelName: "verifications",
    fields: {
      identifier: "identifier",
      value: "value",
      expiresAt: "expires_at",
      createdAt: "created_at",
      updatedAt: "updated_at",
    },
  },

  // Enable email/password authentication
  emailAndPassword: {
    enabled: true,
  },
});

// Export types for use in other files
export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
