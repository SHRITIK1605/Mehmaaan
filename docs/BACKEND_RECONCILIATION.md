# Phase 2 reconciliation — 22 December 2026

Status: repository audit completed; live infrastructure verification blocked.
No application code, existing migrations, production database, buckets or deployments changed.
This is an implementation gate and reconciliation specification, not a deployment report.

## Evidence and branch provenance

Fetched all GitHub branch heads from `hellomehmaaan/Mehmaaan`.

| Reference | Observed head | Meaning |
|---|---|---|
| `import-from-vercel` | `f066d94f133ae78fc577df514ddf026e5219878d` | Actual GitHub default, confirmed by remote HEAD; merges Phase 1 via PR #13 |
| `feat/multi-property-forms` | `5b8661a2d8547384b92a68986defc9d4e55ed6c4` | Phase 1 form-behaviour reference |
| `main` | `dd8ce61a7ee142f5c2b11a6bdee714a5eac52239` | Backend SQL plus dashboard/Studio; documented production branch, not live-verified |

Phase 1 `src/forms.ts`, `src/store.tsx`, `src/types.ts`, FormBuilderPage and
GuestCheckinPage match the current default branch byte-for-byte. Main has
`dashboard/index.html`, `studio/`, SEO/build/deployment files and SQL missing
from the Phase 1 snapshot. Do not replace main with that snapshot or merge by
copying complete directories. Preserve these surfaces and port behaviour selectively.
`CLAUDE.md` and BACKEND_DECISIONS name main as production; that is repository
intent, not proof of the current Vercel production configuration. Historical
repository ownership in BACKEND_DECISIONS differs from the current remote.

## Infrastructure verification gate

The historical documented project is `bvonmqvvvtwsybcznhmr`, named mehmaaan,
Mumbai. Its existence, current owner, organization, plan, data, schema, policies,
providers and migration history have NOT been checked against the live service.
No Supabase connection or configured database access is available in this session.
Supabase CLI, psql and Docker are absent. Vercel/Cloudflare/Resend connections
and configuration have not been verified. Do not create replacement projects.

Before SQL changes, inspect project/organization ownership and actual environment;
list applied migrations and compare actual schema/functions/policies with all four
repository migrations. Confirm whether migrations were applied manually and whether
user_preferences exists. Inspect row/object counts and backups without exporting
personal guest data. Confirm Google OAuth setup/redirects, Vercel linked repository,
production branch, root directories and domains, and deployment plan/scheduler limits.
Identify a non-production database and run the original suite there first. Capture
its full output and separate pre-existing failures from new failures. Never run
the fixture suite against production simply because it rolls back.

## Model differences and proposed forward-only changes

These are proposals to be validated against the live schema before implementation.

| Area | Existing source | Reconciliation requirement |
|---|---|---|
| Tenancy | `workspaces`, `workspace_members`, workspace-scoped composite FKs | Retain. Every added child reference must include workspace ownership; no organisations model |
| Many properties per form | `properties.form_id` is non-unique and composite-FK protected | Already supports many-to-one; no assignment junction table is needed |
| Unassigned properties | `properties.form_id` is NOT NULL | Permit null explicit assignment in a new migration, with workspace fallback resolution; audit existing rows first |
| Default | No workspace default form reference | Add workspace default_form_id with same-workspace FK; transactional initialization/replacement/deletion guards maintain one default when forms exist |
| All properties | No dynamic all-properties marker | Add form applies_to_all_properties; partial unique index allows at most one per workspace. Resolver checks all mode and explicit assignments; locked assignment RPC rejects other active explicit claims |
| Selected assignments | Phase 1 `propertyIds` is a form-side list | Read/write through properties.form_id; expose propertyIds in API DTO only, never duplicate mutable lists in SQL |
| Brand configuration | SQL forms have name/fields; brand/color/welcome mostly on property/workspace | Persist full Phase 1 brandName/accent/headline/intro in form draft and published snapshots. Explicitly map legacy property brand/color/welcome without silently deleting them |
| Fields | SQL uses `t/l/req/sc/o`; Phase 1 uses `type/label/required/forRole/options/section/help/placeholder/rules` | Versioned, lossless codec or canonical new JSON schema. Update valid_form_fields and parser together; preserve sections, role, ordering, custom fields and defaults |
| Documents | SQL grouped `id` vs separate Phase 1 file/camera/signature fields | Keep every field ID and document slot; map metadata explicitly, not by lossy type renaming |
| IDs | UUID DB IDs vs prototype prefixed IDs | Import map per workspace preserving form/field/property/booking references and guest answers; do not cast or regenerate field IDs |
| House rules | SQL property rules text vs frontend string[] | Explicit serialization; nonempty property override wins, otherwise version's form rules; snapshot accepted effective rules without mutating forms |
| Guests | SQL creates rows at submission; frontend has invited/draft guest records and per-guest statuses | Define draft/invitation persistence and role mapping before replacing the store; preserve co-guest links, corrections, flags and host reviews |
| State | SQL draft/scheduled/sent/partial/submitted/changes/accepted/cancelled | Map invited→sent, in_progress→partial, corrections→changes, approved→accepted. Rejected is NOT automatically cancelled: product decision required. Preserve DB transition rules and booking numbering |
| Guest count | Prototype permits unknown/null; SQL requires 1–50 | Explicit unknown-count policy required; no silent coercion to one |

