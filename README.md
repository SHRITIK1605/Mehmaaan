# Mehmaaan

Web check-in portal for small homestays and rentals. Live at https://mehmaaan.vercel.app

Stack: Vite + React 19 + TypeScript + Tailwind 4 + react-router 7. `api/` holds Vercel serverless functions (early-access signups go to a Google Sheet via the `SHEETS_WEBHOOK` env var; see `scripts/early-access.gs`).

## Run locally

```
npm ci
npm run dev      # http://localhost:5173
npm run build
```

## Deploying

The Vercel project `mehmaan` is connected to this repo.

- Pushing to any branch other than `main` creates a **preview** deployment (its own URL; the live site is untouched).
- Merging into `main` deploys to **production** (mehmaaan.vercel.app). Only merge to `main` when a release is approved.

## Multi-property forms

Forms live in `forms`, with a stable `id`, host-facing `name`, the original
brand/field configuration, `appliesToAllProperties`, and `propertyIds`.
`defaultFormId` chooses the fallback. All-properties assignments cover future
properties dynamically; they cannot coexist with another overlapping assignment.
Release a property's old assignment and save before assigning it elsewhere.
Unassigned forms may be kept as drafts with no property selections.

Guest tokens first resolve a booking, then its property's assigned form, then the
explicit default. Missing forms or conflicting imported assignments show an
unavailable state. Invalid tokens never resolve a form. A property's nonempty
house-rule list overrides form rules without changing the form.

The existing `webcheckin-portal-v2` storage key is unchanged. Legacy singleton
forms migrate to an all-properties default with the same fields and existing ID
(or `form-default`). Bookings, properties, answers and other state remain intact;
the old singleton is retained as a recovery copy and ignored by form resolution.
Migration is idempotent. Unreadable data is backed up under a timestamped recovery
key before an empty state is persisted, with a visible recovery notice.

Deleting assigned/default forms is blocked. Guest draft/submission records now
retain `formId` for deletion protection; legacy guest records receive the migrated
form ID. Form definitions remain editable; immutable published versions and
historical submission snapshots are future work.

### Verification

Use Node 22.18+ (native TypeScript stripping runs the dependency-free unit tests):

```
npm ci
npm test
npm run build
```

Optional browser regression checks (start `npm run dev` in another terminal):

```
npx playwright install chromium
npm run test:browser
# Or use an installed browser:
CHROMIUM_PATH=/path/to/chromium npm run test:browser
```

The browser script uses disposable localStorage in an isolated browser context.
It checks migration, form management, conflicts/defaults, guest rules and required
validation, submission, host review, mobile overflow and unavailable states.
No lint script is configured in this repository.

Next phase: add a persistent backend with tenant isolation and authentication;
then publish immutable form versions and move uploads into access-controlled
storage. Messaging integrations and audit history should follow those foundations.
