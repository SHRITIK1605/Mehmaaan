// Receives OTA booking emails that hosts forward to Mehmaaan and parses them.
//
// Called by the Gmail Apps Script in scripts/ota-inbox.gs (or, later, by an inbound
// mail service). Protected by a shared secret in INBOUND_EMAIL_SECRET.
//
// Body: JSON { from, to, subject, date, text, html, authResults, forwardedFor }
//   or  JSON { raw: "<whole .eml as text>" }
//
// The host is identified by the token in the forwarding address:
//   hellomehmaaan+<token>@gmail.com  →  token
// Until the database is connected this returns the parsed booking and stores nothing.
// It never logs email bodies.
import { timingSafeEqual } from "node:crypto";
import { parseOtaEmail } from "./_lib/ota-email.js";
import { fromRawEmail } from "./_lib/ota-mime.js";

function sameSecret(a, b) {
  const x = Buffer.from(String(a || ""));
  const y = Buffer.from(String(b || ""));
  return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}

export function routeToken(to) {
  const m = String(to || "").toLowerCase().match(/\+([a-z0-9]{6,32})@/);
  return m ? m[1] : "";
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Use POST." });
    return;
  }
  const secret = process.env.INBOUND_EMAIL_SECRET;
  if (!secret || !sameSecret(req.headers["x-mehmaaan-secret"], secret)) {
    res.status(401).json({ ok: false, error: "Not allowed." });
    return;
  }
  try {
    let body = req.body || {};
    if (typeof body === "string") body = JSON.parse(body);
    const email = body.raw ? await fromRawEmail(body.raw) : body;
    const result = parseOtaEmail(email);
    res.status(200).json({ ok: true, route_token: routeToken(email.to), ...result });
  } catch {
    res.status(400).json({ ok: false, error: "Could not read that email." });
  }
}
