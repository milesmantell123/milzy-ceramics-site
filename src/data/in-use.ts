// "At home" photos. Each piece is Miles's own studio photo, cut out and set into a
// digitally made room in Canva (Dec 2026). The pots are unaltered; the rooms are mockups.
export interface InUse {
  slug: string;
  src: string;
  scene: string;
}

export const inUse: InUse[] = [
  { slug: 'mug-cobalt-3', src: '/images/in-use/mug-cobalt-3.jpg', scene: 'on an oak table in morning light' },
  { slug: 'matcha-bowl-oribe-2', src: '/images/in-use/matcha-bowl-oribe-2.jpg', scene: 'on a low tea table' },
  { slug: 'serving-bowl-cobalt', src: '/images/in-use/serving-bowl-cobalt.jpg', scene: 'on a linen-covered dinner table' },
  { slug: 'small-vase-ash', src: '/images/in-use/small-vase-ash.jpg', scene: 'on a walnut sideboard' },
  { slug: 'handleless-cup-tidepool', src: '/images/in-use/handleless-cup-tidepool.jpg', scene: 'on a stone windowsill' },
  { slug: 'canister-cobalt', src: '/images/in-use/canister-cobalt.jpg', scene: 'on a kitchen table' },
];

export const inUseFor = (slug: string) => inUse.find((x) => x.slug === slug);
