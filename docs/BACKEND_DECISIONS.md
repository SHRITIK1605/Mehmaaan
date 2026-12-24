# Mehmaaan backend decisions

The single place for every backend, database and infrastructure decision made so far, so whoever builds the backend
(and their Claude) starts with the full context. **Update this file whenever a backend decision is made or changed.**

Last updated: 24 Dec 2026. Historical decisions below are superseded where explicitly recorded in sections 11b–11e. Status words used below:
- **Decided**: agreed with the product owner, build it this way.
- **Built**: exists in the repo (SQL or code), may not be applied/deployed.
- **Proposed**: recommended, not yet confirmed. Check before building.
- **Open**: not decided.

---

## 1. Product scope that shapes the backend

- Mehmaaan is a mobile-first **web check-in + guest CRM + upsell** SaaS for homestays and small hotels. India first,
  1–20 properties per host, WhatsApp-heavy. Marketing site: mehmaaan.in. Dashboard prototype: dashboard.mehmaaan.in.
- **Decided (13 Dec):** the check-in app's job ends when the host sends the check-in link (WhatsApp/SMS/email, now or
  scheduled). No in-app chat, outbox or message history module. No top-bar search or notification centre.
- **Decided (15 Dec, reversing 13 Dec):** there is a **CRM**: Guests, Feedback and Campaigns (left nav "CRM" group).
- **Decided (15 Dec):** an **Upsell** module ("Mehmaaan Studio"): the host builds a guest portal. Guests reach it on
  the **same link** as web check-in. After check-in they are nudged to explore the stay and book or buy extras.
