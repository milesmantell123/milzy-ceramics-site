// Runs on its own each time a Netlify form is submitted (Netlify calls a
// function with this exact name). For newsletter signups it sends the
// designed welcome email through Resend (free plan: 100 a day, 3,000 a month).
//
// Needs, in Netlify > Site configuration > Environment variables:
//   RESEND_API_KEY   from resend.com > API Keys (sending access is enough)
// Optional:
//   WELCOME_FROM     default: Miles at Milzy Ceramics <studio@milzyceramics.com>
//   WELCOME_REPLY_TO default: the studio email in src/data/site.ts
// Without RESEND_API_KEY it does nothing, so signups keep working.
import { connectLambda, getStore } from '@netlify/blobs';
import { welcomeEmail } from '../lib/welcome-email.mjs';

const STUDIO_EMAIL = 'milzyceramics@gmail.com';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const handler = async (event) => {
  let payload;
  try {
    ({ payload } = JSON.parse(event.body || '{}'));
  } catch {
    return { statusCode: 400 };
  }
  if (!payload || payload.form_name !== 'newsletter') return { statusCode: 200 };

  const key = process.env.RESEND_API_KEY;
  const email = String(payload.data?.email || payload.email || '').trim().toLowerCase();
  if (!key || !EMAIL_RE.test(email) || payload.data?.company) return { statusCode: 200 };

  // Send each address the welcome only once, even if they sign up twice.
  // If the store is unavailable, send anyway rather than lose the welcome.
  let sent = globalThis.__welcomeTestStore ?? null; // test hook
  try {
    if (!sent) {
      connectLambda(event); // this older-style function must hand Blobs its credentials
      sent = getStore('welcome-sent');
    }
    if (await sent.get(email)) return { statusCode: 200 };
  } catch (err) {
    console.error('Welcome store unavailable', err.message);
    sent = null;
  }

  const reply = process.env.WELCOME_REPLY_TO || STUDIO_EMAIL;
  const unsubscribe = `mailto:${reply}?subject=Unsubscribe`;
  const { subject, html, text } = welcomeEmail(unsubscribe);

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.WELCOME_FROM || 'Miles at Milzy Ceramics <studio@milzyceramics.com>',
      to: [email],
      reply_to: reply,
      subject,
      html,
      text,
      headers: { 'List-Unsubscribe': `<${unsubscribe}>` },
    }),
  });
  if (!res.ok) {
    console.error('Welcome email failed', res.status, await res.text());
    return { statusCode: 200 };
  }
  await sent?.set(email, new Date().toISOString()).catch(() => {});
  console.log('Welcome email sent');
  return { statusCode: 200 };
};
