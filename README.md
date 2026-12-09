# Zest | Phase 02 — Authentication foundation

Extends Phase 01. Includes splash, registration, returning-user sign-in, OTP, OAuth integration code and protected setup/home checkpoints. **Real provider configuration and live integration tests are still required.** No AI or microphone access is implemented. The original prototype (index.html) and Figma remain unchanged.

## Run locally
1. Clone this repository and open its root in your editor.
2. Install supported Node.js LTS (minimum 20.9 for this scaffold).
3. `npm install` then `npm run dev`. Open http://localhost:3000. The UI clearly disables authentication when Supabase is not configured.
4. Follow `docs/AUTH_SETUP.md` to configure Supabase, SQL migration, email templates, SMTP and optional Google OAuth.
5. `npm run test:foundation`, `npm run test:auth`, `npm run typecheck`, `npm run build`. Commit the lockfile after dependency review.

## Preview
The reusable component preview is available at `/design-system`. The downloadable Phase 02 responsive archive also contains standalone visual previews `auth-preview.html` and `preview.html`; those optional files are not required for the deployed application. They do not perform real sign-in.

## Limitations
Npm and Figma asset download DNS were blocked in the original build environment. The exact Figma logo could not be downloaded; existing Zest artwork was extracted from the provided HTML and is reused provisionally. No font binaries are included; system fallback is used until licensed Nebulica is configured. No fake OS status bar. No verified Next production build or live email/OAuth/database tests. Authentication is implemented in code, not claimed production-secure without testing and hardening.

### Responsive update
The shared CSS adapts across portrait and landscape screens, including narrow 280px layouts. See `docs/RESPONSIVE_TESTS.json` for standalone preview test coverage. Actual iOS/Android keyboard and safe-area behavior needs device testing.

## Deployment
Import this repository into Vercel as a Next.js project, using the repository root as the project directory. Set the environment variables described in `.env.example` and `docs/AUTH_SETUP.md` for the deployment origin and Supabase project. Never commit credentials or `.env.local`. Verify a successful production build and real authentication before public launch.
