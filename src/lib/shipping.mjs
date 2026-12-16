// The shipping choices for an order, worked out from shop.json. One place for
// the rules, used by the bag, the piece pages, Stripe's checkout page and the
// Apple Pay / Google Pay sheet, so they always agree:
//   - ground shipping is always free;
//   - Priority Mail costs shop.priority.price;
//   - when the pieces add up to shop.freePriorityOver or more, Priority is
//     free, and it is the only choice (nobody would pick the slower one).
// The first choice is the default, and it is always free: the Apple Pay sheet
// opens before the buyer picks, so its opening total must not need shipping.
// `shop` is passed in so this file works in the browser and on the server.

export function shippingOptions(shop, subtotal) {
  const opt = (id, s, free) => ({
    id,
    // name: plain, for Stripe's checkout page (it shows "Free" by itself).
    // label: for the Apple Pay / Google Pay sheet and the site.
    name: s.label,
    label: free ? s.freeLabel ?? s.label : s.label,
    price: free ? 0 : s.price,
    minDays: s.minDays,
    maxDays: s.maxDays,
  });
  const ground = opt('ground', shop.shipping, shop.shipping.price === 0);
  if (!shop.priority) return [ground];
  if (freePriority(shop, subtotal)) return [opt('priority', shop.priority, true)];
  return [ground, opt('priority', shop.priority, false)];
}

// The choice with this id for this order, or undefined if it isn't offered.
export const shippingOption = (shop, subtotal, id) => shippingOptions(shop, subtotal).find((o) => o.id === id);

export const freePriority = (shop, subtotal) =>
  !!shop.priority && shop.freePriorityOver > 0 && subtotal >= shop.freePriorityOver;

// How much more to spend for free Priority, or 0 if already there (or off).
export const awayFromFreePriority = (shop, subtotal) =>
  !shop.priority || !(shop.freePriorityOver > 0) ? 0 : Math.max(0, shop.freePriorityOver - subtotal);
