> Deployment update, 24 Dec 2026: Ireland staging yodcmtplejfokvtcpcfw now has
> all eight reviewed migrations. Live baseline: 61/61 before and after. New live
> security suite: 27/27. No retained fixtures; RLS/legacy grants/hashes verified.
> Production remains untouched. See STAGING_VERIFICATION_2026-12-24.md and
> PHASE3_5_STATUS.md; older “no live SQL applied” entries below are historical.

# Phase 2 implementation status — 24 December 2026

This remains a partial implementation, NOT production readiness or a deployment.
Latest source changes are on feat/phase2-backend-foundation. The live Ireland
project rynygvjgbjmirakbbycl is connected to GitHub but still has no public tables
or recorded migrations as observed in its dashboard. Automatic production
deployment is off. No live SQL was applied during this work.

## Completed in source and isolated tests today

- Selectively reconciled Phase 1 forms/types/store/builder/guest/review code and
  its 15 tests into the main-based backend branch, preserving marketing, dashboard,
  CRM and Studio files. Added an SSR-safe initialization guard.
- Added forward migration 20261224100000_form_versions.sql: workspace default,
  dynamic all-properties marker and existing properties.form_id assignment, no
  junction/organisations duplication; atomic conflict checks, optimistic draft
  revisions, same-workspace foreign keys and immutable published configurations.
- Added form_save, form_publish (retry-safe for unchanged configuration),
  form_set_default and guarded form_delete. Published forms are retained rather
  than destructively deleting historical definitions.
- Adapted all four public check-in RPCs through guarded wrappers; their legacy
  implementations are no longer directly executable by guests. Published versions
  and effective rules are pinned on first check-in read and copied into submissions.
  Edits, publication and reassignment cannot rewrite a pinned submission.
- Added explicit token revocation and expiry, including existing upload-open checks;
  invalid/expired/revoked tokens fail closed. Token/code generation remains unchanged.
- Added 20261224110000_auth_roles.sql: database role restrictions for owner/manager,
  frontdesk and viewer, protected booking_action and checkin_revoke, auth-created
  profiles, explicit preference grants and membership-removal access restrictions.
- Added typed Supabase browser/auth helpers for email sign-in, Google OAuth, PKCE
  callbacks, logout, verified identity and explicit workspace/role checks. These
  helpers are NOT connected to LoginPage, protected routes or a remote StoreProvider
  yet. Do not interpret their presence as completed application Auth integration.
- Fixed a baseline-runner parser bug: labels containing the word "null" no longer
  count as failed results. The original SQL fixture file is unchanged.

## Tests and limits of verification

The original 61-observation SQL suite passes in isolated PostgreSQL before changes,
after form migrations, and after the full new migration chain. The test harness
uses PGlite with real pgcrypto plus explicitly emulated Supabase auth/storage
schemas; this is NOT a live Supabase/Auth/Storage/PostgREST test. Test code and
fixtures create no rows in the Ireland project. New tests cover canonical fields,
assignment/default resolution, version immutability, publication retry, pinned
house rules, cross-workspace denial, roles, token revocation and auth-helper calls.
Run npm test for both Phase 1 and backend tests, and npm run build for the
TypeScript/client/SSR/SEO build. No lint script exists. The pre-existing consent.js
bundling warning remains unrelated to these changes. Browser provider sign-in,
real authenticated API requests and multi-connection contention remain unverified.

## Decisions made during implementation

1. Pin a form at first check-in read, not at the final submission, so a guest never
   completes one schema and gets validated against another. Reassigning a property
   on a pinned booking is blocked. Corrections use the saved version.
2. Freeze accepted effective rules along with version references. Later edits to
   property rules do not change what an already-opened guest flow accepted.
3. Existing guest rows without provable historical versions are marked
   legacy_unversioned; do not fabricate exact historic snapshots. Their document
   corrections require host review instead of silently using current fields.
4. Existing form definitions get a current legacy-reconstructed version for future
   check-ins; old guest rows are not falsely attached to it. Existing workspaces
   get their earliest form as an initial fallback; their explicit property links
   remain authoritative. New owners can change the default via RPC.
5. Archived properties retain explicit claims until released. All-properties mode
   therefore conflicts with another form's archived-property claim too.
6. Only owner/manager edit forms/properties/templates/workspace settings; frontdesk
   may manage bookings; viewer is read-only except their own UI preferences.
7. Published definitions and publisher references are retained. Account/workspace
   removal needs an explicit archival/anonymization workflow; never cascade away
   accepted form evidence. Source migrations are not a production deletion tool.

## Work still required for the full requested Phase 2

