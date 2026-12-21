// Reads OTA booking emails (Airbnb, Booking.com, Agoda, MakeMyTrip, Goibibo) that a host
// forwards to Mehmaaan, and turns them into a booking draft.
//
// Rule of thumb: never guess silently. Every result says which fields were found, which
// are missing, and whether the email provably came from the OTA. Anything doubtful is
// returned as "needs_review" so the host confirms it instead of getting a wrong booking.

// ---------------------------------------------------------------------------
// OTA registry. Sender domains are the only way an email is accepted as an OTA email.
// ---------------------------------------------------------------------------

export const OTAS = [
  {
    id: "airbnb",
    source: "Airbnb",
    domains: ["airbnb.com"],
    // Airbnb confirmation codes: "HM" + 8 letters/digits, e.g. HMABCD1234.
    refPatterns: [/\b(HM[A-Z0-9]{8})\b/],
    refLabels: ["confirmation code", "reservation code"],
  },
  {
    id: "booking",
    source: "Booking.com",
    domains: ["booking.com"],
    // Booking.com reservation numbers are 10 digits (older ones 9).
    refPatterns: [/\b(\d{9,10})\b/],
    refLabels: ["booking number", "reservation number", "booking id", "confirmation number"],
  },
  {
    id: "agoda",
    source: "Agoda",
    domains: ["agoda.com"],
    refPatterns: [/\b(\d{8,11})\b/],
    refLabels: ["booking id", "agoda booking id", "booking reference", "booking no"],
  },
  {
    id: "goibibo",
    source: "Goibibo",
    domains: ["goibibo.com"],
    refPatterns: [/\b([A-Z]{2,4}\d{8,14})\b/],
    refLabels: ["booking id", "goibibo booking id", "booking reference", "voucher no", "voucher number"],
  },
  {
    id: "makemytrip",
    source: "MakeMyTrip",
    domains: ["makemytrip.com", "go-mmt.com", "ingommt.com", "mmt.com"],
    // MakeMyTrip hotel booking IDs usually start with NH, e.g. NH7012345678901.
    refPatterns: [/\b(NH\d{8,16})\b/, /\b([A-Z]{2,4}\d{8,14})\b/],
    refLabels: ["booking id", "mmt booking id", "booking reference", "voucher no", "voucher number"],
  },
];

const GOOGLE_FORWARDING = "forwarding-noreply@google.com";

// ---------------------------------------------------------------------------
// Text helpers
// ---------------------------------------------------------------------------

const ENTITIES = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", rsquo: "’", lsquo: "‘", ndash: "–", mdash: "—", middot: "·", bull: "•", rarr: "→", hellip: "…", rupee: "₹", euro: "€", pound: "£", zwnj: "", zwj: "" };

export function htmlToText(html) {
  if (!html) return "";
  return String(html)
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(style|script|head|title)[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|tr|li|h[1-6]|table|section|td|th)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => (n.toLowerCase() in ENTITIES ? ENTITIES[n.toLowerCase()] : m));
}

export function normalizeText(text) {
  return String(text || "")
    .replace(/\r\n?/g, "\n")
    .replace(/[   \t]/g, " ")
    .replace(/[​-‍﻿]/g, "")
    .split("\n")
    .map((l) => l.replace(/^[>\s]+/, "").replace(/\s+/g, " ").trim()) // also strips "> " quote marks
    .filter((l, i, arr) => l !== "" || (i > 0 && arr[i - 1] !== ""))
    .join("\n")
    .trim();
}

function emailOf(from) {
  const m = String(from || "").match(/<([^>]+)>/) || String(from || "").match(/([^\s<>"]+@[^\s<>"]+)/);
  return m ? m[1].trim().toLowerCase() : "";
}

function domainOf(address) {
  const at = address.lastIndexOf("@");
  return at < 0 ? "" : address.slice(at + 1).toLowerCase();
}

function domainMatches(domain, list) {
  return list.some((d) => domain === d || domain.endsWith("." + d));
}