All-properties is assignment, not precedence: it must conflict with any different
explicitly assigned form. The default remains independent and never overrides an
explicit assignment. Property creation under all mode must resolve dynamically.
Concurrent assignment/default operations lock a workspace row, validate the whole
requested change and commit atomically. Reject direct writes that bypass invariants.
Account for archived properties explicitly before deciding whether they keep claims;
Phase 1 has deletion rather than the SQL soft-archive model.

## Immutable publishing and submissions

Add `form_versions` (workspace_id, form_id, version number, full immutable config,
publication metadata); retain the existing forms table as the editable identity/draft.
Use same-workspace composite FKs, unique form/version numbers, RLS and privileges
that prevent published updates/deletes, including through RPCs. Add the published
version pointer on forms and version references on guest submissions (and a pinned
check-in session/booking reference where appropriate).

Proposed pinning: resolve assignment/default and pin a published version at first
check-in session creation; checkin_get/submit agree on the pinned version. Each
submission records it and an effective house-rules snapshot. Corrections validate
against the original version, not a later property reassignment or draft edit.
Do not infer historical versions for existing submissions: inspect real data;
backfill a clearly marked legacy snapshot only where provenance supports it.
Publishing and property reassignments must never rewrite historical answers/rules.
How already-started bookings adopt a newly published form must be explicit before
rollout; this changes Phase 1's mutable-definition behaviour.

## Guest RPC audit and adaptation

- `checkin_get` currently selects booking by code, then property.form_id, then
  mutable fields. Add workspace-scoped resolver/default/all logic and pinned
  published version; preserve closed/cancelled payloads and address/wifi disclosure
  stages. Invalid code must never return a fallback form from another booking.
- `private.checkin_parse` also selects mutable property/form fields. It must consume
  the exact submission version and support the canonical Phase 1 field schema.
- `checkin_submit` locks the booking, selects lead by submission order and creates
  guest rows. Preserve party-limit/state logic while reconciling explicit guest
  identities, drafts and role rules. Verify token, booking, guest, version and
  uploaded-document ownership together, server-side, in the transaction.
- `checkin_update_docs` scopes guest ID by booking ID (retain this); it currently
  validates against mutable fields. Use saved version plus R2 object metadata;
  retain correction-only restrictions and replacement-deletion enqueueing.
- `checkin_finish_fixes` checks changes status but does not call checkin_open,
  unlike update_docs. Test closed/expired-stay policy as a baseline discrepancy;
  do not silently alter the lifecycle before the product policy is recorded.

These are static observations, not demonstrated live failures. Do not weaken
existing RPC-only guest access or grant guests direct table access as a shortcut.

## R2 transition and retention

Approved destination: R2 private application files and independent backups. Do not
continue new guest-document writes to Supabase Storage once the R2 path is enabled.
The current upload_ok/checkin_upload_allowed query storage.objects and bucket paths;
simply changing an endpoint will break validation and deletion.

