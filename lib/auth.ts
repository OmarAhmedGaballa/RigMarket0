import { betterAuth } from 'better-auth'
import { pool } from '@/lib/db'

export const auth = betterAuth({
  database: pool,
  baseURL:
    process.env.BETTER_AUTH_URL ??
    (process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : process.env.V0_RUNTIME_URL),
  emailAndPassword: {
    enabled: true,
    // Accounts must verify their email with the 6-digit code before they can sign in (see lib/verification.ts).
    requireEmailVerification: true,
    autoSignIn: false,
  },
  // Verification emails are sent by our own code flow (6-digit code), not by better-auth's link emails.
  emailVerification: {
    sendOnSignUp: false,
    sendOnSignIn: false,
    sendVerificationEmail: async () => {},
  },
  // Google / Facebook sign-in. A button only appears when its keys are set in the environment.
  socialProviders: {
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID, clientSecret: process.env.GOOGLE_CLIENT_SECRET } }
      : {}),
    ...(process.env.FACEBOOK_APP_ID && process.env.FACEBOOK_APP_SECRET
      ? {
          facebook: {
            clientId: process.env.FACEBOOK_APP_ID,
            clientSecret: process.env.FACEBOOK_APP_SECRET,
            // Facebook already verified the identity, so no email code is needed.
            mapProfileToUser: () => ({ emailVerified: true }),
          },
        }
      : {}),
  },
  // Same email on password + Google/Facebook = one account instead of a duplicate.
  account: {
    accountLinking: { enabled: true, trustedProviders: ['google', 'facebook'] },
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        defaultValue: 'user',
        input: false,
      },
      // The primary admin: the only admin who can promote other accounts to admin.
      isOwner: {
        type: 'boolean',
        defaultValue: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        // The very first account becomes the store admin so the marketplace
        // can be bootstrapped without manual database edits.
        before: async (newUser) => {
          const { rows } = await pool.query<{ count: string }>(
            `SELECT COUNT(*)::text AS count FROM "user" WHERE role = 'admin'`,
          )
          const role = rows[0]?.count === '0' ? 'admin' : 'user'
          return { data: { ...newUser, role } }
        },
        // The very first admin of a brand-new site is also the primary admin (existing sites get it from the migration).
        after: async (created) => {
          await pool.query(
            `UPDATE "user" SET "isOwner" = true WHERE "id" = $1 AND "role" = 'admin' AND NOT EXISTS (SELECT 1 FROM "user" WHERE "isOwner" = true)`,
            [created.id],
          )
        },
      },
    },
  },
  trustedOrigins: [
    ...(process.env.NODE_ENV === 'development'
      ? [
          'http://localhost:3000',
          ...(process.env.V0_RUNTIME_URL ? [process.env.V0_RUNTIME_URL] : []),
          ...(process.env.V0_DEV_APP_URL ? [process.env.V0_DEV_APP_URL] : []),
          ...(process.env.V0_BUILD_URL ? [process.env.V0_BUILD_URL] : []),
          ...(process.env.V0_SANDBOX_URL ? [process.env.V0_SANDBOX_URL] : []),
        ]
      : []),
    ...(process.env.NODE_ENV === 'production'
      ? [
          ...(process.env.VERCEL_URL
            ? [`https://${process.env.VERCEL_URL}`]
            : []),
          ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
            ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
            : []),
        ]
      : []),
  ],
  // Brute-force protection. Counters live in the database (table "rateLimit") so they work on serverless hosting too.
  // Only active in production (better-auth turns it off in development).
  rateLimit: {
    window: 60,
    max: 60,
    storage: 'database',
    customRules: {
      '/sign-in/email': { window: 300, max: 8 },
      '/sign-up/email': { window: 3600, max: 5 },
      '/request-password-reset': { window: 3600, max: 5 },
      '/forget-password': { window: 3600, max: 5 },
      '/reset-password': { window: 3600, max: 10 },
    },
  },
  session: {
    // "Remember me" keeps you signed in for 30 days; without it the session ends when the browser closes.
    expiresIn: 60 * 60 * 24 * 30,
    updateAge: 60 * 60 * 24,
  },
  ...(process.env.NODE_ENV === 'development'
    ? {
        advanced: {
          // Required by the cross-site v0 preview iframe. Without these
          // attributes, login succeeds but the next request appears signed out.
          defaultCookieAttributes: {
            sameSite: 'none' as const,
            secure: true,
          },
        },
      }
    : {}),
})
