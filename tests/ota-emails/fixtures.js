// Sample OTA emails for tests. These are written by hand to match the layouts we know
// of; they are NOT real emails. Add real (anonymised) samples as .eml files in
// tests/ota-emails/real/ to test against the exact current formats.
const GMAIL_DKIM = (d) => `mx.google.com; dkim=pass header.i=@${d} header.s=s1 header.b=abc; spf=pass smtp.mailfrom=bounces.${d}; dmarc=pass header.from=${d}`;

export const cases = [
  {
    name: "Airbnb confirmed, no year in dates, crosses New Year",
    email: {
      from: "Airbnb <automated@airbnb.com>",
      subject: "Reservation confirmed - Priya Sharma arrives Jan 2",
      date: "2025-12-20T10:00:00Z",
      authResults: GMAIL_DKIM("airbnb.com"),
      text: `New booking confirmed! Priya arrives Jan 2.
Send a message to confirm check-in details or welcome Priya.
Priya Sharma
Identity verified · 4 reviews
Mumbai, India
Check-in
Fri, Jan 2
2:00 PM
Checkout
Sun, Jan 4
11:00 AM
Guests
2 adults, 1 child
Confirmation code
HMQ2W8E4RT
Guest paid
₹6,000.00 x 2 nights ₹12,000.00
Total (INR) ₹13,560.00
Host payout
You earn ₹11,800.00`,
    },
    expect: { status: "ok", kind: "confirmed", source: "Airbnb", reference: "HMQ2W8E4RT", lead_name: "Priya Sharma", arrival: "2026-01-02", departure: "2026-01-04", guests_count: 3, amount: 13560, payout: 11800, currency: "INR", lead_phone: "" },
  },
  {
    name: "Airbnb cancellation",
    email: {
      from: "Airbnb <automated@airbnb.com>",
      subject: "Canceled: Reservation HMQ2W8E4RT for Jan 2 – 4, 2026",
      date: "2025-12-24T10:00:00Z",
      authResults: GMAIL_DKIM("airbnb.com"),
      text: "Priya Sharma canceled their reservation HMQ2W8E4RT. Your calendar has been updated.",
    },
    expect: { status: "ok", kind: "cancelled", reference: "HMQ2W8E4RT", arrival: "2026-01-02", departure: "2026-01-04" },
  },
  {
    name: "Airbnb booking request is not imported",
    email: { from: "Airbnb <automated@airbnb.com>", subject: "Reservation request: Amit wants to stay Feb 3 – 6", authResults: GMAIL_DKIM("airbnb.com"), text: "Respond to Amit's request within 24 hours." },
    expect: { status: "ignored" },
  },
  {
    name: "Airbnb guest message is not imported",
    email: { from: "Airbnb <express@airbnb.com>", subject: "RE: Reservation at Hill View Cottage for 2 – 4 January 2026", authResults: GMAIL_DKIM("airbnb.com"), text: "Priya: Hi! Can we check in early?" },
    expect: { status: "ignored" },
  },
  {
    name: "Booking.com new booking (HTML table, phone present)",
    email: {
      from: "Booking.com <noreply@booking.com>",
      subject: "Booking.com - New booking! (5123456789, Saturday, 14 February 2026)",
      date: "2026-01-10T08:00:00Z",
      authResults: GMAIL_DKIM("booking.com"),
      html: `<html><body><table>
<tr><td>Booking number:</td><td>5123456789</td></tr>
<tr><td>Guest name:</td><td>Rahul Verma</td></tr>
<tr><td>Check-in:</td><td>Saturday, 14 February 2026</td></tr>
<tr><td>Check-out:</td><td>Monday, 16 February 2026</td></tr>
<tr><td>Number of guests:</td><td>2 adults</td></tr>
<tr><td>Total price:</td><td>INR&nbsp;9,800</td></tr>
<tr><td>Phone:</td><td>+91 98765 43210</td></tr>
<tr><td>Email:</td><td>rverma.123456@guest.booking.com</td></tr>
<tr><td>Property:</td><td>Hill View Cottage</td></tr>
</table><p>Some extra text so the plain body is longer than two hundred characters. Some extra text so the plain body is longer than two hundred characters.</p></body></html>`,
    },
    expect: { status: "ok", kind: "confirmed", source: "Booking.com", reference: "5123456789", lead_name: "Rahul Verma", arrival: "2026-02-14", departure: "2026-02-16", guests_count: 2, amount: 9800, currency: "INR", lead_phone: "+919876543210", lead_email: "rverma.123456@guest.booking.com", email_is_relay: true, property_hint: "Hill View Cottage" },
  },
  {
    name: "Booking.com cancellation from subject only",
    email: { from: "noreply@booking.com", subject: "Booking.com - Cancelled booking! (5123456789, Saturday, 14 February 2026)", date: "2026-01-12T08:00:00Z", authResults: GMAIL_DKIM("booking.com"), text: "A booking has been cancelled. View the booking in the extranet." },
    expect: { status: "ok", kind: "cancelled", reference: "5123456789", arrival: "2026-02-14" },
  },
  {
    name: "Booking.com without guest details goes to review",
    email: { from: "noreply@booking.com", subject: "Booking.com - New booking! (5123450000, Friday, 6 March 2026)", date: "2026-02-01T08:00:00Z", authResults: GMAIL_DKIM("booking.com"), text: "You have a new booking. For guest details, open the reservation in the extranet." },
    expect: { status: "needs_review", kind: "confirmed", reference: "5123450000", arrival: "2026-03-06", missing: ["lead_name", "departure"] },
  },
  {
    name: "Agoda confirmed with first/last name fields",
    email: {
      from: "Agoda <no-reply@agoda.com>",
      subject: "Agoda Booking ID 1234567890 - CONFIRMED",
      date: "2026-03-01T05:00:00Z",
      authResults: GMAIL_DKIM("agoda.com"),
      text: `PREPAID
Booking ID 1234567890
Customer First Name: Sneha
Customer Last Name: Iyer
Country of Residence: India
Check-in: 20-Mar-2026
Check-out: 23-Mar-2026
Room Type: Deluxe Double
No. of Adult: 2
No. of Children: 1
Net rate (incl. taxes & fees) INR 14,250.00
Email: sneha.iyer.xyz@agoda-messaging.com`,
    },
    expect: { status: "ok", kind: "confirmed", source: "Agoda", reference: "1234567890", lead_name: "Sneha Iyer", arrival: "2026-03-20", departure: "2026-03-23", guests_count: 3, payout: 14250, email_is_relay: true },
  },
  {
    name: "Goibibo voucher via MMT systems, DD/MM/YYYY dates",
    email: {
      from: "Goibibo Hotels <noreply@go-mmt.com>",
      subject: "Confirmed booking at Hill View Cottage | Booking ID NH7123456789012",
      date: "2026-04-01T05:00:00Z",
      authResults: GMAIL_DKIM("go-mmt.com"),
      text: `Goibibo booking voucher
Booking ID: NH7123456789012
Guest Name: Mr. Karan Mehta
Check-in Date: 10/04/2026
Check-out Date: 12/04/2026
Adults: 2
Children: 0
Mobile: 98xxxxxx21
Payable to Hotel: Rs. 7,400`,
    },
    expect: { status: "ok", kind: "confirmed", source: "Goibibo", reference: "NH7123456789012", lead_name: "Karan Mehta", arrival: "2026-04-10", departure: "2026-04-12", guests_count: 2, payout: 7400, lead_phone: "" },
  },
  {
    name: "Host forwarded an Airbnb email by hand (Gmail Forward button)",
    email: {
      from: "Host Person <host.person@gmail.com>",
      subject: "Fwd: Reservation confirmed - Neha Rao arrives Mar 5",
      date: "2026-02-20T12:00:00Z",
      authResults: GMAIL_DKIM("gmail.com"),
      text: `---------- Forwarded message ---------
From: Airbnb <automated@airbnb.com>
Date: Thu, 19 Feb 2026 at 18:40
Subject: Reservation confirmed - Neha Rao arrives Mar 5
To: <host.person@gmail.com>

New booking confirmed! Neha arrives Mar 5.
Check-in
Thu, Mar 5
Checkout
Sat, Mar 7
Guests
1 adult
Confirmation code
HMZZ12AB34`,
    },
    expect: { status: "needs_review", kind: "confirmed", reference: "HMZZ12AB34", lead_name: "Neha Rao", arrival: "2026-03-05", departure: "2026-03-07", guests_count: 1, manually_forwarded: true },
  },
  {
    name: "Spoofed Airbnb email (DKIM fails) goes to review",
    email: { from: "Airbnb <automated@airbnb.com>", subject: "Reservation confirmed - Fake Guest arrives Mar 5", date: "2026-02-20T12:00:00Z", authResults: "mx.google.com; dkim=fail header.i=@airbnb.com; spf=softfail", text: "Check-in\nThu, Mar 5\nCheckout\nSat, Mar 7\nGuests\n2 guests\nConfirmation code\nHMAAAA1111" },
    expect: { status: "needs_review", sender_verified: false },
  },
  {
    name: "Unrelated email is ignored",
    email: { from: "Newsletter <news@example.com>", subject: "Big sale", text: "Buy now" },
    expect: { status: "ignored" },
  },
  {
    name: "Gmail forwarding confirmation code",
    email: {
      from: "Gmail Team <forwarding-noreply@google.com>",
      subject: "(#123456789) Gmail Forwarding Confirmation - Receive Mail from host.person@gmail.com",
      text: "host.person@gmail.com has requested to automatically forward mail to your email address hellomehmaaan+k7f3q2ab@gmail.com.\nConfirmation code: 123456789\nTo allow host.person@gmail.com to automatically forward mail to your address, please click the link below to confirm the request:",
    },
    expect: { status: "forwarding_code", code: "123456789", requester: "host.person@gmail.com" },
  },
];
