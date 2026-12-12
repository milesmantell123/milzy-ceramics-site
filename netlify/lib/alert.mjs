// Emails the studio when something behind the shop breaks (the Etsy sync,
// the Stripe stock check, a checkout), so a failure never sits unnoticed in
// a log. Sent through Resend, the same free account as the welcome email
// (RESEND_API_KEY in Netlify). Each kind of problem is emailed at most once
// every 12 hours, so one outage is one email, not hundreds.
import { getStore } from '@netlify/blobs';

const STUDIO_EMAIL = 'milzyceramics@gmail.com';
const QUIET_HOURS = 12;

const store = () => globalThis.__alertTestStore ?? getStore('alerts'); // test hook

/**
 * @param {string} kind   short id for the problem, e.g. "etsy-sync"
 * @param {string} what   one plain sentence for Miles: what broke and what it means
 * @param {unknown} [err] the error, added at the bottom for whoever fixes it
 */
export async function alert(kind, what, err) {
  console.error(`[alert:${kind}] ${what}`, err ?? '');
  const key = process.env.RESEND_API_KEY;
  if (!key) return;
  try {
    const s = store();
    const last = await s.get(kind, { type: 'json' });
    if (last && Date.now() - last.at < QUIET_HOURS * 3600_000) return;
    await s.setJSON(kind, { at: Date.now() });

    const detail = err instanceof Error ? err.message : err ? String(err) : '';
    const text =
      `${what}\n\n` +
      `You won't get another email about this for ${QUIET_HOURS} hours, even if it keeps happening. ` +
      'Netlify > Logs > Functions has the full details.' +
      (detail ? `\n\nTechnical detail: ${detail.slice(0, 1000)}` : '');

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.ALERT_FROM || 'Milzy Ceramics site <studio@milzyceramics.com>',
        to: [process.env.ALERT_TO || STUDIO_EMAIL],
        subject: `Site alert: ${what.split('.')[0].slice(0, 90)}`,
        text,
      }),
    });
    if (!res.ok) console.error('Alert email failed', res.status, await res.text());
  } catch (e) {
    console.error('Alert email failed', e);
  }
}
