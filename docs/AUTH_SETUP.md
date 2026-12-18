# Phase 02 — Configure authentication

1. Create a Supabase project at https://supabase.com/dashboard. Copy the project URL and publishable key (or legacy anon key) into `.env.local` based on `.env.example`. Never use the service-role key. For local development keep APP_URL=http://localhost:3000; in production use the exact HTTPS origin. This application uses server-side Supabase SDK calls and HttpOnly cookies, not a browser Supabase auth client.
2. In SQL Editor run `supabase/migrations/202612080001_profiles.sql` once. Confirm the profiles table has RLS and only authenticated owners can read their own row. Existing users are backfilled. Future onboarding updates need separate narrowly scoped server authorization and migration. Clients cannot update `onboarding_completed` in this phase.
3. Enable email authentication. Configure the passwordless/Magic Link template to show `{{ .Token }}` instead of a link. The app accepts six to eight digits. Set the email OTP length to eight where supported, a short expiry (e.g. 300 seconds), and a resend interval of at least 60 seconds. Provider settings enforce OTP expiry and sending limits; the UI cooldown is not a security boundary.
4. Configure custom SMTP and test delivery. Supabase's built-in email service restricts delivery and rate limits; free-tier custom template restrictions may require SMTP configuration. Use the provider's dashboard settings, and never paste SMTP credentials into GitHub. If testing without custom SMTP, use only permitted test/team addresses.
5. In Authentication > URL Configuration set Site URL and add `http://localhost:3000/auth/callback` plus the exact production callback when available. No wildcard production redirects.
6. For Google: create a Google OAuth web client, register Supabase's exact OAuth callback URL as shown in the Supabase provider dashboard (normally `https://<project-ref>.supabase.co/auth/v1/callback`). Set client ID and secret in Supabase Google provider. Enable provider and set GOOGLE_AUTH_ENABLED=true in .env.local. The application's OAuth completion endpoint is `/auth/callback`, not the Google redirect URI. The SSR SDK handles PKCE.
7. `npm install`, `npm run dev`, `npm run typecheck`, `npm run build`, `npm run test:foundation`, `npm run test:auth`. Test locally with a real allowed email and OAuth test account.

Run the remaining migrations in chronological order, including preferences and kitchens. On projects with the Vercel Supabase integration and preferences installed, `node scripts/prepare-kitchens.mjs --apply` creates the missing kitchens table in a transaction. It uses the Supabase CA and verifies the connection belongs to the selected project. It skips existing tables. No migrations or fixture accounts run automatically during builds.

To verify a configured project, `npm run test:live` uses the project’s server-only admin credentials to provision a unique temporary test user, obtain a code without sending mail, and remove that user in a finally block. The test performs setup, saves a kitchen and refreshes the session with normal user permissions. It does not exercise email delivery or Google consent.

## Before production
- Configure provider-side rate limits, CAPTCHA or an appropriate WAF/rate-limit solution for public authentication endpoints; review the server-side IP forwarding option with Supabase. UI cooldown alone does not protect against abuse.
- Verify HTTPS, trusted redirect allowlist, session refresh, logout, expiry, OAuth rejection, invalid/reused/expired codes, user isolation in RLS and direct unauthenticated requests. Add an enforced CSP suited to Next.js hydration and future voice integration, review security advisories and lock versions.
- Publish reviewed Terms and Privacy Policy. The current legal page is a development disclosure only.
- Consider MFA/passkeys for high-assurance access; email OTP and Google OAuth are not automatically phishing-resistant MFA.
- Test all provider flows with actual credentials, including rate limit and SMTP failure. The send action intentionally returns the same generic response for provider errors and successful send requests to avoid disclosing account existence. The UI says a code is sent only if eligible; check Supabase logs for delivery problems.

## References
https://supabase.com/docs/guides/auth/server-side/creating-a-client
https://supabase.com/docs/guides/auth/auth-email-passwordless
https://supabase.com/docs/guides/auth/auth-smtp
https://supabase.com/docs/guides/auth/rate-limits
