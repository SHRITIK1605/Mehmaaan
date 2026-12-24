# Ireland staging verification — 24 December 2026

Target: **Mehmaaan Staging**, `yodcmtplejfokvtcpcfw`, Free/Nano, West EU (Ireland).
Production `rynygvjgbjmirakbbycl` was not modified. The user explicitly approved
applying the reviewed migrations and rollback-only fixtures to staging only.

## Inventory and installation

The live SQL inventory before installation showed zero public tables, zero Auth
users, zero storage objects, no private application schema, and no migration ledger.
Supabase's managed Auth/Storage schemas and pgcrypto were already present.

The original four migrations were applied first. The unchanged
`supabase/tests/db_tests.sql` then reported **61/61 passing observations** at its
intentional rollback exception. A separate live count verified zero Auth users,
workspaces, bookings, guests and storage objects afterwards.

The four forward migrations were then applied in one transaction. The original
suite again reported **61/61 passing observations**. The new portable
`supabase/tests/phase3_security.sql` reported **27/27 passing observations**.
Both suites end with deliberate report exceptions that roll back their fixtures;
these expected exceptions are not deployment or assertion failures.

The SQL-editor fallback used transaction wrappers and a guarded migration ledger,
with RLS and revoked client grants on that ledger. Each source was stored unchanged
in `supabase_migrations.schema_migrations.statements[1]` alongside its version/name.
All eight live source SHA-256 values were read back from PostgreSQL and matched the
repository byte for byte. No applied migration source was overwritten.

| Version | Name | Live/repository SHA-256 |
|---|---|---|
| 20261214080000 | core_schema | 28bfd15c05e6c08268e0fa8164add321378631ba0923208c9f2a341d4a70ff8f |
| 20261214081000 | rules_security | 18a08fec6c6421cc92440c8e6366a079030d413f14ccf733f868ee263c63daed |
| 20261214082000 | rpcs_storage | 386882691569827af544c93ed0ddf32d213349243e2fddda7f78855a210c4bfe |
| 20261215090000 | user_preferences | 266f88a1a827162f2f565ad383ee72d1beaabb6269cc38c1a406ae12cc6083a4 |
| 20261223190000 | email_outbox | 4d4f930a925b46bba9ca96fad1bf7def54c3776dd1946c48d10fef1ce5885309 |
| 20261224100000 | form_versions | 85d7b65677619980d1d34539e9f1326b64177fa080747eba83585f555ec95398 |
| 20261224110000 | auth_roles | 148f4ab54ecd0b556c9e2e679e4a6ad70a97efd89711b8e2f555d29aa3fe5257 |
| 20261224120000 | workspace_access | ca3a769b53baebf24b343fe26416e43fde11c87b95b7f6dfadb0d2a3b29c4109 |

## Live security checks

The 27 new observations cover repeat-safe and multiple-workspace onboarding,
cross-workspace assignments, duplicate invitations, wrong/unverified email,
repeat-safe acceptance, assigned-property reads and bookings, forbidden role
escalation, unreadable invitation token hashes, forbidden property moves/RPCs,
assignment revocation including documents, Administrator role limits, inviter
demotion/revocation, correct published guest form, immutable pinned version and
rules, immutable publication even as database owner, revoked guest access, blocked
legacy guest RPC, nominated ownership consent and the ownership audit entry.

Final independent SQL inventory showed:

- Auth users, workspaces, bookings, invitations, workspace audit rows and storage
  objects: **0 each**. No fixture identities or business data were retained.
- Public tables without RLS: **none**.
- Anonymous execute privilege on `checkin_get_legacy(text)`: **false**.
- Authenticated execute privilege on `booking_action_legacy(uuid,text,jsonb)`: **false**.

## Provider audit and outstanding gates

The staging Auth dashboard has Email enabled, Confirm email enabled, new signups
enabled, anonymous sign-in disabled, manual identity linking disabled, and Google
**disabled**. Its Site URL remains `http://localhost:3000` and there are **no allowed
redirect URLs**. No provider settings or credentials were changed during this audit.

Consequently a real application signup/email verification/recovery/Google flow has
not yet passed. An isolated Vercel preview needs its exact APP_URL, staging
SUPABASE_URL/publishable key and allowed Auth callbacks. Google credentials,
Resend SMTP/domain, R2, scheduler and backups remain unconfigured/unverified.
The GitHub combined-status endpoint returned no status entries for the current
feature commit; this does not prove that a preview deployment exists or is absent.

A later attempt to inspect the Vercel dashboard was rejected by its browser
verification checkpoint: “Failed to verify your browser — Code 11” (HTTP 403).
The obstacle was reported and browser attempts stopped. PR #17 has no deployment
comment or combined-status entries at inspection; the exact preview URL is still
needed. No Vercel environment or Supabase callback setting was changed.

These are SQL/RLS/RPC tests on real Supabase using controlled request claims; they
do not prove actual OAuth, Auth JWT issuance, browser cookie behaviour, Storage HTTP
operations, R2 deletion, email delivery or multi-connection contention.

## Reproduction

Use staging only. Inspect migration history before running anything. Never run the
bootstrap on this now-populated schema: it intentionally refuses a used target.
For existing staging run the two unchanged/portable test suites from the SQL editor
as postgres, expect their named rollback reports, verify all 61/27 result slots,
and independently verify zero fixture rows. Do not treat an early exception or an
incomplete result report as a successful test run. Prefer the normal Supabase
migration workflow for future forward migrations, preserving this recorded ledger.
