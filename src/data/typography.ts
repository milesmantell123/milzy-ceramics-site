// Typesetting for the Learn articles: curly quotes and apostrophes instead of
// straight typewriter marks, the way a printed book or magazine sets them.

const OPENERS = /[\s([{—–/-]/;

/** Curly quotes in plain text. */
export const smart = (text: string, prevChar = ' '): string => {
  let out = '';
  let prev = prevChar;
  const s = text.replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'");
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    const next = s[i + 1] ?? ' ';
    if (ch === "'") {
      out += /[\p{L}\p{N}.,!?]/u.test(prev) ? '’' : /[\p{L}\p{N}]/u.test(next) ? '‘' : '’';
    } else if (ch === '"') {
      out += OPENERS.test(prev) && !/\s/.test(next) ? '“' : '”';
    } else {
      out += ch;
    }
    prev = ch;
  }
  return out;
};

/** Curly quotes in HTML, leaving tags and their attributes alone. */
export const smartHtml = (html: string): string => {
  let prev = ' ';
  return html
    .split(/(<[^>]+>)/)
    .map((part) => {
      if (part.startsWith('<')) {
        // A quote right after an opening tag (<strong>"Hi") opens; after a closing tag it closes.
        if (!part.startsWith('</')) prev = ' ';
        return part;
      }
      const out = smart(part, prev);
      if (part.length) prev = part[part.length - 1];
      return out;
    })
    .join('');
};

/** A URL-safe id for a heading. */
export const slugify = (text: string) =>
  text
    .replace(/<[^>]+>/g, '')
    .replace(/&[a-z#0-9]+;/gi, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
