// The welcome email new newsletter subscribers get, in the site's style.
// Edit the words here; the photos live in public/email/.
// Sent by netlify/functions/submission-created.mjs through Resend.

export const SUBJECT = 'Welcome to the studio';

export const TEXT = `Hello,

Thank you for joining the list. My name is Miles, and I'm the potter behind Milzy Ceramics. Every piece is thrown on the wheel by me, and many of them get carved or have facets cut into them while the clay is still soft.

Then they go into the kiln for a long firing, and the fire marks each one a little differently. That's why there's only ever one of each.

Here's what you can expect from me: a note when a kiln is unloaded and new work goes up, so the list sees it first, and now and then a story from the studio. Nothing more than that.

If you ever have a question about a piece, just reply to this email. It comes straight to me.

Miles

Shop the collection: https://milzyceramics.com/collection/
Milzy Ceramics · Southern California
Unsubscribe: \${UNSUBSCRIBE}`;

export function welcomeEmail(unsubscribe) {
  const UNSUBSCRIBE = unsubscribe;
  return {
    subject: SUBJECT,
    text: TEXT.replace('${UNSUBSCRIBE}', unsubscribe),
    html: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>Welcome to the studio</title>
<link href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,300;9..144,400&family=DM+Sans:wght@400;500&display=swap" rel="stylesheet">
<style>
  body { margin:0; padding:0; background:#f4eee4; -webkit-text-size-adjust:100%; }
  table { border-collapse:collapse; }
  img { border:0; display:block; }
  a { color:#b4532a; }
  .serif { font-family:'Fraunces','Iowan Old Style',Georgia,'Times New Roman',serif; }
  .sans { font-family:'DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif; }
  .letter p { margin:0 0 20px; }
  .letter p:last-child { margin-bottom:0; }
  .letter a { color:#b4532a; }
  .letter img { max-width:100%; height:auto; }
  .letter h2 { font-family:'Fraunces',Georgia,serif; font-weight:400; font-size:26px; line-height:1.2; margin:0 0 16px; color:#241f1b; }
  .btn:hover { background:#e8dfd1 !important; }
  @media (max-width:620px) {
    .pad { padding-left:28px !important; padding-right:28px !important; }
    .h1 { font-size:34px !important; }
    .col { padding:0 4px !important; }
    .col img { width:100% !important; height:auto !important; }
    .col p { font-size:12px !important; }
    .promise td { display:block !important; width:100% !important; padding:6px 0 !important; border:0 !important; }
  }
</style>
</head>
<body style="margin:0;padding:0;background:#f4eee4;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f4eee4;">A quick hello from the studio.&#8202;&#847;&zwnj;&nbsp;&#8202;&#847;&zwnj;&nbsp;&#8202;&#847;&zwnj;&nbsp;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#f4eee4;">
<tr><td align="center" style="padding:36px 12px 40px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;">

  <!-- Wordmark -->
  <tr><td align="center" style="padding:0 0 30px;">
    <a href="https://milzyceramics.com/" style="text-decoration:none;"><img src="https://milzyceramics.com/email/logo.png" width="137" height="52" alt="Milzy" style="width:137px;height:52px;margin:0 auto;"></a>
  </td></tr>

  <!-- Hero photo -->
  <tr><td style="background:#fbf8f3;">
    <a href="https://milzyceramics.com/collection/"><img src="https://milzyceramics.com/email/welcome-hero.jpg" width="600" alt="A faceted stoneware jar with a carved band around its shoulder" style="width:100%;max-width:600px;height:auto;"></a>
  </td></tr>

  <!-- Headline + letter -->
  <tr><td class="pad" style="background:#fbf8f3;padding:48px 56px 8px;">
    <p class="sans" style="margin:0 0 14px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:11px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:#6d655c;">Welcome to the studio</p>
    <h1 class="serif h1" style="margin:0 0 28px;font-family:'Fraunces','Iowan Old Style',Georgia,serif;font-weight:300;font-size:40px;line-height:1.08;letter-spacing:-0.01em;color:#241f1b;">Made by hand, one at a&nbsp;time.</h1>
    <div class="letter serif" style="font-family:'Fraunces','Iowan Old Style',Georgia,serif;font-weight:300;font-size:18px;line-height:1.6;color:#241f1b;">
      <p>Hello,</p>
      <p>Thank you for joining the list. My name is Miles, and I'm the potter behind Milzy Ceramics. Every piece is thrown on the wheel by me, and many of them get carved or have facets cut into them while the clay is still soft.</p>
      <p>Then they go into the kiln for a long firing, and the fire marks each one a little differently. That's why there's only ever one of each.</p>
      <p>Here's what you can expect from me: a note when a kiln is unloaded and new work goes up, so the list sees it first, and now and then a story from the studio. Nothing more than that.</p>
      <p>If you ever have a question about a piece, just reply to this email. It comes straight to me.</p>
    </div>
  </td></tr>

  <!-- Signature -->
  <tr><td class="pad" style="background:#fbf8f3;padding:20px 56px 48px;">
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
      <td style="padding-right:14px;vertical-align:middle;"><img src="https://milzyceramics.com/email/mark.png" width="36" alt="" style="width:36px;height:auto;"></td>
      <td class="serif" style="vertical-align:middle;font-family:'Fraunces',Georgia,serif;font-style:italic;font-weight:300;font-size:22px;color:#241f1b;">Miles</td>
    </tr></table>
  </td></tr>

  <!-- Up close -->
  <tr><td class="pad" style="background:#fbf8f3;border-top:1px solid #e8dfd1;padding:44px 56px 22px;">
    <p class="sans" style="margin:0 0 22px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:11px;font-weight:500;letter-spacing:0.16em;text-transform:uppercase;color:#6d655c;">Up close</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td class="col" width="33%" valign="top" style="padding-right:10px;">
        <img src="https://milzyceramics.com/email/up-close-1.jpg" width="152" height="152" alt="Carved lines in a fired stoneware surface" style="width:152px;height:152px;">
        <p class="sans" style="margin:12px 0 0;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.5;color:#241f1b;">Thrown on the wheel, then carved or cut into facets.</p>
      </td>
      <td class="col" width="33%" valign="top" style="padding:0 5px;">
        <img src="https://milzyceramics.com/email/up-close-2.jpg" width="152" height="152" alt="Glaze breaking over the rim of a pot" style="width:152px;height:152px;">
        <p class="sans" style="margin:12px 0 0;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.5;color:#241f1b;">Glazes mixed by hand in the studio, never from a jar.</p>
      </td>
      <td class="col" width="33%" valign="top" style="padding-left:10px;">
        <img src="https://milzyceramics.com/email/up-close-3.jpg" width="152" height="152" alt="Close-up of a fired stoneware surface" style="width:152px;height:152px;">
        <p class="sans" style="margin:12px 0 0;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:13px;line-height:1.5;color:#241f1b;">Fired for three days, so no two come out alike.</p>
      </td>
    </tr></table>
  </td></tr>

  <!-- Maker's mark -->
  <tr><td class="pad" style="background:#fbf8f3;padding:22px 56px 48px;">
    <img src="https://milzyceramics.com/email/maker-mark.jpg" width="488" alt="The MM mark, signed by hand on the foot of a pot" style="width:100%;max-width:488px;height:auto;">
    <p class="serif" style="margin:22px 0 0;font-family:'Fraunces',Georgia,serif;font-weight:300;font-size:20px;line-height:1.45;color:#241f1b;">Turn any piece over and you'll find the MM, signed by hand on the foot.</p>
  </td></tr>

  <!-- Call to action -->
  <tr><td align="center" class="pad" style="background:#241f1b;padding:52px 56px;">
    <p class="serif" style="margin:0 0 8px;font-family:'Fraunces',Georgia,serif;font-weight:300;font-size:30px;line-height:1.15;color:#f4eee4;">On the shelf now</p>
    <p class="sans" style="margin:0 0 28px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:15px;line-height:1.6;color:#d9cfbf;">One of each. When a piece sells, it's gone.</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center"><tr>
      <td class="btn" style="border-radius:999px;background:#f4eee4;">
        <a href="https://milzyceramics.com/collection/" style="display:inline-block;padding:16px 34px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:15px;font-weight:500;letter-spacing:0.01em;color:#241f1b;text-decoration:none;border-radius:999px;">Shop the collection</a>
      </td>
    </tr></table>
  </td></tr>

  <!-- Promises -->
  <tr><td style="padding:26px 8px 0;">
    <table role="presentation" class="promise" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
      <td width="33%" align="center" class="sans" style="padding:4px 6px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.5;color:#241f1b;">Food, dishwasher,<br>microwave and oven safe</td>
      <td width="34%" align="center" class="sans" style="padding:4px 6px;border-left:1px solid #d9cfbf;border-right:1px solid #d9cfbf;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.5;color:#241f1b;">Free shipping<br>in the US</td>
      <td width="33%" align="center" class="sans" style="padding:4px 6px;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.5;color:#241f1b;">Free returns<br>within 14 days</td>
    </tr></table>
  </td></tr>

  <!-- Footer -->
  <tr><td align="center" class="sans" style="padding:34px 24px 0;font-family:'DM Sans','Helvetica Neue',Arial,sans-serif;font-size:12px;line-height:1.8;color:#6d655c;">
    <a href="https://milzyceramics.com/collection/" style="color:#241f1b;text-decoration:none;">Shop</a> &nbsp;&middot;&nbsp;
    <a href="https://milzyceramics.com/studio/" style="color:#241f1b;text-decoration:none;">The studio</a> &nbsp;&middot;&nbsp;
    <a href="https://milzyceramics.com/learn/" style="color:#241f1b;text-decoration:none;">Learn</a> &nbsp;&middot;&nbsp;
    <a href="https://milzyceramics.com/care/" style="color:#241f1b;text-decoration:none;">Care</a><br><br>
    Handmade stoneware, thrown on the wheel.<br>
    Milzy Ceramics · Southern California<br>
    <a href="${UNSUBSCRIBE}" style="color:#6d655c;">Unsubscribe</a>
  </td></tr>

</table>
</td></tr>
</table>
</body>
</html>
`,
  };
}