function escapeRe(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Finds the value for a label, in either layout:
//   "Check-in: Fri, 3 Jan 2025"      (same line)
//   "Check-in\nFri, 3 Jan 2025"      (table cell / next line)
function field(text, labels, { maxLines = 1 } = {}) {
  const lines = text.split("\n");
  for (const label of labels) {
    const re = new RegExp("^" + escapeRe(label).replace(/\\ /g, "[\\s-]*") + "\\s*(?:\\(.*?\\))?\\s*[:\\-–]?\\s*(.*)$", "i");
    for (let i = 0; i < lines.length; i++) {
      const m = lines[i].match(re);
      if (!m) continue;
      let value = m[1].trim();
      if (!value) value = lines.slice(i + 1, i + 1 + maxLines).filter(Boolean).join(" ").trim();
      if (value) return value;
    }
  }
  return "";
}

// ---------------------------------------------------------------------------
// Dates
// ---------------------------------------------------------------------------

const MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12 };

function iso(y, m, d) {
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return "";
  return dt.toISOString().slice(0, 10);
}

// When an email leaves out the year ("Fri, Jan 3"), pick the year that puts the date
// closest to the email's own date, since a booking email is never about a stay years away.
function withYear(m, d, ref) {
  const refY = ref.getUTCFullYear();
  let best = "";
  let bestDiff = Infinity;
  for (const y of [refY - 1, refY, refY + 1]) {
    const s = iso(y, m, d);
    if (!s) continue;
    // Bias forward: a stay up to 30 days in the past still counts (late forwards, cancellations).
    const diff = (Date.parse(s) - ref.getTime()) / 86400000;
    const score = diff >= -30 ? Math.abs(diff) : Math.abs(diff) * 4;
    if (score < bestDiff) { bestDiff = score; best = s; }
  }
  return best;
}

