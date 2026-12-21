# Importing OTA bookings from forwarded emails

Hosts set up Gmail (or Outlook) to auto-forward OTA booking emails to their own Mehmaaan address. Mehmaaan reads each email and creates or updates the booking.

```
OTA ──email──▶ host's inbox ──auto-forward filter──▶ hellomehmaaan+<token>@gmail.com
                                                           │  Apps Script, every 5 min
                                                           ▼
                                             POST /api/inbound-email (shared secret)
                                                           │  parse + verify sender
                                                           ▼
                                        booking draft for the workspace that owns <token>
```

## 1. Where OTA emails come from

Only these sender domains are accepted (`api/_lib/ota-email.js`, `OTAS`). Everything else is ignored and trashed.

| OTA | Sender domain(s) | Typical sender | Booking ID looks like |
|---|---|---|---|
| Airbnb | airbnb.com | automated@airbnb.com (bookings), express@airbnb.com (guest messages) | HM + 8 characters, e.g. HMQ2W8E4RT |
| Booking.com | booking.com | noreply@booking.com | 10 digits, e.g. 5123456789 |
| Agoda | agoda.com | no-reply@agoda.com | 9–11 digits |
| MakeMyTrip | makemytrip.com, go-mmt.com, ingommt.com | varies (InGoMMT) | NH + digits, e.g. NH7123456789012 |
| Goibibo | goibibo.com (and MMT domains when the email says Goibibo) | varies (InGoMMT) | NH + digits |

The exact addresses and layouts are not published by the OTAs and change over time. The table is the best public information; it must be checked against real emails (see section 6).

## 2. Subjects and what we do with each

| Email | Example subject | Action |
|---|---|---|
| Confirmed | Airbnb: `Reservation confirmed - Priya Sharma arrives Jan 2` · Booking.com: `Booking.com - New booking! (5123456789, Saturday, 14 February 2026)` · Agoda: `Agoda Booking ID 1234567890 - CONFIRMED` | Create booking |
| Changed | contains modified / altered / amended / changed | Update booking with the same OTA ID |
| Cancelled | `Canceled: Reservation HM… for Jan 2 – 4, 2026` · `Booking.com - Cancelled booking! (…)` | Cancel booking with the same OTA ID |
| Request / inquiry | `Reservation request: …`, `Inquiry …` | Ignore (not confirmed yet) |
| Anything else | guest messages, reviews, payouts, marketing | Ignore and trash |

We do not rely on subjects alone. The email is classified by subject and first lines, then fields are read by their labels (Check-in, Guest name, Booking number, …) in either `Label: value` or table layout.

## 3. What is read

Booking ID, guest name, check-in, check-out, guests (adults/children), guest total and host payout (kept apart), currency, phone, email (relay addresses flagged), property name.

Contact details are often missing:
- **Airbnb**: no guest email; phone usually not in the email.
- **Booking.com**: since 28 Sep 2026 Booking.com no longer passes guest phone numbers to connected systems; emails may only carry the booking number and dates with a link to the extranet. Guest email, when present, is a relay (`@guest.booking.com`).
- **Agoda**: relay email (`@agoda-messaging.com`).
- **MMT / Goibibo**: phone often masked (`98xxxxxx21`).

So the check-in link will often need to go out by the OTA's own chat or the relay email, and the check-in form collects the real phone number.

## 4. Never wrong silently

Each email gets one of these results:

- `ok`: sender proven (DKIM pass for the OTA domain) and booking ID, name, both dates found.
- `needs_review`: something is missing or the sender can't be proven (spoof, or the host hit "Forward" by hand). The host sees it as a draft and confirms it.
- `ignored`: not a booking email.
- `forwarding_code`: Gmail's forwarding confirmation (see below).

Other safeguards: dates without a year are given the year closest to the email's date (handles Dec→Jan), check-out must be after check-in, stays over 90 nights are flagged, duplicates are matched on source + OTA booking ID (a second email updates, never duplicates).

## 5. Host setup (Gmail)

1. In Mehmaaan, Workspace > Integrations shows the host's address, e.g. `hellomehmaaan+k7f3q2ab@gmail.com` (the token is random per workspace).
2. Gmail > Settings > Forwarding and POP/IMAP > Add a forwarding address > paste it.
3. Gmail sends a confirmation code to that address. Mehmaaan catches it and shows the code on the Integrations screen; the host types it into Gmail. (Leave "Forward a copy of incoming mail" off.)
4. Create a filter: **From** `airbnb.com OR booking.com OR agoda.com OR makemytrip.com OR go-mmt.com OR goibibo.com` → Forward to the Mehmaaan address. Filters only act on new mail; past bookings need adding by hand or a manual forward.

Outlook.com: Settings > Mail > Rules > Forward to. Microsoft 365 business accounts often block forwarding outside the company by default; the admin must allow it.

## 6. Pilot plan

1. Create the Gmail account and add `scripts/ota-inbox.gs` (instructions in the file). Set `INBOUND_EMAIL_SECRET` in Vercel.
2. Collect 2–3 real emails per OTA (confirmed, changed, cancelled). Remove the guest's details, save as `.eml` in `tests/ota-emails/real/`, run `npm run test:ota`, adjust labels in `ota-email.js` until all pass.
3. Run with 2–3 hosts for two weeks with every import set to `needs_review`, compare with their extranet, then switch `ok` imports to automatic.

## 7. Privacy

- Mehmaaan is the host's data processor under India's DPDP Act; the host is the fiduciary. Say so in the data policy and terms, and list "booking emails forwarded by you" as a data source.
- Process only allow-listed OTA senders. Anything else is trashed unread by the script; bodies are never logged.
- Keep raw OTA emails 7 days (to re-check a parse), then delete. Keep only the parsed fields.
- Use guest contact details only for that stay (check-in link, stay messages). Airbnb's and Booking.com's terms forbid using guest details for marketing.
- The forwarding inbox: separate Google account, 2-step verification, no human reading it day to day, shared secret between script and API.
- Later (paid tier): move from Gmail to our own inbound domain (e.g. `<token>@in.mehmaaan.in` via Amazon SES or Postmark). The parser takes raw `.eml`, so only the transport changes.
