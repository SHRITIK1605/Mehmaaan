const copy = {
  welcome: ['Welcome to Mehmaaan', 'Your workspace is ready.'],
  booking_confirmation: ['Booking confirmed', 'Your booking details are ready to review.'],
  checkin_invitation: ['Complete your guest check-in', 'Please complete your check-in before arrival.'],
  guest_reminder: ['A reminder about your check-in', 'Your guest check-in is still waiting for completion.'],
  guest_submission: ['Guest check-in submitted', 'A guest has submitted their check-in details for review.'],
  host_review: ['Your check-in has been reviewed', 'Your host has reviewed your check-in. Open the link for the current status.'],
  correction_request: ['Please update your check-in', 'Your host has requested corrections. Open the link to review them.'],
};
export const emailKinds = Object.freeze(Object.keys(copy));
const escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
export function renderEmail(kind, { name = 'Guest', actionUrl, appOrigin }) {
  if (!Object.hasOwn(copy, kind)) throw new Error('Unknown email kind');
  const origin = new URL(appOrigin);
  const url = new URL(actionUrl);
  if (origin.protocol !== 'https:' || url.protocol !== 'https:' || url.origin !== origin.origin || url.username || url.password) throw new Error('Email links must use the approved HTTPS application origin');
  const [subject, message] = copy[kind];
  const text = `Hello ${name},\n\n${message}\n\n${url.href}\n\nMehmaaan`;
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta charset="utf-8"></head><body style="margin:0;background:#f7f1e8;color:#233f35;font-family:Arial,sans-serif"><main style="max-width:560px;margin:0 auto;padding:32px 20px"><h1 style="font-family:Georgia,serif;font-size:28px">${escape(subject)}</h1><p>Hello ${escape(name)},</p><p style="line-height:1.6">${escape(message)}</p><p><a href="${escape(url.href)}" style="display:inline-block;background:#233f35;color:white;padding:14px 20px;border-radius:8px">Open Mehmaaan</a></p><p style="font-size:12px">If the button does not work, open this link:<br><a href="${escape(url.href)}">${escape(url.href)}</a></p></main></body></html>`;
  return { subject, text, html };
}
export function emailEnvelope({ kind, name, actionUrl, appOrigin, from, to }) {
  const valid = (s) => typeof s === 'string' && s.length <= 254 && /^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(s);
  if (!valid(from) || !valid(to)) throw new Error('A valid sender and one recipient are required');
  return { from, to: [to], ...renderEmail(kind, { name, actionUrl, appOrigin }) };
}
