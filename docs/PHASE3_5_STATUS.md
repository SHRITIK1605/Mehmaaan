# Phases 3–5 implementation and deployment record

24 December 2026. Development branch: `feat/phase3-access-control`, based on
verified feature head `7e40acb`. Default remains `import-from-vercel`; nothing merged.

## Verified environments

- Production: rynygvjgbjmirakbbycl, Ireland; untouched by this phase.
- Staging: yodcmtplejfokvtcpcfw, Mehmaaan Staging, Free/Nano, Ireland, healthy.
  At initial browser inspection: GitHub linked, no migrations or backups.
- All eight migrations are now applied in staging, with exact source hashes verified.
  The original 61-check suite passed before and after changes; the new 27-check
  suite also passed, and fixture rollback/RLS/legacy grants were independently checked.
  See `STAGING_VERIFICATION_2026-12-24.md`. Auth/R2/Resend end-to-end tests remain pending.

## Phase 3

Implemented in source, awaiting live provider validation:

- Cookie-based server account sessions; email/password, signup verification,
  Google PKCE, password recovery/update, verified session inspection and logout.
- Background session checks preserve unsaved editors; stale workspace requests cannot
  populate another workspace after switching. Temporary provider outages do not
  manufacture a logout, and confirmed logout invalidates pending identity requests.
- Invitation links survive sign-in via an HttpOnly pending-context cookie (never
  localStorage), cleared after verified acceptance. The database still validates
  intended email, expiry, workspace and role on acceptance.
- Protected server-data workspace area; new onboarding, multi-workspace list and
  switching, role/assignment management, invitation creation/revocation/acceptance,
  ownership request/cancel/accept, account profiles from Phase 2.
- RLS for property-scoped properties/bookings/guests/events/form definitions and
  versions, transitional private documents and booking email metadata.
- Composite assignment/invitation foreign keys, hashed expiring invitation tokens,
  verified intended-email acceptance, no role escalation, revoked access and audit.
- Forward migration `20261224120000_workspace_access.sql` only. Earlier migrations
  remain byte-for-byte unchanged. No organisations table or parallel tenancy model.
- `/api/auth`, `/api/workspaces`; new membership/invitation/transfer/onboarding RPCs
  are explicitly allowlisted through the user session, never a service-role proxy.
- New AccountProvider, AccountPage, AuthCallbackPage, WorkspacesPage,
  JoinWorkspacePage, MemberEditor and property assignment controls. Existing product
  pages retain their design. Demo pages are explicitly labelled as local demos.

Partial/not implemented:

- Existing booking/form/guest pages still need complete backend-store integration.
- Automatic team invitation emails, resend operation and delivery status are pending.
- Profile editing, workspace contact details, property creation and assigned-property
  editing are connected in source. Member labels use accepted invitation emails where
  available and otherwise UUIDs. Richer property-model reconciliation remains pending.
- Workspace deletion, account deletion/anonymization and billing are not exposed.
- Live audit confirmed Email/confirmation enabled and Google disabled. Site URL is
  localhost:3000 with no allowed callbacks. Password/rate-limit settings still need
  inspection; preview URLs and OAuth/SMTP credentials still need configuration. No separate distributed IP limiter exists.
- Real provider session expiry, confirmation/recovery emails, Google OAuth, cookie
  refresh races, browser and concurrent-database security tests remain unverified.
- Existing Front desk/Viewer accounts require approved explicit property assignments
  before cutover; this intentional access change must not be silently deployed.

## Phases 4 and 5

Not started in this change because Phase 3 has unresolved provider/integration
gates. Phase 1 form features and Phase 2 immutable snapshots remain available in
source. Advanced conditional fields, lifecycle UI/templates/analytics, cross-device
live guest UI, retry-safe partial submissions/corrections/history, R2 files/cleanup,
production review, transactional event wiring and independent backups remain pending.
Do not call the presence of old prototype screens a completed implementation.

## Verification

Latest verification: **66 automated tests pass**, production/client/SSR/SEO build
passes, and `git diff --check` passes. No lint setup is present.
Run `npm test`, `npm run build`, and `git diff --check`. Tests cover the original
61-observation SQL baseline before/after migrations, Phase 1 forms, immutable
snapshots, roles/property isolation, invitation restrictions, ownership consent,
server cookie flags, Origin protection, safe RPC forwarding, OAuth destination
checks and token-free responses. SQL tests use PGlite with Auth/Storage scaffolds,
not live Supabase. A fixture's intentional rollback exception is the baseline's
normal report; a truncated report or early exception is a failure.

The Vercel dashboard browser checkpoint rejected access with “Failed to verify your
browser — Code 11” (HTTP 403). No preview environment was configured or deployment
claimed. The exact preview URL remains required for staging callback configuration.

No existing lint setup is present. Public SEO/client/SSR build is required. Browser
and live provider failures must be recorded separately from isolated test results.

## Deployment and manual configuration

1. Inspect staging public/private/auth/storage schemas, migration ledger and grants.
   Verify it has no user data. Never reset an unknown schema or overwrite a migration.
2. Apply original four migrations in timestamp order to this staging project only.
   Run unchanged `supabase/tests/db_tests.sql`; collect every T01–T61 observation
   and verify fixtures rolled back. Keep this baseline separately from new changes.
3. Apply email-outbox, form-version, auth-role and workspace-access migrations in
   timestamp order. Run the baseline again plus property/invitation/version tests.
   Prefer Supabase migration tooling. The verified SQL-editor fallback records the
   unmodified source and version atomically; never edit an applied source or overwrite
   existing history. The initial eight versions are already applied in staging.
4. Configure server-only `APP_URL`, `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` for
   local/preview/production separately. Never use the production project for preview
   tests. APP_URL is exact origin plus optional `/mehmaaan` base path, no query/hash.
   Vite dev middleware serves these APIs locally; Vercel serves the serverless APIs.
5. Enable email verification and appropriate password/rate limits in Supabase. Add
   exact APP_URL + `/auth/callback` to allowed redirects, including `?flow=verify`
   and `?flow=recovery` flows where required by redirect matching. Configure Google
   provider credentials server-side and the project's Supabase OAuth callback in
   Google. Do not enter credentials in source, VITE variables or chat logs.
6. Deploy this development branch to an isolated Vercel preview after verification.
   Confirm root and `/mehmaaan` callback routing, CSRF origins, HttpOnly/Secure
   cookies, no session caching, two independent business accounts and multiple
   workspaces, invite abuse cases, access revocation and real recovery.
7. Configure R2/Resend/scheduler/independent encrypted backups and complete Phase 2
   persistence gaps. Reconcile existing members and historical data before any
   production migration. Obtain approval for production cutover; never auto-merge.

After the Phase 3 critical gates pass, proceed in the attachment's order: form
fields and safe conditional validation, sections/templates/lifecycle/analytics,
then guest invitation/upload/review/correction/email infrastructure.
