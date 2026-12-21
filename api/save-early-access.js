import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const HEADERS = ["Submitted at", "Name", "Contact", "Company name", "Property name / link", "Message"];

export function registrationFrom(body) {
  const name = String(body?.name || "").trim();
  const contact = String(body?.contact || "").trim();
  const company = String(body?.company || "").trim();
  const property = String(body?.property || "").trim();
  const message = String(body?.message || "").trim();
  const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
  const digits = contact.replace(/\D/g, "");
  const phone = digits.length === 10 || (digits.length === 12 && digits.startsWith("91"));
  // "Write to the founders" notes are a message only: no name or contact needed.
  if (property === "Note to founders") {
    if (message.length < 3) return { error: "Write a few words first." };
    return { row: { submittedAt: new Date().toISOString(), name: name || "Anonymous", contact, company, property, message } };
  }
  if (name.length < 2) return { error: "Add your name." };
  if (!email && !phone) return { error: "Add a phone number or email so we can reach you." };
  return {
    row: {
      submittedAt: new Date().toISOString(),
      name,
      contact,
      company,
      property,
      message,
    },
  };
}

export async function saveEarlyAccess(body) {
  const parsed = registrationFrom(body);
  if (parsed.error) return { ok: false, error: parsed.error };
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (supabaseUrl && supabaseKey) {
    const r = parsed.row;
    const response = await fetch(`${supabaseUrl.replace(/\/$/, "")}/rest/v1/early_access`, {
      method: "POST",
      headers: {
        apikey: supabaseKey,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify({
        name: r.name.slice(0, 200),
        contact: r.contact.slice(0, 200),
        company: r.company.slice(0, 200),
        property: r.property.slice(0, 500),
        message: r.message.slice(0, 2000),
      }),
    });
    if (!response.ok) return { ok: false, error: "We couldn’t save that. Please try again." };
    return { ok: true };
  }
  const webhook = process.env.SHEETS_WEBHOOK;
  if (webhook) {
    const response = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(parsed.row),
      redirect: "follow",
    });
    if (!response.ok) return { ok: false, error: "We couldn’t save that. Please try again." };
    return { ok: true };
  }
  if (process.env.VERCEL) return { ok: false, error: "We couldn’t save that right now. Please try again in a moment." };
  const file = join(process.cwd(), "data", "early-access.jsonl");
  await mkdir(join(process.cwd(), "data"), { recursive: true });
  await appendFile(file, `${JSON.stringify(parsed.row)}\n`);
  return { ok: true };
}

export { HEADERS };
