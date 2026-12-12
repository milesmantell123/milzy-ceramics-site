// A short size note for search titles ("12 oz", "6 in tall"), taken from
// the piece's size text. Shared by the piece pages and the Google feed.
export function sizeNote(size) {
  const t = size ?? '';
  const oz = t.match(/(\d+(?:\.\d+)?)\s*oz/i);
  if (oz) return `${oz[1]} oz`;
  const tall = t.match(/(\d+(?:\.\d+)?)\s*in\.?\s*tall/i);
  if (tall) return `${tall[1]} in tall`;
  const wide = t.match(/(\d+(?:\.\d+)?)\s*in\.?\s*(?:wide|opening)/i);
  return wide ? `${wide[1]} in wide` : '';
}
