import { saveEarlyAccess } from "./save-early-access.js";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ ok: false, error: "Use POST." });
    return;
  }
  try {
    const result = await saveEarlyAccess(req.body || {});
    res.status(result.ok ? 200 : 400).json(result);
  } catch {
    res.status(500).json({ ok: false, error: "We couldn’t save that. Please try again." });
  }
}