Proposed document metadata: object/provider/bucket/key, workspace/booking/guest,
field/slot, content type, byte count, verification state and retention/deletion
state. Add references to existing guest records without replacing tenancy. Server
endpoints authorize upload intent, allocate opaque object keys, enforce limits,
verify final objects and attach only verified records owned by the same booking.
Keep credentials out of the browser. Use a streamed Worker upload or short-lived
presigned uploads with final server verification; download authorization remains
server-side and host-membership/guest-capability scoped. Enforce the recorded
500 KB image limit and browser compression UX. Never store identity data URLs in SQL.

Keep old objects read-only during a bounded migration: inventory, copy to R2,
verify count/size/checksum, switch references, validate reads and only then enqueue
old object deletion. Maintain explicit provider metadata until the last legacy
reference/trash entry is drained. Do not delete buckets at the start. Brand/portal
media public-versus-private delivery needs a documented choice; do not accidentally
make private R2 content public to reproduce the old public brand bucket.

Reuse private.storage_trash and retention rules. Forward migration adds provider,
object identity, claim/lease, retry/backoff and completion metadata as needed.
A durable scheduled worker claims batches, authorizes only expected buckets/keys,
deletes objects idempotently and acknowledges success only after confirmed deletion.
Crashes/retries must not lose queue entries; failed deletes remain pending with
bounded diagnostics and alerts. Scheduled retention sweep first queues expiry;
physical deletion and orphan-upload cleanup are separate observable jobs. Account
for guest deletion, replacement, booking deletion and in-flight upload races.
No in-memory timers. Proposed host is a Cloudflare Worker Cron Trigger; deploy and
verify its schedule only after account and operating limits are checked.

Backups use a separate R2 bucket and least-privilege credentials, encrypted backup
handling and restore drills. Define retention independently so application-document
expiry does not accidentally leave documents in indefinite backup copies. No
claim of independent backups until scheduled export and restore verification run.

## Database verification plan

Original suite: 61 labelled observations in a DO block; expected rejection tests
catch broad exceptions; final RAISE deliberately rolls back and exits with an error.
A runner must distinguish this result block from early SQL failure and reject any
false/null result. Existing exception handlers can treat an unrelated error as a
pass, so assert expected SQLSTATE/messages in expanded tests. No executed baseline
exists in this audit; do not report any database tests as passing or failing.

Run on a verified non-production target, then add transaction-based tests for:

1. Workspace/member isolation and cross-workspace composite FKs, including defaults,
   versions, files and assignment changes; verify actual authenticated/anon roles.
2. Existing numbering/state transitions and prohibited direct changes, correction,
   accepted/cancelled/expired behaviour and guest-count rules.
3. Multi-property groups, all mode/new property, conflict rollback and concurrency,
   default replacement, unassigned fallback, archive/deletion and no-form states.
4. Immutable versions; later edits/reassignments do not change saved answers, rules
   or correction schema; concurrent publishing/session pinning.
5. All four guest RPCs with wrong code/guest/version/booking/object IDs, closed stays,
   co-guest roles and prohibited cross-booking access.
6. R2 upload finalization/download authorization and denied direct SQL/storage access;
   object size/type verification, replacement/expiry deletion and retry recovery.
7. Existing Supabase Storage policies during migration and revocation after cutover;
   old-provider queue entries must never be dispatched to an R2 bucket by mistake.
8. Retention boundaries in Asia/Kolkata and independent-backup restore/retention tests.

## Delivery order

1. Verify actual Supabase, Vercel, OAuth and account/project ownership; baseline tests.
2. Confirm rejected/cancelled, guest drafts/count, field codec, form pinning, media
   delivery and archive semantics; update BACKEND_DECISIONS before breaking changes.
3. Forward-only assignment/configuration/version migrations and expanded DB tests.
4. R2 endpoints, metadata, durable cleanup and verified legacy object cutover.
5. Selective frontend integration preserving dashboard/CRM/Studio/design; Google
   OAuth via Supabase; Resend transactional email. Keep WhatsApp/Razorpay deferred.
6. Non-production end-to-end acceptance, deployment review, then approved release.

Official references consulted for proposed provider mechanics:
- https://supabase.com/docs/guides/deployment/database-migrations
- https://developers.cloudflare.com/r2/api/s3/presigned-urls/
- https://developers.cloudflare.com/workers/configuration/cron-triggers/