| Area | Remaining |
|---|---|
| Actual Supabase deployment | Approved non-production Supabase target, full schema/role inspection and real baseline; no fixture tests on production; apply/review forward migrations only after these gates |
| Auth application integration | Login/callback/protected-route UI, remote store/data access, onboarding screens and verified provider/redirect configuration; do not route authenticated users into seeded demo data |
| R2 files | Ownership metadata, upload/finalize/download endpoints, verified private buckets and scoped credentials, R2-aware validation/cleanup worker and legacy object cutover. Existing Supabase Storage paths remain transitional; not a completed R2 implementation |
| Email | Connect durable queue to booking/auth events, verify Resend sender/domain and keys, activate external scheduler, provider acceptance/delivery tests and alerts |
| localStorage import | Explicit real/demo classification, validated relational/UUID mapping, retry-safe transactional import, R2 attachment migration and import report; prototype migration alone is insufficient |
| Backups/restore | Encrypted scheduled R2 database/file backups, independent keys, retention and monthly staging restore. No backups or restore drills have run |
| Frontend persistence | Replace localStorage source of truth without dropping existing guest/co-guest/correction/review workflows or dashboard/Studio functionality |
| Final security/readiness | Live RLS/token/file tests, API limits, multi-connection races, provider failures, browser acceptance and deployment verification |

The prior dated foundation record follows for provenance; the current status above
supersedes its "not implemented" statements for forms/roles/auth helper source only.

---

# Foundation record — 23 December 2026

This is a partial, reviewable foundation stage, NOT a production readiness sign-off.
Branch: feat/phase2-backend-foundation, based on main e2e6e4f.
Phase 1 form behaviour remains on feat/multi-property-forms and the default branch;
this change does not replace main with that snapshot or remove dashboard/Studio.

## Checklist findings

| Requested area | Verified repository status / remaining work |
|---|---|
| Existing workspace model | Four original migrations preserved unchanged; actual deployment/migration state unknown |
| Phase 1 multi-property forms | Present on feature/default; 15 existing unit tests pass on that branch. Main reconciliation/integration remains |
| Assignment/default/version DB model | Proposed in BACKEND_RECONCILIATION; not implemented or applied. Needs verified baseline, field codec and legacy-version decisions |
| Existing guest RPCs | Present in original SQL; not yet adapted for immutable versions/R2. No live test result |
| Auth/Google/onboarding/roles | Not integrated into frontend; Supabase project/provider/redirect and membership verification pending |
| R2 files/metadata/cleanup | Not implemented or deployed. No buckets/credentials verified; old storage policies retained |
| Resend | This stage adds seven templates, server-only API client, protected job endpoint and durable outbox migration. No live email sent, no verified domain, no booking/auth hooks wired |
| Legacy import | Phase 1 singleton conversion exists locally; explicit idempotent Supabase import, demo discrimination and import reports remain |
| Managed backups | Public Free plan capabilities checked; no user project access. Do not assume daily backups or PITR |
| Independent backups/file protection | Not implemented or scheduled; R2 credentials/buckets, dump encryption, retention and file-copy process pending |
| Restore testing | Not run; staging target and encrypted backup required. RPO 24h / RTO 4–8h remain targets |
| Durable consistency | Existing FK/state/numbering rules retained; email event uniqueness, immutable payload, leases and retries added in unapplied migration; other workflows pending |
| Frontend persistence | Still localStorage prototype. No claim of persistent SaaS integration |
| Environment/deployment docs | Expanded placeholder-only .env.example; manual configuration and activation gates below |
| Testing | 15 new backend tests pass; existing Phase 1 15 tests pass separately. Main TypeScript/client/SSR/SEO build passes. No lint script. Supabase suite blocked, not passed |
| Production readiness | NOT READY. No production changes, no provider deployment, no paid services, no default-branch merge |

## Implemented email foundation

- `api/_lib/email-templates.js`: welcome, booking confirmation, check-in invitation,
  guest reminder, submission, review and correction templates; responsive HTML,
  plain text, escaped content, validated single recipients and same-origin HTTPS links.
- `api/_lib/server-config.js`: required private settings, HTTPS Supabase origin,
  public-secret guard, explicit EMAIL_DELIVERY_ENABLED opt-in. Never VITE_ server keys.
- `api/_lib/email-worker.js`: stable per-row Resend idempotency keys, immutable
  stored envelope, 10s HTTP timeouts, bounded batch, retry classification, sanitized
  errors, and safe handling of provider success followed by DB acknowledgement loss.
- `api/jobs/email.js`: POST-only, bearer-protected, no-store job endpoint. It cannot
  accept client-supplied recipients or message bodies. Disabled by default.
- `20261223190000_email_outbox.sql`: new workspace-scoped queue; same-workspace
  booking FK; unique event keys; frozen recipients/content; SKIP LOCKED claims,
  lease tokens, expiry recovery, retry backoff, capped attempts and needs_review.
  Only service_role can enqueue or call worker RPCs. Members can read scoped status
  columns but cannot read envelopes or enqueue mail directly.
- Provider acceptance is recorded as accepted, never delivered. Delivery/bounce
  webhooks are a later integration step. No host UI reports emails sent yet.

Resend retains idempotency keys for 24 hours. Automatic retries stop at 23 hours
or 8 attempts, whichever comes first. Ambiguous sends then require provider
reconciliation; do not reset/requeue under a new ID blindly. Payloads/sender must
stay identical on retry. Accepted rows are never automatically claimed again.