export function parseDate(raw, ref = new Date()) {
  const s = String(raw || "").toLowerCase().replace(/(\d)(st|nd|rd|th)\b/g, "$1").replace(/[,.]/g, " ").replace(/\s+/g, " ").trim();
  if (!s) return "";
  let m = s.match(/\b(\d{4})-(\d{1,2})-(\d{1,2})\b/);
  if (m) return iso(+m[1], +m[2], +m[3]);
  // 3 jan 2025 / 3 january / 03-jan-2025
  m = s.match(/\b(\d{1,2})[\s\-/]*([a-z]{3,9})[\s\-/']*(\d{4}|\d{2})?\b/);
  if (m && MONTHS[m[2].slice(0, m[2].startsWith("sept") ? 4 : 3)]) {
    const mo = MONTHS[m[2].slice(0, m[2].startsWith("sept") ? 4 : 3)];
    if (m[3]) return iso(m[3].length === 2 ? 2000 + +m[3] : +m[3], mo, +m[1]);
    return withYear(mo, +m[1], ref);
  }
  // jan 3 2025 / january 3
  m = s.match(/\b([a-z]{3,9})\s+(\d{1,2})(?:\s+(\d{4}))?\b/);
  if (m && MONTHS[m[1].slice(0, m[1].startsWith("sept") ? 4 : 3)]) {
    const mo = MONTHS[m[1].slice(0, m[1].startsWith("sept") ? 4 : 3)];
    if (m[3]) return iso(+m[3], mo, +m[2]);
    return withYear(mo, +m[2], ref);
  }
  // 03/01/2025: Indian OTA emails use day/month/year.
  m = s.match(/\b(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})\b/);
  if (m) return iso(+m[3], +m[2], +m[1]);
  return "";
}

// "Jan 3 – 5, 2025" or "3–5 Jan 2025" (Airbnb subjects) → [arrival, departure]
function parseRange(raw, ref) {
  const s = String(raw || "");
  let m = s.match(/([A-Za-z]{3,9})\s+(\d{1,2})\s*[–\-]\s*(?:([A-Za-z]{3,9})\s+)?(\d{1,2}),?\s*(\d{4})?/);
  if (m && MONTHS[m[1].slice(0, 3).toLowerCase()]) {
    const y = m[5] ? ` ${m[5]}` : "";
    const a = parseDate(`${m[1]} ${m[2]}${y}`, ref);
    let d = parseDate(`${m[3] || m[1]} ${m[4]}${y}`, ref);
    if (a && d && d <= a && !m[5]) d = parseDate(`${m[3] || m[1]} ${m[4]} ${+a.slice(0, 4) + 1}`, ref);
    return [a, d];
  }
  m = s.match(/(\d{1,2})\s*(?:([A-Za-z]{3,9})\s*)?[–\-]\s*(\d{1,2})\s+([A-Za-z]{3,9}),?\s*(\d{4})?/);
  if (m && MONTHS[m[4].slice(0, 3).toLowerCase()]) {
    const y = m[5] ? ` ${m[5]}` : "";
    return [parseDate(`${m[1]} ${m[2] || m[4]}${y}`, ref), parseDate(`${m[3]} ${m[4]}${y}`, ref)];
  }
  return ["", ""];
}

// ---------------------------------------------------------------------------
// Money, guests, contact
// ---------------------------------------------------------------------------

const CURRENCY_SIGNS = { "₹": "INR", "rs": "INR", "inr": "INR", "$": "USD", "us$": "USD", "usd": "USD", "€": "EUR", "eur": "EUR", "£": "GBP", "gbp": "GBP" };

export function parseMoney(raw) {
  const s = String(raw || "");
  const m = s.match(/(₹|rs\.?|inr|us\$|usd|\$|€|eur|£|gbp)?\s*([0-9][0-9,]*(?:\.\d{1,2})?)\s*(inr|usd|eur|gbp)?/i);
  if (!m) return null;
  const amount = Number(m[2].replace(/,/g, ""));
  if (!Number.isFinite(amount)) return null;
  const sign = (m[1] || m[3] || "").toLowerCase().replace(/\.$/, "");
  return { amount, currency: CURRENCY_SIGNS[sign] || "" };
}

export function parseGuests(raw) {
  const s = String(raw || "").toLowerCase();
  if (!s) return null;
  const num = (re) => { const m = s.match(re); return m ? Number(m[1]) : 0; };
  const adults = num(/(\d+)\s*adults?/);
  const children = num(/(\d+)\s*(?:children|child|kids?)/);
  const infants = num(/(\d+)\s*infants?/);
  const plain = num(/(\d+)\s*(?:guests?|persons?|people|pax)/) || (/^\d+$/.test(s.trim()) ? Number(s.trim()) : 0);
  const total = adults || children ? adults + children : plain;
  if (!total) return null;
  return { total, adults: adults || null, children: children || null, infants: infants || null };
}

const RELAY_DOMAINS = ["guest.booking.com", "agoda-messaging.com", "airbnb.com", "guest.airbnb.com", "messaging.makemytrip.com"];

function parsePhone(raw) {
  const s = String(raw || "").trim();
  if (!s) return { phone: "", masked: false };
  if (/[x*•]{3,}/i.test(s)) return { phone: "", masked: true };
  const digits = s.replace(/[^\d+]/g, "");
  const bare = digits.replace(/^\+/, "");
  if (bare.length < 8 || bare.length > 15) return { phone: "", masked: false };
  if (digits.startsWith("+")) return { phone: digits, masked: false };
  if (bare.length === 10) return { phone: "+91" + bare, masked: false };
  if (bare.length === 12 && bare.startsWith("91")) return { phone: "+" + bare, masked: false };
  return { phone: "+" + bare, masked: false };
}

function parseEmail(raw) {
  const m = String(raw || "").match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
  if (!m) return { email: "", relay: false };
  const email = m[0].toLowerCase();
  return { email, relay: domainMatches(domainOf(email), RELAY_DOMAINS) };
}

function cleanName(raw) {
  return String(raw || "")
    .replace(/\s*\(.*?\)\s*/g, " ")
    .replace(/^(mr|mrs|ms|miss|dr)\.?\s+/i, "")
    .replace(/[|•·].*$/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

// ---------------------------------------------------------------------------
// Manually forwarded emails ("Forward" button) carry the OTA email inside the body.
// ---------------------------------------------------------------------------

function unwrapForward(subject, text) {
  const marker = text.search(/-{3,}\s*(forwarded message|original message)\s*-{3,}|^begin forwarded message:/im);
  if (marker < 0) return null;
  const block = text.slice(marker);
  const from = (block.match(/^from:\s*(.+)$/im) || [])[1] || "";
  const subj = (block.match(/^subject:\s*(.+)$/im) || [])[1] || "";
  const date = (block.match(/^(?:date|sent):\s*(.+)$/im) || [])[1] || "";
  const headerEnd = block.search(/^(?:subject:.*|to:.*)\n(?!\w+:)/im);
  const body = headerEnd >= 0 ? block.slice(headerEnd).replace(/^.*\n/, "") : block;
  if (!emailOf(from)) return null;
  return { from, subject: subj || subject.replace(/^(fwd?|fw):\s*/i, ""), date, text: body };
}

// ---------------------------------------------------------------------------
// Sender trust. Gmail stamps every message it receives with Authentication-Results.
// For a forwarded OTA email the original DKIM signature survives, so a "dkim=pass"
// for the OTA's domain proves the content really came from the OTA.
// ---------------------------------------------------------------------------

export function senderVerified(authResults, domains) {
  const s = String(authResults || "").toLowerCase();
  if (!s) return false;
  const re = /dkim=pass[^;]*?header\.(?:i|d)=@?([a-z0-9.-]+)/g;
  let m;
  while ((m = re.exec(s))) if (domainMatches(m[1], domains)) return true;
  // ARC: Gmail-to-Gmail forwards keep the original verdict in ARC-Authentication-Results.
  const arc = /arc=pass/.test(s) && new RegExp("dkim=pass[^;]*?(" + domains.map(escapeRe).join("|") + ")").test(s);
  return arc;
}

// ---------------------------------------------------------------------------
// Email kind
// ---------------------------------------------------------------------------

function classify(ota, subject, text) {
  const s = subject.toLowerCase();
  const t = text.slice(0, 1500).toLowerCase();
  const has = (re) => re.test(s) || re.test(t);
  if (/\b(cancel+ed|cancel+ation|cancelled booking|booking cancel)/.test(s) || /reservation (?:has been |was )?cancel+ed|booking (?:has been |was )?cancel+ed/.test(t.slice(0, 400))) return "cancelled";
  if (/\b(modified|modification|altered|alteration|amended|amendment|changed|change to)\b/.test(s)) return "modified";
  if (ota.id === "airbnb") {
    if (/^(pending|inquiry|reservation request|request to book|booking request)|\binquiry\b/.test(s)) return "request";
    if (/reservation confirmed|new booking confirmed|instant book/.test(s) || has(/new booking confirmed|reservation (?:is )?confirmed/)) return "confirmed";
    return "other";
  }
  if (/\b(new booking|new reservation|booking confirm|confirmed|voucher|booking id|reservation confirmation)\b/.test(s)) return "confirmed";
  if (has(/\bnew (booking|reservation)\b|booking (?:is )?confirmed|confirmation voucher/)) return "confirmed";
  return "other";
}

// ---------------------------------------------------------------------------
// Field extraction
// ---------------------------------------------------------------------------

const L = {
  name: ["guest name", "lead guest", "booker name", "customer name", "name of guest", "primary guest", "guest"],
  first: ["customer first name", "guest first name", "first name"],
  last: ["customer last name", "guest last name", "last name"],
  arrival: ["check-in date", "check in date", "check-in", "check in", "checkin", "arrival date", "arrival", "date of arrival"],
  departure: ["check-out date", "check out date", "check-out", "check out", "checkout", "departure date", "departure", "date of departure"],
  guests: ["number of guests", "no. of guests", "total guests", "guests", "occupancy", "pax", "no of guests"],
  adults: ["no. of adults", "number of adults", "no. of adult", "adults", "adult"],
  children: ["no. of children", "number of children", "children", "child"],
  total: ["total price", "total amount", "booking amount", "total (inr)", "total", "guest paid", "amount paid", "total booking amount", "grand total", "total payable"],
  payout: ["you earn", "your payout", "host payout", "net amount", "payable to hotel", "amount payable to hotel", "net rate", "hotel payout", "commissionable amount"],
  phone: ["phone number", "phone", "mobile number", "mobile", "contact number", "telephone", "guest phone"],
  email: ["email address", "guest email", "e-mail", "email"],
  property: ["property name", "property", "hotel name", "hotel", "listing", "accommodation"],
};

function extract(ota, subject, text, ref) {
  const out = {};
  const warnings = [];

  // Booking reference: labelled value first, then subject, then body.
  const labelled = field(text, ota.refLabels);
  for (const src of [labelled, subject, text]) {
    for (const re of ota.refPatterns) {
      const m = String(src).match(re);
      if (m) { out.reference = m[1]; break; }
    }
    if (out.reference) break;
  }

  // Name
  let name = "";
  if (ota.id === "airbnb") {
    const m = subject.match(/(?:confirmed|booking)\s*[-–:]\s*(.+?)\s+arrives?\b/i) || subject.match(/^(.+?)\s+(?:arrives|is arriving)\b/i);
    if (m) name = m[1];
  }
  if (!name) {
    const first = field(text, L.first);
    const last = field(text, L.last);
    name = first || last ? `${first} ${last}` : field(text, L.name);
  }
  out.lead_name = cleanName(name);
  if (/^\d|@/.test(out.lead_name) || out.lead_name.length < 2) out.lead_name = "";

  // Dates
  out.arrival = parseDate(field(text, L.arrival, { maxLines: 2 }), ref);
  out.departure = parseDate(field(text, L.departure, { maxLines: 2 }), ref);
  if (!out.arrival || !out.departure) {
    const [a, d] = parseRange(subject, ref);
    out.arrival ||= a;
    out.departure ||= d;
  }
  if (!out.arrival && ota.id === "booking") {
    const m = subject.match(/\(\s*\d{9,10}\s*,\s*([^)]+)\)/); // "(5123456789, Friday, 3 January 2025)" = arrival date
    if (m) out.arrival = parseDate(m[1], ref);
  }
  if (!out.arrival && ota.id === "airbnb") {
    const m = subject.match(/arrives?\s+(.+)$/i);
    if (m) out.arrival = parseDate(m[1], ref);
  }
  if (out.arrival && out.departure && out.departure <= out.arrival) {
    warnings.push("Check-out is not after check-in.");
    out.departure = "";
  }
  if (out.arrival && out.departure) {
    const nights = (Date.parse(out.departure) - Date.parse(out.arrival)) / 86400000;
    if (nights > 90) warnings.push(`Stay is ${nights} nights long.`);
  }

  // Guests
  const g = parseGuests(field(text, L.guests)) ||
    (() => {
      const a = Number((field(text, L.adults).match(/\d+/) || [0])[0]);
      const c = Number((field(text, L.children).match(/\d+/) || [0])[0]);
      return a || c ? { total: a + c, adults: a || null, children: c || null, infants: null } : null;
    })() ||
    parseGuests((text.match(/\b\d+\s*adults?(?:\s*,?\s*\d+\s*(?:children|child))?/i) || [""])[0]);
  if (g) {
    out.guests_count = Math.min(50, g.total);
    out.adults = g.adults;
    out.children = g.children;
  }

  // Money: guest total vs. host payout are kept apart.
  const total = parseMoney(field(text, L.total));
  const payout = parseMoney(field(text, L.payout));
  if (total) { out.amount = total.amount; out.currency = total.currency; }
  if (payout) { out.payout = payout.amount; out.currency ||= payout.currency; }
  if (!total && payout) out.amount = payout.amount;

  // Contact. OTAs often mask these or give a relay address.
  const ph = parsePhone(field(text, L.phone));
  out.lead_phone = ph.phone;
  if (ph.masked) warnings.push("Phone number is masked in the email.");
  const em = parseEmail(field(text, L.email));
  out.lead_email = em.email;
  out.email_is_relay = em.relay;

  out.property_hint = field(text, L.property).slice(0, 120);
  return { fields: out, warnings };
}

// ---------------------------------------------------------------------------
// Main entry
// ---------------------------------------------------------------------------

const REQUIRED = { confirmed: ["reference", "lead_name", "arrival", "departure"], modified: ["reference"], cancelled: ["reference"] };

/**
 * @param {object} email
 * @param {string} email.from         From header
 * @param {string} email.subject
 * @param {string} [email.text]       plain-text body
 * @param {string} [email.html]       HTML body (used when text is empty or thin)
 * @param {string|Date} [email.date]  when the email was sent
 * @param {string} [email.authResults] Authentication-Results header(s) from the receiving inbox
 */
export function parseOtaEmail(email) {
  let from = String(email.from || "");
  let subject = String(email.subject || "").trim();
  const htmlText = normalizeText(htmlToText(email.html));
  let text = normalizeText(email.text || "");
  if (text.length < 200 && htmlText.length > text.length) text = htmlText;
  let ref = email.date ? new Date(email.date) : new Date();
  if (Number.isNaN(ref.getTime())) ref = new Date();

  let address = emailOf(from);

  // Gmail forwarding confirmation: the host must enter this code in Gmail.
  if (address === GOOGLE_FORWARDING) {
    const code = (text.match(/confirmation code:\s*(\d{6,12})/i) || text.match(/\b(\d{9})\b/) || [])[1] || "";
    const requester = (text.match(/([^\s()<>]+@[^\s()<>]+)\s+has requested to automatically forward/i) || [])[1] || "";
    return { status: "forwarding_code", code, requester: requester.toLowerCase() };
  }

  // Host pressed "Forward" by hand: read the original sender from the forwarded block.
  let manuallyForwarded = false;
  if (!OTAS.some((o) => domainMatches(domainOf(address), o.domains))) {
    const inner = unwrapForward(subject, text);
    if (inner) {
      manuallyForwarded = true;
      from = inner.from;
      subject = inner.subject;
      text = normalizeText(inner.text);
      address = emailOf(from);
      const d = inner.date && new Date(inner.date.replace(/\s+at\s+/i, " "));
      if (d && !Number.isNaN(d.getTime())) ref = d;
    }
  }

  const ota = OTAS.find((o) => domainMatches(domainOf(address), o.domains));
  if (!ota) return { status: "ignored", reason: "Not from a supported OTA sender.", sender: address };

  // Goibibo and MakeMyTrip share systems; trust the brand named in the email.
  let source = ota.source;
  if (ota.id === "makemytrip" && /goibibo/i.test(subject + " " + text.slice(0, 600)) && !/makemytrip/i.test(subject)) source = "Goibibo";

  const kind = classify(ota, subject, text);
  if (kind === "request" || kind === "other") {
    return { status: "ignored", reason: kind === "request" ? "Booking request or inquiry, not a confirmed booking." : "Not a booking email (message, review, payout, marketing).", source, subject };
  }

  const { fields, warnings } = extract(ota, subject, text, ref);
  const verified = senderVerified(email.authResults, ota.domains);
  const missing = (REQUIRED[kind] || []).filter((k) => !fields[k]);
  if (kind === "confirmed" && !fields.guests_count) warnings.push("Number of guests not found; defaulting to 1.");
  if (!verified) warnings.push(manuallyForwarded ? "Forwarded by hand, so the OTA sender can't be verified." : "Sender signature not verified.");

  const status = missing.length || !verified ? "needs_review" : "ok";
  return {
    status,
    kind, // confirmed | modified | cancelled
    source,
    sender: address,
    sender_verified: verified,
    manually_forwarded: manuallyForwarded,
    booking: {
      source,
      reference: fields.reference || "",
      lead_name: fields.lead_name || "",
      arrival: fields.arrival || "",
      departure: fields.departure || "",
      guests_count: fields.guests_count || 1,
      adults: fields.adults ?? null,
      children: fields.children ?? null,
      amount: fields.amount ?? null,
      payout: fields.payout ?? null,
      currency: fields.currency || "",
      lead_phone: fields.lead_phone || "",
      lead_email: fields.lead_email || "",
      email_is_relay: !!fields.email_is_relay,
      property_hint: fields.property_hint || "",
    },
    missing,
    warnings,
  };
}
