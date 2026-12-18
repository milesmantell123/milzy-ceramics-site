// Small helpers for Google Analytics shopping events. Analytics only loads on
// the live site and not for Miles's own browsers (see Base.astro), so these
// do nothing elsewhere. Item ids match the Google Shopping feed (MILZY-NNN).

export type GaPiece = { slug: string; name: string; price: number; number?: string };

export function gaItem(p: GaPiece) {
  const number = p.number ?? p.name.match(/No\.\s*(\d+)/)?.[1];
  return { item_id: number ? `MILZY-${number}` : p.slug, item_name: p.name.replace(/,\s*No\.\s*\d+$/, ''), price: p.price };
}

export function track(event: string, pieces: GaPiece[], extra: Record<string, unknown> = {}) {
  const gtag = (window as any).gtag;
  if (!gtag || !pieces.length) return;
  gtag('event', event, {
    currency: 'USD',
    value: pieces.reduce((sum, p) => sum + p.price, 0),
    items: pieces.map(gaItem),
    ...extra,
  });
}