No application event producer is wired yet: booking/auth hooks must authorize
recipients and insert a unique event row in the same database transaction as the
business event. The separate sender then processes the queue. Provider failure
must not roll back a booking. The queue is not a public email-sending API.

## Required configuration and activation order

1. Connect the existing Supabase project. Confirm organization/owner, real project
   ref, Free plan, data, migration history and live schema. Do not recreate it.
2. Identify a separate approved test project. Run `supabase/tests/inventory.sql`
   read-only and compare migration history with repository timestamps. Confirm
   production/test identity before running any fixtures. Do not repair history blindly.
3. Set TEST_DATABASE_URL, TEST_DATABASE_PROJECT_REF,
   PRODUCTION_SUPABASE_PROJECT_REF and TEST_DATABASE_VERIFIED_NONPRODUCTION=true
   only in the controlled test runner environment. Install psql with TLS root
   certificates configured. Run `node scripts/backend/db-baseline.mjs`.
   The runner verifies the declared target, requires TLS verification, executes
   the original unchanged suite and interprets its intentional final rollback.
   A refusal is not a test result. Save the baseline separately from post-change tests.
4. Review the new outbox migration against the actual schema, apply only on the
   approved test target, run the baseline again, then live queue/role tests.
   The PGlite test is useful isolated PostgreSQL verification; it does not replace
   Supabase Auth/Storage/PostgREST integration or multi-connection race testing.
5. In Resend, add the chosen sending domain, publish its displayed DNS records,
   wait for Verified, and create a sending-only key scoped to that domain.
   Set RESEND_API_KEY and a verified RESEND_FROM_EMAIL privately in Vercel.
6. In each Vercel environment, independently set SUPABASE_URL, the server key,
   APP_ENV, APP_URL and a dedicated EMAIL_JOB_TOKEN of at least 32 characters.
   Do not copy production keys into preview. Leave EMAIL_DELIVERY_ENABLED=false
   until event producers, tenant controls, staging tests and scheduler are verified.
7. Configure an external scheduler to POST to /api/jobs/email with the bearer
   token. No cron configuration has been installed: verify the actual Vercel plan
   or approved external scheduler first. Use a bounded interval, process batches
   and alert on acknowledgementFailures, failed/needs_review rows and queue age.
8. Test approved non-sensitive staging mail. Confirm provider acceptance and DB
   acknowledgement; test 429/5xx/timeouts and stale leases. Test actual roles through
   PostgREST. Only then enable delivery for that environment. Production activation
   is a separate reviewed release, not implied by pushing this feature branch.

Google setup later: Supabase Authentication > Providers > Google uses the Google
client ID/secret privately; register the callback URL shown by that project in the
Google OAuth client. Allow only intended app callback URLs in Supabase URL
Configuration for localhost, selected previews and production. Confirm real domains
and callback routes before configuring them. Current frontend has no new OAuth route.

R2 setup later: inventory existing Supabase objects before cutover; create private
application and independent backup buckets with distinct scoped credentials.
Do not grant public identity-document access. Database dump coverage does not
include the object bytes; backup and restore tests must cover both separately.

## Free plan review (public docs checked 23 December 2026)

The published plan lists 500 MB database storage, 50,000 monthly active users,
shared CPU/500 MB RAM, 5 GB egress plus 5 GB cached egress, and pausing after one
week of inactivity. Automatic backups are not an included Free plan feature;
PITR is not a Free entitlement. Independent exports and restore drills are required.
Actual account usage and limits are not verified. Check project connection limits,
pooler settings, Auth rate limits/custom SMTP and provider quotas before deployment.
Upgrade review is required when usage approaches capacity, pausing is incompatible
with operations, or recovery requirements cannot be met. No plan upgrade authorized.

Sources:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/platform/backups
- https://supabase.com/docs/guides/auth/rate-limits
- https://supabase.com/docs/guides/database/connecting-to-postgres
- https://resend.com/changelog/idempotency-keys

## Verification / security review

`npm run test:backend`: 15 pass. Includes provider mocks and disposable PGlite SQL
execution for uniqueness, immutable payloads, member read isolation, denied direct
queue writes, denied worker RPCs, stale leases, acceptance and review expiry.
`npm run build`: passes TypeScript, Vite client, SSR and SEO build. The existing
consent.js non-module bundling warning remains; it is unrelated to backend changes.
Existing Phase 1 `npm test`: 15 pass in the Phase 1 checkout; these are not backend
tests and do not imply main has received the Phase 1 reconciliation.
No Supabase database test, live Resend call, browser OAuth test, R2 operation,
backup execution, staging restore, or scheduler deployment was performed.

Remaining security gates: real project RLS/role tests, token revocation/expiry,
versioned schema validation, object ownership and upload limits, rate limiting,
verified event recipients, least-privilege credentials, backup encryption and
restore tests, monitoring and retention. Secrets/data are never committed in this
stage. Generic job errors do not return credentials, guest payloads or provider bodies.
