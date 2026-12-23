export class ProviderError extends Error {
  constructor(status, retryable) { super('Email provider request failed'); this.status = status; this.retryable = retryable; }
}
export async function sendEmail(row, config, fetcher = fetch) {
  const response = await fetcher('https://api.resend.com/emails', {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${config.resendKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': `email/${row.id}` },
    body: JSON.stringify(row.envelope),
  });
  if (!response.ok) throw new ProviderError(response.status, response.status === 408 || response.status === 409 || response.status === 429 || response.status >= 500);
  const data = await response.json();
  if (typeof data.id !== 'string' || !data.id) throw new ProviderError(502, true);
  return data.id;
}
export function database(config, fetcher = fetch) {
  return async (name, body) => {
    const response = await fetcher(`${config.url}/rest/v1/rpc/${name}`, {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(10000),
      headers: { apikey: config.key, ...(config.key.startsWith('sb_secret_') ? {} : { Authorization: `Bearer ${config.key}` }), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error('Email queue operation failed');
    return response.json();
  };
}
export async function drainEmailQueue(config, { fetcher = fetch, rpc = database(config, fetcher) } = {}) {
  const rows = await rpc('email_claim', { p_limit: 3 });
  const counts = { claimed: rows.length, accepted: 0, deferred: 0, failed: 0, acknowledgementFailures: 0 };
  for (const row of rows) {
    let providerId;
    try { providerId = await sendEmail(row, config, fetcher); }
    catch (error) {
      const retry = !(error instanceof ProviderError) || error.retryable;
      try {
        await rpc('email_complete', { p_id: row.id, p_lease: row.lease_token, p_provider_id: null, p_retry: retry, p_error: error instanceof ProviderError ? `provider_http_${error.status}` : 'provider_transport_or_response' });
        counts[retry ? 'deferred' : 'failed']++;
      } catch { counts.acknowledgementFailures++; }
      continue;
    }
    // Acknowledgement failure must never turn provider acceptance into a failed send.
    // Lease expiry retries with the identical provider idempotency key and envelope.
    counts.accepted++;
    try { await rpc('email_complete', { p_id: row.id, p_lease: row.lease_token, p_provider_id: providerId, p_retry: false, p_error: null }); }
    catch { counts.acknowledgementFailures++; }
  }
  return counts;
}