- Exports live in Workspace > Export (no CSV buttons on list pages).
- No Team tab in Workspace for now (the schema already supports members and roles; the UI doesn't).

## 2. Platform and hosting

- **Decided:** Supabase (Postgres + Auth + Storage). Project **"mehmaaan"**, id `bvonmqvvvtwsybcznhmr`, region
  `ap-south-1` (Mumbai), **Free plan now, Pro ($25/mo) at launch**. Supabase integration is **paused** by the owner
  ("integrate later"): the frontend is not wired to it yet.
- Schema, RLS, RPCs and storage buckets were **created in that project** (14 Dec). The SQL source of truth is
  `supabase/migrations/`. The DB test suite `supabase/tests/db_tests.sql` exists but **has not been run yet**.
- **Decided:** hosting on Vercel (team "shritik"). Repo `SHRITIK1605/mehmaaan`, production branch `main`.
  The repo's *default* branch is `import-from-vercel`, not main. Open PRs against `main`.
  - Vercel project "mehmaan" = marketing site (repo root).
  - Vercel project "mehmaaan-dashboard" = dashboard prototype (Root Directory `dashboard/`), domain dashboard.mehmaaan.in.
  - DNS for mehmaaan.in is at Hostinger (A record → Vercel; CNAME `dashboard` → Vercel).
  - Serverless functions live in `api/` (Vercel functions).
- **Still needed later (Decided to add, provider Open):** custom SMTP for auth and email, WhatsApp/SMS providers,
  Razorpay for payments.

## 3. Database model (Built: `supabase/migrations/2026121408*.sql`)

Multi-tenant by **workspace**:
- Every host-owned row carries `workspace_id`.
- Child rows use **composite foreign keys** `(id, workspace_id)`, so a row can never point at another tenant's data.
- Helper functions live in a locked-down `private` schema.

| Table | Purpose / key points |
|---|---|
| `workspaces` | Business profile, GSTIN check, `booking_prefix` + `next_booking_no`, document retention (`retention_never`, `retention_n`, `retention_unit` d/m/y, max 10 years), `plan` (trial/starter/growth/business), `timezone` default Asia/Kolkata. |
| `workspace_members` | `(workspace_id, user_id)`, role owner/manager/frontdesk/viewer. |
| `forms` | Check-in form definitions, `fields jsonb` validated by `private.valid_form_fields`. |
| `properties` | Per workspace, check-in/out times, wifi, rules, welcome text, linked `form_id`, soft archive. |
| `bookings` | Status enum, arrival/departure (≤365 nights), source (Direct, Airbnb, Booking.com, MakeMyTrip, Agoda, Goibibo, Walk-in, Repeat guest, Other), lead contact (phone or email required), 10-char `checkin_code`, link channel/schedule/sent, changes message, timestamps. |
| `booking_guests` | One row per checked-in guest, `is_lead` (one per booking), gender, age group, nationality, purpose, phone/email, ID doc type, storage paths for ID front/back, photo, signature; `answers`/`extra` jsonb (<32 KB). |
| `booking_events` | Append-only activity log (host/guest/system actor). |
| `message_templates` | invite/reminder/custom, body ≤2000 chars. |
| `notification_rules` | Host-defined rules: event (submit, fixed, notopen, missing, daily, cancel), timing params, channels (whatsapp/sms/email/app), recipients, optional message. |
| `export_log` | Append-only record of exports (csv/pdf) with filters. |
| `private.storage_trash` | Queue of storage files to delete (retention, replaced uploads). |
| `user_preferences` | **Built, NOT applied** (`20261215090000_user_preferences.sql`): saved list filters per user per workspace (`filters jsonb`). Relative date presets are stored as keys (e.g. `d3` = next 3 days), not dates. |

Booking status enum (DB) ↔ UI label:
- `draft` → Link not sent
- `scheduled` → Link scheduled
- `sent` and `partial` → Awaiting guest
- `submitted` → Needs review
- `changes` → Changes requested
- `accepted` → Completed (the UI renamed "Checked in" to "Completed")
- `cancelled` → Cancelled

Indexes worth knowing:
- `bookings(workspace_id, arrival)` and `(workspace_id, status)`.
- Phone lookup on the last 10 digits: `bookings_ws_phone_idx`, used for repeat-guest matching.
- `booking_events(booking_id, at)`.
- `export_log(workspace_id, at desc)`.

**Open:** the UI shows booking IDs like `AA0001`, while the schema has `booking_prefix` (default `MH`, 2–4 letters) +
`booking_no`. Confirm the display format, e.g. prefix + zero-padded number.

## 4. Security (Built: `20261214081000_rules_security.sql`)

- RLS on every table:
  - Members read and write their workspace's rows through `private.is_member`.
  - Guests never get direct table access. They go through `security definer` RPCs keyed by the unguessable `checkin_code`.
- Triggers:
  - Booking number allocation and the status state machine (`bookings_before_insert/update`).
  - Event logging.
  - Template and form guards.
  - Workspace-child immutability: `workspace_id` can't change.
- Guest check-in RPCs (`20261214082000_rpcs_storage.sql`):
  - `checkin_get`
  - `checkin_submit`
  - `checkin_update_docs`
  - `checkin_finish_fixes`
- Host RPCs:
  - `create_workspace`
  - `booking_action`, which runs status transitions such as send, accept, request changes and cancel.
- **Decided:** no ID-number masking setting.

## 5. Storage and uploads

Buckets (Built):
- `guest-docs`: private. Guests upload only to an open check-in (`private.checkin_upload_allowed`); hosts read only
  their own bookings' files. **Action needed:** the migration sets the limit to 6 MB. The decision (14 Dec) is a **500 KB**
  per-image limit, so set `file_size_limit = 512000` when resuming.
- `brand`: logos. Members of the workspace read/write under the `<workspace_id>/` prefix. Limit 1 MB.

Upload rules:
- **Decided (14 Dec):** guest ID photos, selfies and the workspace logo are max **500 KB**. Over that, show "Upload file
  should be less than 500 KB" with a **Compress file** button that compresses **in the browser**. No third-party
  compressor sites, to keep ID photos private.
- Retention:
  - `private.queue_expired_documents()` clears ID, photo and signature paths after `departure + retention`, and a trigger queues the files in `private.storage_trash`.
  - **Open:** schedule it (pg_cron daily) and build the worker that empties `storage_trash` from Storage.

### 5a. Portal / Studio images (Decided 16 Dec, prototype built in `studio/`)

- On upload the host **crops to the slot's shape** with zoom and a **focal point**, and sees a phone + desktop preview before saving.
- Slot shapes and target sizes (long edge):

  | Slot | Shape | Target size |
  |---|---|---|
  | Hero (two files: desktop + its own phone crop, `content.imageMobile`) | 16:9 desktop, 4:5 phone | 2400px desktop, 1080×1350 phone |
  | Property logo (no crop, keeps its own shape, transparent PNG) | square to 4:1 | 800px long edge |
  | Promo and dining banners | 16:9 | 1920px |
  | Cards (experiences, rentals, transfers) | 4:3 | 1280px |
  | Gallery | 3:2 | 1920px |
  | Dishes | 1:1 | 800px |
  | Icons | 1:1 | 128px |

  Desktop previews show big images large, so hero and gallery need the higher sizes.
  The hero is cropped twice (16 Dec): phones get a separate 4:5 file so nothing important is cut off. Store both in `portal_media` and serve the phone one with `<picture>`/`media` queries.
- Accept JPG, PNG, WebP and HEIC up to 10 MB in. Warn below 1200px wide.
- **Proposed pipeline:**
  - Encode in the browser to **WebP** at 640 / 1280 / 1920 / 2400 widths, as the slot needs, at quality ~0.82.
  - Upload them to a new **public** bucket `portal-media` under `<workspace_id>/<portal_id>/…`, and keep the cropped original for re-cropping.
  - Serve with `srcset`/`sizes`, lazy-load below the fold, and use a tiny blurred placeholder.
  - Store the crop box and focal point with the image record, so the image can be re-cropped and its `object-position` set.
  - This avoids Supabase image transformations, which need the Pro plan.
- Uploaded **icons**: SVG or PNG, ≤500 KB, squared to 128px PNG (SVG kept as is). They are shown either tinted with the
  icon colour (CSS mask) or in their own colours. **Sanitize SVG server-side**, because SVGs can carry scripts.
- The prototype keeps images as data URLs in localStorage. That is for the prototype only and must not go to production.

## 6. Guest CRM, Feedback, Campaigns (Decided 15 Dec; UI in `dashboard/index.html`; **no tables yet**)

- Guests are derived from `booking_guests` + `bookings`. Repeat guests are matched by phone (last 10 digits), then email.
- Guest filters:
  - Stay dates, property, gender, age group.
  - Channel opt-ins (WhatsApp / SMS / email ticks), source, nationality, tags, rating, visits, notes.
  - **Proposed:** a `guest_profiles` table (workspace_id, phone_key, email, name, tags text[], notes, opt-ins,
    visits, last_stay, avg_rating) kept current by triggers, or a materialized view refreshed after check-in and feedback.
- Notes:
  - Entered when creating a booking, and editable on the booking or profile after checkout.
  - **Proposed:** a `notes` column on bookings plus a profile-level note.
- Feedback:
  - One workspace feedback form (title, intro, questions: stars / short text / long text).
  - A booking counts as **received when any one party member replies**. High ratings get a review prompt.
  - Re-sending the link uses a separate default **reminder** message, editable in Sending.
  - **Proposed tables:**
    - `feedback_forms`: one per workspace.
    - `feedback_requests`: booking, channel, sent_at, reminder_at.
    - `feedback_responses`: booking, guest, rating, answers jsonb, created_at.
- Campaigns:
  - Reusable **templates** only (create and edit).
  - Sending is done from Guests via "Run campaign": filtered or ticked guests → template → channels → preview → send now or schedule.
  - Campaigns go **only to channels each guest opted into**.
  - **Proposed tables:**
    - `campaign_templates`
    - `campaign_runs`: filters snapshot, channels, scheduled_at, status.
    - `campaign_recipients`: run, guest, channel, status, provider id.
- Saved filters per user: `user_preferences` (see §3).

## 7. OTA booking import (PR 5, open; branch `claude/project-thread-shtsxw`)

- **Decided (14 Dec):** forwarded-email import (free) first.
  - Hosts auto-forward OTA confirmation emails with a Gmail filter to `hellomehmaaan+<workspace token>@gmail.com`.
  - A Gmail Apps Script (`scripts/ota-inbox.gs`) posts the raw .eml every 5 minutes to `api/inbound-email.js` (env `INBOUND_EMAIL_SECRET`).
  - The parser is `api/_lib/ota-email.js`. Tests: `npm run test:ota`. Guide: `docs/ota-email-import.md`.
- Trust and deduplication:
  - The DKIM result (`Authentication-Results`) decides `ok` vs `needs_review`.
  - Non-OTA mail is trashed. OTA mail is kept 7 days.
  - **Dedupe on (source, OTA booking ID).**
  - **No DB writes yet.** When wiring, add a unique index on `(workspace_id, source, reference)` for imported bookings.
- Test samples are hand-written. Real anonymised .eml files per OTA are needed (`tests/ota-emails/real/`) before auto-import.
- OTA data limits:
  - Booking.com stopped sharing guest phone numbers with connected systems on 28 Sep 2026.
  - Airbnb gives no guest email.
  - Agoda and Booking.com emails are relay addresses.
- **Proposed, not decided:**
  - iCal feeds (dates only), then Channex white-label (~$130/mo + per-hotel) at ~30 paying hosts.
  - Direct OTA APIs need connectivity-partner approval.
  - Google Sheets import was advised against.

## 8. Upsell / Studio guest portal (PR 7 merged 16 Dec; prototype in `studio/`, built to `dashboard/studio.html`)

The prototype state is one JSON document (`AppState`, see `studio/src/types.ts`) in localStorage (`mehmaaan-studio-v1`).
**Proposed DB shape** when wiring:

- `portals`:
  - Columns: id, workspace_id, property_id, name, theme jsonb, published_version, published_at, draft jsonb.
  - Hosts edit the **draft**. **Publish** copies the draft to a published snapshot (`portal_versions`) that guests read.
  - The page/component tree is naturally JSON: keep it as jsonb (pages → blocks with type, layout 0–2, content, design, visibility rules). Validate it in the RPC.
  - Header and footer are single blocks on the portal (`header`, `footer`), shared by every page, not stored per page. The header's layout is `theme.header` (solid / transparent / minimal).
  - Saved colours (16 Dec): a host's colour palette is shared by every colour field and every property. Store it per workspace (e.g. `workspaces.saved_colors text[]`, max 24 hex values); the prototype keeps it in localStorage `mehmaaan-studio-colors`.
  - Phone/desktop layouts (16 Dec): `portal.layoutSync` (unset = synced). When the host turns sync off, each block may carry `layoutDesktop` (0–2) beside `layout` (phone), and `theme.headerDesktop` beside `theme.header`. The renderer picks by device; turning sync back on keeps one device's layouts and drops the desktop fields. These live inside the portal JSON (no extra columns); the public page payload must include them so desktop guests see the desktop layout.
  - Pages are never deleted (16 Dec): `page.disabled = true` hides a page from guests (nav, breadcrumbs, quick-nav shortcuts and links to it skip it) and drops it from the bottom bar. Keep a `disabled boolean default false` on portal pages; the public payload can omit disabled pages, and RPCs must refuse requests from components on them.
  - Theme presets (16 Dec): 10 built-in presets are frontend constants; `theme.preset` stores the key (or 'custom'). No table needed.
  - Picking a theme preset clears every component colour (design.bg/text/head/sub/icon) so the preset applies cleanly.
  - Request lifecycle (16 Dec): status New → (Quoted → guest accepts) → Confirmed → Completed; Declined (host, with reason) and Cancelled (guest, only while New/Quoted) also close it. Kinds now also include 'Partner' and 'Stay'. Extra columns on guest_requests: `note text` (host message shown to the guest), `paid boolean default false`, `method text` ('UPI' | 'Card' | 'Cash' | 'checkout'), and an event log (prefer a `request_events(request_id, at, text)` table over a JSON array). Revenue = Confirmed + Completed; collected = paid. Guest payments go through the hotel's gateway (Razorpay planned); "Pay at checkout" only sets method='checkout' and the host marks it paid at the desk. Instant room upgrades are inserted as Confirmed.
  - Local partners (16 Dec): new component `partners`; items carry tag (category), extra (distance), offer, code, phone, url, price/unit and link ('request' = guest can reserve through the hotel). Reservations are guest_requests with kind 'Partner'. Partner contact details are public on the portal; offer codes are not secret.
  - Feedback is closed when the host marks it read (status Completed). High ratings (4–5) show a Google review link to the guest.
  - Requests only (16 Dec, user decision): nothing a guest submits is ever confirmed automatically, because partner/restaurant/vehicle availability can't be trusted to stay up to date. Every submission is inserted as status 'New' ("request raised"); only the host moves it to Confirmed. The old instant room-upgrade option is removed. Guests are told "We'll notify you once your request is confirmed, or contact reception".
  - Availability (16 Dec): hosts switch things off from a phone-friendly Availability page. Storage: `available` on menu items and on component items (matched by type + item title across pages), `paused boolean` and `finished text` on buffet sessions, and a component's `content.btn = 'off'` (+ note) to pause all its requests. The request RPC must reject items that are unavailable, paused sessions and components with btn ≠ 'on'. Consider a nightly "turn everything back on" job later (not built).
  - Brand portals and properties (16 Dec, user decision): portals are named around the host's brand (`portals.label`, e.g. "Palm Stays · Resort"), not a property. A workspace has `brand`; each property row has `portal_id` (many properties → one portal; different properties can use different templates/portals). At render time the portal is filled with the guest's property (name, location/{city}, phone); `{property}` and `{city}` placeholders in content are replaced per property. guest_requests carry the property (property_id in the DB).
  - Component review (17 Dec, user decisions), all inside the portal JSON unless noted:
    - Header: `content.brandMode` = logo | name | both, `content.align` = left | center, `content.sticky` (default true; false = scrolls away). The name defaults to the workspace **brand**, not the property (`{property}` still works in the name field). The WhatsApp button uses the real WhatsApp mark.
    - Footer: layouts reordered to Two columns (0, default) / Centred / Compact; `content.social` = { instagram, facebook, youtube, x, google } links (empty = hidden) and `show.socialNames`. "Powered by Mehmaaan" is always rendered and cannot be switched off (the old `show.credit` flag is dropped); enforce it in the public renderer, not just the editor.
    - Promo banner: now a list of slides in `content.items` (title, tag = eyebrow, desc, image, extra = button text, link, available); `show.auto` slides them sideways. Templates place it right under the hero on Home.
    - Booking summary shows no booking ID, no checked-in status and no meal plan to guests.
    - Buffet is information only (timings, place, adult/child price, "included with" plans). No table requests from the portal, so buffet guest_requests are no longer created (the `Buffet` request kind can stay for old rows).
    - Room upgrade items carry `images` (extra photos, up to 8 after the main one). Store them as portal_media ids like other images.
    - Every bookable component has `content.btnText` (host's own button label; empty = default such as Book, Upgrade, Rent, Request fare, ADD).
    - Own trip: maps use the Google Maps embed URL (`maps.google.com/maps?...&output=embed`, no API key) and a directions link; "Use my current location" uses the browser's geolocation and sends lat,lng as text. guest_requests gets `route text[2]` (pickup, drop) so the host can open the route. Place autocomplete needs a Google Places API key (server-side proxy, billed): **Open**, not built.
    - Partner referrals: when a guest reserves a partner through the portal they get a referral code (`<brand initials>-<4 digits>`, e.g. PS-2318) to show at the partner; that is how the partner knows which hotel sent them. Partner offers are presented as "book with us to get the offer". Items carry `commission` (% the partner pays the hotel, private to the host). guest_requests gets `ref text unique` and `commission numeric`; later a `partner_referrals` view (ref, partner, guest, amount, commission, settled) for monthly settlement. Commission must never be in the public portal payload.
  - After-stay components (17 Dec): `thanks` (thank-you note), `rebook` (book again with a direct-booking offer) and `explore` (sister properties as items: title, tag = location, desc, image). Both rebook and explore raise guest_requests with kind **'Stay'** (dates, adults/children, property name, offer in detail; amount 0). The host replies with availability and rate; nothing is booked automatically. Later, `explore` items could be generated from the workspace's properties (needs a property photo and short description on `properties`).
  - WhatsApp (17 Dec): a floating button at the bottom right of every portal page, switched on with the header's `show.whatsapp`; it is no longer in the header bar.
  - Property ↔ portal assignment moved from Studio home into the builder (Properties menu in the toolbar). Same data: `properties.portal_id`.
  - Action buttons per block: `content.btn` = `on | off | hidden` (+ `btnNote`). Enforce it server-side too: the request RPC must reject a request from a block whose buttons are `off` or `hidden`, not just trust the UI.
- `portal_media`: images (see §5a) and uploaded icons, referenced by id from the JSON.
- Dining is shared by Buffet and Food menu components and needs real tables (prices, availability and orders depend on it):
  - `buffet_sessions`: name, meal, days, start/end, location, mode included/paid, eligible plans, adult/child price, reservation, capacity.
  - `menu_categories` and `menu_items`: name, price, veg, prep minutes, max qty, available, image, add-ons.
  - `ordering_settings`: open/close, in-room, pickup, min order, instructions.
- `guest_requests`: every booking or request a guest makes from the portal.
  - Columns: id, workspace_id, portal_id, booking_id, guest name/room, kind (Experience, Transport, Room upgrade, Assistance, Food order, Buffet, Service, Feedback), title, detail, amount, status, quote flag, created_at.
  - Statuses: `New → Confirmed | Declined`. Fare-quote requests go `New → Quoted (host sends fare) → Confirmed | Declined (guest answers)`.
  - Index `(workspace_id, status, created_at desc)`.
  - Guests read and write only through RPCs keyed by the check-in code. The host confirms or declines (or sends a fare) from Studio > Requests.
- Guest access:
  - The portal opens on the **same link** as check-in (`checkin_code`).
  - Guest name, room, dates, stage and checked-in flag come from the booking.
  - Visibility rules use **timing** (always, before arrival, during stay, after checkout; "before checkout" was removed on 16 Dec) and **booking condition** (breakfast included / not, upgrade available, service enabled, checked in).
  - Room number, meal plan and upgrade eligibility are **not in the bookings schema yet**. Add `room`, `room_type`, `meal_plan` (Room only / B&B / Half / Full board) to bookings or booking_guests.
- Transport (16 Dec), three separate components:
  1. Fixed transfers: the host sets A→B and the price. The guest picks a direction or both ways, date/time, guests, and a flight/train number.
  2. Guest's own trip: the stay is prefilled as pickup or drop. It is a fare request, and the host sends the fare.
  3. Rentals (scooter / bike / car): priced per day, with a requirement such as a licence.
- Guest navigation: at most 5 pages in the bottom bar.
- Payments: currently "added to room bill". Online payment (Razorpay) is **Open**.

## 9. Messaging and notifications

- Channels: WhatsApp, SMS, email (and in-app for host notifications). Providers are **Open**.
- Host notifications are user-defined rules (`notification_rules`). They need a scheduler (pg_cron or a Vercel cron) and a
  sender worker that records delivery.
- Check-in link sending supports now or scheduled (`link_scheduled_at`). **Open:** the worker that sends scheduled links.
- Request-changes messages are written by the host (no fixed template). Templates can be deleted, not duplicated.

## 10. Performance and cost notes

- Keep list queries workspace-scoped and index-backed: arrival and status lists, guests by phone key.
- Paginate with keyset (`(arrival, id)` or `(created_at, id)`), not offset, for Bookings, Guests and Requests.
- Prefer RPCs for multi-step writes (check-in submit, booking actions, publish portal) so they are atomic and RLS-safe.
- Keep jsonb blobs bounded (existing checks: answers/extra < 32 KB, export filters < 4 KB). Add a similar cap on the portal draft (e.g. < 512 KB) and keep images out of it (store references only).
- Images are encoded client-side (§5a) to stay off paid image transformation.
- Run `supabase/tests/db_tests.sql` and the Supabase advisors (security + performance) before going live.

## 11. Reconciliation addendum — 22 Dec 2026

This section supersedes conflicting provider/branch statements above; the earlier
sections remain the historical record and preserve product decisions.

**Decided by owner:** Supabase Free for PostgreSQL/Auth, Google OAuth through
Supabase Auth, Cloudflare R2 for private application files and independent backups,
Resend for transactional email, and existing Vercel hosting subject to verification.
WhatsApp and Razorpay are deferred. The old Supabase Storage decision is superseded
for new private-file operations; retain existing objects/policies only during an
explicitly planned, verified migration. R2 cutover and cleanup are NOT implemented.
The earlier Pro-at-launch expectation is not assumed under this updated decision.

**Retained:** workspaces/workspace_members tenancy, workspace-level numbering,
Asia/Kolkata defaults, booking state machine, document retention, CRM, Studio and
property-to-portal relationships. No organisations model or duplicate assignment
tables are approved. Preserve the current frontend design.

**Verified in repository, not deployment:** current remote is
hellomehmaaan/Mehmaaan. GitHub default is import-from-vercel, which now contains
Phase 1 via PR #13. Phase 1 behaviour is the form reference. Main contains the SQL,
backend decisions, dashboard and Studio work; main's production role is documented
but must be checked in Vercel. Historical project ownership/plan/deployment claims
above are unverified in this session. No migration is assumed applied merely
because it appears in this repository or was previously marked Built.

**Required:** immutable published form versions referenced by submissions. This
changes mutable form behaviour; pinning/backfill/correction details are proposed
in BACKEND_RECONCILIATION.md and require reconciliation with actual project data.
All database changes must be new forward-only migrations after project inventory;
do not edit or recreate potentially applied migrations or infrastructure.

**Blocked:** live Supabase project/ownership/schema/migration inventory and
non-production database baseline tests. No database test result has been asserted.
See [the reconciliation audit](BACKEND_RECONCILIATION.md) for concrete model gaps,
RPC/storage changes, open product conflicts and staged verification gates.

### 11a. Implementation foundation — 23 Dec 2026

New backend work is isolated on feat/phase2-backend-foundation, based on current
main e2e6e4f. The email outbox forward migration is authored and locally tested in
a disposable PostgreSQL engine, NOT applied to Supabase. Delivery is opt-in and
not wired to booking/auth events. Freeze each message payload and use a stable
provider idempotency key; ambiguous sends stop for review before the provider's
24-hour deduplication window ends. Job activation requires the verified project,
non-production baseline, verified sender, recipient authorization and scheduler.
These implementation choices do not change the booking state machine or frontend.
See PHASE2_STATUS.md for passed versus unrun tests and the full remaining checklist.

### 11b. Confirmed project region — 24 Dec 2026

**Decided by owner:** keep the existing project in Ireland (`eu-west-1`). This
supersedes the historical Mumbai region assumption for this project; do not
recreate or move it to Mumbai.

**Observed in the signed-in Supabase dashboard:** project `rynygvjgbjmirakbbycl`,
"hellomehmaaan's Project", organization hellomehmaaan, Free plan, Nano compute.
GitHub repository hellomehmaaan/Mehmaaan is already connected, working directory
`.`; automatic production deployment is off. The dashboard shows no recorded
migrations and zero public-schema tables. These observations do not establish
that other schemas or providers contain no data.

This project differs from historical project `bvonmqvvvtwsybcznhmr`. Its intended
application environment (staging/testing versus production) is still unconfirmed;
the dashboard's default main/PRODUCTION label alone is not authorization to run
fixture tests. No schema, deployment settings, region or data were changed during
this inspection. Obtain the environment designation before running database tests.

### 11c. Form/version and role implementation — 24 Dec 2026

Forward migrations 20261224100000_form_versions and 20261224110000_auth_roles
implement the source-level model described in PHASE2_STATUS.md. No live SQL is
applied. Preserve workspaces/workspace_members and properties.form_id; new default
and all-properties settings do not require an assignment junction table.

Implementation decisions: pin the published version/effective house rules when a
valid guest first opens check-in; refuse property changes once a booking is pinned;
validate submissions/corrections against that snapshot. Mark legacy submissions
without historical provenance rather than inventing their original versions.
Retain published forms and publisher references; archival/anonymization needs a
separate reviewed workflow. Owner/manager manage configuration, frontdesk manages
bookings, and viewers cannot perform host mutations. Supabase browser Auth helpers
exist, but frontend/session/store integration and live provider checks are pending.

The unchanged original 61-observation suite now passes in disposable PostgreSQL
before and after these migrations with emulated Supabase Auth/Storage schemas.
This does not replace real non-production Supabase validation or authorize tests
against the Ireland project's production branch. The Ireland decision is unchanged.

### 11d. Phase 3 access reconciliation — 24 Dec 2026

New requirements supersede the earlier “No Team tab for now” restriction and
single-workspace onboarding assumption. The existing workspace model remains.
Internal `manager` means Administrator, preserving existing owner/manager authority.
New `property_manager` and `staff` roles supplement existing `frontdesk` and `viewer`.
Only Owner/Administrator have automatic workspace-wide property access. All other
roles require explicit `member_properties` entries; Viewer remains read-only.
Property Manager can update assigned property details; Staff/Front desk can manage
assigned bookings. Workspace form configuration and destructive booking deletion
remain Owner/Administrator operations. Form read access follows resolved assigned
properties. Booking rows, guests, history, email metadata and transitional document
reads follow the same property boundary. Brand writes are administrative.

**Breaking cutover impact:** existing Front desk/Viewer members will lose property
access until explicitly assigned. No blanket migration grants everyone every
property. Inventory and assign existing members in staging before approving a
production cutover. This change has not been applied to either live project.

`workspace_create` adds verified-email onboarding for multiple workspaces with a
caller UUID bound to the creation payload for safe retries (20 self-created
workspaces/account initial guard). Legacy `create_workspace` stays compatible.
Team invitations expire after seven days, store only SHA-256 token digests and
require the intended verified Auth email at acceptance. Pending invitations stop
working after inviter removal/demotion. Administrators cannot grant Administrator
or change/remove Owners/Administrators. Owners use a separate transfer request,
accepted by the named existing verified member within 24 hours; the previous owner
becomes Administrator. Existing multiple-owner anomalies are blocked from transfer
until explicitly reconciled. Membership/assignment/invitation/transfer operations
serialize per workspace and write append-only workspace audit entries. Invitations
are currently privately shared links; automatic invitation email delivery is pending.

The account web flow uses a request-specific Supabase SSR client behind Vercel API
handlers. Access/refresh/PKCE cookies are HttpOnly, Secure in HTTPS deployments,
SameSite=Lax, root path; mutation requests require an exact configured Origin and
JSON content type. Session responses omit all tokens and are private/no-store.
The browser never holds Supabase account sessions in localStorage. The earlier
browser helper is public-only/nonpersistent and is not the account transport.
Each deployment must configure its own exact APP_URL and approved Supabase redirect
URLs; no request Host header or user-provided redirect can choose the callback.

The new `/account`, `/workspaces`, `/join` area uses server data and verified
identity. The existing `/app` area remains a labelled local demo until its store is
replaced without losing workflows. It is not an authenticated backend dashboard.
Do not claim full Phase 3 or begin Phase 4/5 production workflows on this basis.

Verified staging project: `yodcmtplejfokvtcpcfw` (Mehmaaan Staging), healthy Nano,
Free organization, West EU (Ireland), no migrations at initial inspection. Its
provider's default branch label says Production, but the separate project was
created expressly for staging; production remains `rynygvjgbjmirakbbycl`.


### 11e. Actual staging deployment and verification — 24 Dec 2026

After explicit staging-only approval, all original four plus four forward migrations
were applied to Ireland staging yodcmtplejfokvtcpcfw. The original 61-observation
suite passed before and after; the new 27-observation suite passed on live Supabase.
Independent counts verified fixture rollback, all public tables have RLS, legacy
RPC client grants are absent, and all eight recorded migration source hashes equal
the repository. See STAGING_VERIFICATION_2026-12-24.md for exact evidence/limits.
The original SQL sources remain unchanged. Future changes must be new migrations.
Production rynygvjgbjmirakbbycl remains untouched.

Supabase's SQL editor was the available authenticated execution route. Its fallback
wrapper uses transactions, refuses unexpected schema/history, protects the ledger
with RLS/revoked grants and records exact source in schema_migrations. This is an
explicit deployment fallback, not a claim that CLI/MCP executed the migration.

The actual staging Auth configuration has Email + confirmation enabled and Google
disabled, with localhost:3000 as Site URL and zero allowed redirects. Provider
configuration is still a release gate. Do not claim real application sign-in works
from SQL fixture identities. The new server-data UI supports own-profile updates,
workspace contacts and property creation/details through the user's session and
existing RLS. It does not modify form assignments or booking/status semantics.


Account UI follow-up: background identity polling does not remount editors or
replace identical access snapshots. Confirmed role/membership/session changes
still invalidate access; server operations always verify the user. Transient Auth
provider failures produce unavailable responses rather than false logout results.
Confirmed logout clears cached identity and invalidates in-flight lookups. Workspace
loads discard results for a different selected workspace.

Invitation context can survive email/password/OAuth sign-in in a separate HttpOnly,
Secure-on-HTTPS, SameSite=Lax cookie, expiring after seven days and cleared after
acceptance. It is never returned by GET APIs or stored in localStorage. The pending
cookie does not grant membership: acceptance still uses the existing verified-email,
expiry, revocation, role and workspace checks. No new database migration was needed.
