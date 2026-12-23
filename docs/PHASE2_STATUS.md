# Phase 2 implementation status — 23 December 2026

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
