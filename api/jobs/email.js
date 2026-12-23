import { timingSafeEqual } from 'node:crypto';
import { emailConfig } from '../_lib/server-config.js';
import { drainEmailQueue } from '../_lib/email-worker.js';
export function authorized(header, secret) {
  if (typeof header !== 'string') return false;
  const actual = Buffer.from(header); const expected = Buffer.from(`Bearer ${secret}`);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'method_not_allowed' }); }
  let config;
  try { config = emailConfig(); } catch { return res.status(503).json({ error: 'email_not_configured' }); }
  if (!authorized(req.headers.authorization, config.token)) return res.status(401).json({ error: 'unauthorized' });
  try {
    const counts = await drainEmailQueue(config);
    return res.status(counts.acknowledgementFailures ? 503 : 200).json(counts);
  } catch { return res.status(503).json({ error: 'email_queue_unavailable' }); }
}
