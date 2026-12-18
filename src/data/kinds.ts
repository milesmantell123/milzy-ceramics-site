// Words for the shop page of each kind (/collection/mugs/ and so on).
// These pages are what Google shows for searches like "handmade mugs", so
// each one has its own title, a short intro above the pieces, and a few
// plain paragraphs below them. Edit freely; keep it in Miles's own voice.

export interface Kind {
  slug: string;
  // Browser tab and Google title (the site adds "| Milzy Ceramics").
  title: string;
  // Big heading on the page.
  heading: string;
  // Google's grey text under the title. Around 150 characters.
  description: string;
  // One or two sentences under the heading.
  lede: string;
  // A few short paragraphs under the pieces. Plain HTML is fine.
  about: string[];
  // Learn articles to point to.
  reads: { href: string; label: string }[];
}

export const kinds: Record<string, Kind> = {
  mugs: {
    slug: 'mugs',
    title: 'Handmade Ceramic Mugs, Soda Fired Stoneware',
    heading: 'Mugs',
    description:
      'Handmade stoneware coffee mugs, thrown on the wheel and soda fired in Southern California. One of a kind, 8 to 16 oz, dishwasher and microwave safe.',
    lede: 'Coffee mugs thrown on the wheel, carved by hand and fired for three days. Each one is the only one.',
    about: [
      'Every mug here starts as the same white stoneware. I throw it on the wheel, add the handle, and often carve or facet the walls while the clay is still soft. Then it goes into a soda kiln for three days, where the flame and soda vapour turn the bare clay warm orange and leave a speckled skin on the glaze. No two come out the same, so the photos show the exact mug you get.',
      'Most hold 12 to 16 oz, enough for a full pour over or a big latte. The short ones hold about 8 oz, right for a cortado or a small tea. The size is listed on each mug.',
      'They go in the dishwasher and the microwave, and they are made from lead-free materials. Each mug is signed by hand with my MM on the foot.',
    ],
    reads: [
      { href: '/learn/choosing-a-mug/', label: 'How to choose a mug you will reach for every day' },
      { href: '/learn/why-handmade-mugs-cost-more/', label: 'Why handmade mugs cost more' },
      { href: '/learn/remove-stains-from-ceramic-mugs/', label: 'Getting coffee and tea stains out' },
    ],
  },
  'cups-and-tea': {
    slug: 'cups-and-tea',
    title: 'Handmade Tea Cups, Matcha Bowls and Yunomi',
    heading: 'Cups and tea',
    description:
      'Handmade handleless cups, yunomi, tumblers and matcha bowls in soda fired stoneware. Wheel thrown in Southern California, each one of a kind.',
    lede: 'Handleless cups, yunomi, tumblers and matcha bowls. Small enough to hold in both hands.',
    about: [
      'A cup without a handle asks you to hold it with both hands, and that changes how you drink from it. These are thrown on the wheel, then faceted or carved while the clay is soft, so the walls catch the flame differently on every side.',
      'Matcha bowls are wide enough to whisk in, with a foot you can hold. Yunomi are the tall Japanese tea cups for everyday green tea. Handleless cups and tumblers work for tea, water, wine or a short coffee. Most hold 8 to 12 oz.',
      'Everything is food safe, dishwasher safe and microwave safe, and signed by hand on the foot.',
    ],
    reads: [
      { href: '/learn/how-to-choose-a-matcha-bowl/', label: 'How to choose a matcha bowl' },
      { href: '/learn/tea-vessels/', label: 'Yunomi and chawan: a guide to Japanese tea vessels' },
    ],
  },
  bowls: {
    slug: 'bowls',
    title: 'Handmade Ceramic Bowls and Serving Bowls',
    heading: 'Bowls',
    description:
      'Handmade stoneware bowls, serving bowls and shallow dishes, wheel thrown and soda fired in Southern California. One of a kind and dishwasher safe.',
    lede: 'Small bowls for every day, serving bowls for the table, and shallow dishes for fruit or bread.',
    about: [
      'These bowls are thrown on the wheel and many are faceted, with flat panels cut into the wall with a wire while the clay is still soft. In the soda kiln the flame finds every edge, so the outside turns orange where the fire touched it and stays pale where it didn\'t. The inside is glazed for easy cleaning.',
      'Small bowls are about 5 in across, good for rice, yogurt or ice cream. Serving bowls run 5.5 to 7 in, and shallow dishes up to 8 in. Exact sizes are on each piece.',
      'They are food safe, dishwasher and microwave safe, and fine in a warm oven if you start them in a cold one.',
    ],
    reads: [
      { href: '/learn/can-stoneware-go-in-the-oven/', label: 'Can stoneware go in the oven?' },
      { href: '/learn/dishwasher-and-microwave-safe-pottery/', label: 'Is handmade pottery dishwasher and microwave safe?' },
    ],
  },
  'vases-and-jars': {
    slug: 'vases-and-jars',
    title: 'Handmade Ceramic Vases, Canisters and Lidded Jars',
    heading: 'Vases and jars',
    description:
      'Handmade stoneware vases, canisters and lidded jars, wheel thrown and soda fired in Southern California. One of a kind pieces for flowers and the shelf.',
    lede: 'Flower vases, bud vases, canisters and lidded jars. Made to hold something, and to look right holding nothing.',
    about: [
      'Taller pots show the most of what the soda kiln does. The flame moves up and around them for three days, so one side can be bright orange and the other grey and speckled, with glaze running down the shoulders. That is why the photos show more than one side.',
      'Flower vases are 5 to 8 in tall, with openings narrow enough to hold a few stems upright. Canisters and lidded jars are for coffee, tea, salt, or whatever you want close at hand. The inside of every vase is glazed, so it holds water.',
      'Each piece is signed by hand with my MM on the foot.',
    ],
    reads: [
      { href: '/learn/choosing-a-vase-for-flowers/', label: 'How to choose a vase for flowers' },
      { href: '/learn/soda-firing/', label: 'What soda firing is, and why every piece is different' },
    ],
  },
  objects: {
    slug: 'objects',
    title: 'Handmade Ceramic Ashtrays, Shot Cups and Small Objects',
    heading: 'Objects',
    description:
      'Small handmade stoneware pieces: ashtrays, shot cups and objects for the shelf or desk. Soda fired in Southern California, each one of a kind.',
    lede: 'Ashtrays, shot cups and small things for a shelf, a desk or a bedside table.',
    about: [
      'Small pieces go into the kiln next to the big ones and get the same three days of fire. They make good first pieces, and good gifts.',
      'Every one is wheel thrown, soda fired, and signed by hand on the foot.',
    ],
    reads: [{ href: '/learn/pottery-gifts/', label: 'Handmade pottery gift ideas' }],
  },
};
