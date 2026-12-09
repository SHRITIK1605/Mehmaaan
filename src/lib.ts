import type { BookingStatus, Channel, FormField, GuestFile } from "./types";

export function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

export function formatDate(iso: string) {
  if (!iso) return "—";
  const date = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatWhen(iso: string) {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function nights(arrival: string, departure: string) {
  const ms = new Date(`${departure}T00:00:00`).getTime() - new Date(`${arrival}T00:00:00`).getTime();
  return Math.round(ms / 86400000);
}

export function statusLabel(status: BookingStatus) {
  const labels: Record<BookingStatus, string> = {
    draft: "Draft",
    invited: "Link shared",
    scheduled: "Send scheduled",
    in_progress: "Guest filling",
    submitted: "Needs review",
    corrections: "Corrections sent",
    approved: "Approved",
    rejected: "Rejected",
  };
  return labels[status];
}

export function statusTone(status: BookingStatus) {
  if (status === "approved") return "good";
  if (status === "rejected") return "bad";
  if (status === "submitted") return "alert";
  if (status === "corrections" || status === "scheduled") return "warn";
  if (status === "in_progress" || status === "invited") return "info";
  return "neutral";
}

export function isEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
}

export function digits(value: string) {
  return value.replace(/\D/g, "");
}

export function isPhone(value: string) {
  const d = digits(value);
  return d.length === 10 || (d.length === 12 && d.startsWith("91"));
}

export function prettyPhone(value: string) {
  const d = digits(value);
  const local = d.length === 12 && d.startsWith("91") ? d.slice(2) : d;
  if (local.length !== 10) return value;
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

export function checkinUrl(token: string, guestId?: string) {
  const url = new URL(`${routerBase().replace(/\/$/, "")}/checkin/${token}`, window.location.origin);
  if (guestId) url.searchParams.set("guest", guestId);
  return url.toString();
}

export function applyTemplate(
  body: string,
  values: Record<string, string>,
) {
  return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key: string) => values[key] ?? "");
}

export function channelLabel(channel: Channel) {
  if (channel === "whatsapp") return "WhatsApp";
  if (channel === "email") return "Email";
  return "SMS";
}

export function parseFile(value: string | undefined): GuestFile | null {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value) as GuestFile;
    if (parsed && parsed.dataUrl) return parsed;
  } catch {
    return null;
  }
  return null;
}

export function docLabel(field: FormField) {
  return field.label;
}

export async function fileToDataUrl(file: File) {
  const raw = await readFile(file);
  if (!file.type.startsWith("image/")) return raw;
  const img = await loadImage(raw);
  const max = 960;
  const scale = Math.min(1, max / Math.max(img.width, img.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(img.width * scale));
  canvas.height = Math.max(1, Math.round(img.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) return raw;
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.72);
}

function readFile(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("image"));
    img.src = src;
  });
}

export function placeholderImage(title: string, subtitle: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="400">
    <rect width="640" height="400" rx="28" fill="#F7F1E8"/>
    <rect x="28" y="28" width="584" height="344" rx="18" fill="none" stroke="#C9D8E2" stroke-width="3" stroke-dasharray="8 8"/>
    <text x="320" y="180" text-anchor="middle" font-family="Georgia" font-size="28" fill="#24566A">${escapeXml(title)}</text>
    <text x="320" y="220" text-anchor="middle" font-family="sans-serif" font-size="16" fill="#6D6258">${escapeXml(subtitle)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function escapeXml(value: string) {
  return value.replace(/[&<>"]/g, (char) => {
    if (char === "&") return "&amp;";
    if (char === "<") return "&lt;";
    if (char === ">") return "&gt;";
    return "&quot;";
  });
}

export function signatureImage(name: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="180">
    <rect width="640" height="180" fill="#fff"/>
    <text x="36" y="118" font-family="Georgia" font-size="54" fill="#1C2B33">${escapeXml(name)}</text>
  </svg>`;
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

export const SECTION_ORDER = ["personal", "stay", "contact", "identity", "rules"] as const;

export const SECTION_LABEL: Record<(typeof SECTION_ORDER)[number], string> = {
  personal: "About you",
  stay: "Your stay",
  contact: "Contact",
  identity: "Identity",
  rules: "House rules",
};

/** URL for a file in public/, respecting the app's base path (/mehmaaan/). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, "")}`;

/** Router basename: the app is served at /mehmaaan (aaryastays.com/mehmaaan) and at the root of mehmaaan.vercel.app. */
export const routerBase = () => (window.location.pathname.startsWith("/mehmaaan") ? "/mehmaaan" : "/");
