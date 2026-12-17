import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { parseOtaEmail, parseDate, parseMoney, parseGuests } from "../../api/_lib/ota-email.js";
import { fromRawEmail } from "../../api/_lib/ota-mime.js";
import { routeToken } from "../../api/inbound-email.js";
import { cases } from "./fixtures.js";

const TOP = ["status", "kind", "source", "sender_verified", "manually_forwarded", "missing", "code", "requester"];

for (const c of cases) {
  test(c.name, () => {
    const r = parseOtaEmail(c.email);
    for (const [k, v] of Object.entries(c.expect)) {
      const actual = TOP.includes(k) ? r[k] : r.booking?.[k];
      if (k === "missing") assert.deepEqual([...actual].sort(), [...v].sort(), k);
      else assert.deepEqual(actual, v, `${k} (got ${JSON.stringify(r, null, 1)})`);
    }
  });
}

test("dates", () => {
  const ref = new Date("2026-06-01T00:00:00Z");
  assert.equal(parseDate("Friday, 3 July 2026", ref), "2026-07-03");
  assert.equal(parseDate("Jul 3", ref), "2026-07-03");
  assert.equal(parseDate("3rd Jul '26", ref), "2026-07-03");
  assert.equal(parseDate("2026-07-03", ref), "2026-07-03");
  assert.equal(parseDate("03/07/2026", ref), "2026-07-03");
  assert.equal(parseDate("31 Feb 2026", ref), "");
  assert.equal(parseDate("Sat, Jan 9", new Date("2026-12-28T00:00:00Z")), "2027-01-09");
});

test("money and guests", () => {
  assert.deepEqual(parseMoney("₹1,23,456.50"), { amount: 123456.5, currency: "INR" });
  assert.deepEqual(parseMoney("US$120"), { amount: 120, currency: "USD" });
  assert.deepEqual(parseGuests("2 adults, 2 children, 1 infant"), { total: 4, adults: 2, children: 2, infants: 1 });
  assert.deepEqual(parseGuests("3 guests"), { total: 3, adults: null, children: null, infants: null });
});

test("route token comes from the plus address", () => {
  assert.equal(routeToken("hellomehmaaan+k7f3q2ab@gmail.com"), "k7f3q2ab");
  assert.equal(routeToken("hellomehmaaan@gmail.com"), "");
});

test("raw .eml path keeps auth headers", async () => {
  const raw = [
    "Authentication-Results: mx.google.com; dkim=pass header.i=@booking.com header.s=bk; spf=pass",
    "Delivered-To: hellomehmaaan+k7f3q2ab@gmail.com",
    "From: Booking.com <noreply@booking.com>",
    "Subject: Booking.com - New booking! (5123456789, Saturday, 14 February 2026)",
    "Date: Sat, 10 Jan 2026 08:00:00 +0000",
    "Content-Type: text/plain; charset=utf-8",
    "",
    "Booking number: 5123456789",
    "Guest name: Rahul Verma",
    "Check-in: Saturday, 14 February 2026",
    "Check-out: Monday, 16 February 2026",
    "Number of guests: 2",
  ].join("\r\n");
  const email = await fromRawEmail(raw);
  const r = parseOtaEmail(email);
  assert.equal(r.status, "ok");
  assert.equal(routeToken(email.to), "k7f3q2ab");
  assert.equal(r.booking.departure, "2026-02-16");
});

// Real samples: drop anonymised .eml files in tests/ota-emails/real/ with a matching
// .json file holding the fields you expect (same keys as fixtures.js "expect").
const realDir = join(dirname(fileURLToPath(import.meta.url)), "real");
if (existsSync(realDir)) {
  for (const f of readdirSync(realDir).filter((f) => f.endsWith(".eml"))) {
    test(`real sample: ${f}`, async () => {
      const r = parseOtaEmail(await fromRawEmail(readFileSync(join(realDir, f))));
      const expPath = join(realDir, f.replace(/\.eml$/, ".json"));
      if (!existsSync(expPath)) { console.log(f, JSON.stringify(r, null, 2)); return; }
      const exp = JSON.parse(readFileSync(expPath, "utf8"));
      for (const [k, v] of Object.entries(exp)) assert.deepEqual(TOP.includes(k) ? r[k] : r.booking?.[k], v, k);
    });
  }
}
