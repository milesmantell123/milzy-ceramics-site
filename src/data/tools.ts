// Studio tools page (/tools/). Only list tools Miles actually uses, and only
// state facts he has given about them.
//
// `link` goes to where a reader can see the tool (the maker, or a pottery
// supplier when the maker sells only through shops). When a brand gives the
// studio an affiliate or referral link, swap it in and set `affiliate: true`:
// the disclosure note at the top of the page then appears on its own, and
// the link is marked rel="sponsored". `code` shows a reader discount code.

export interface Tool {
  id: string; // anchor on the page, e.g. /tools/#brent-cxc
  name: string;
  maker: string; // who makes it, shown small above the name
  why: string[]; // short paragraphs in Miles's voice
  link?: { href: string; label: string };
  affiliate?: boolean;
  code?: string;
}

export interface ToolGroup {
  id: string;
  title: string;
  intro: string;
  tools: Tool[];
}

export const toolGroups: ToolGroup[] = [
  {
    id: 'the-wheel',
    title: 'The wheel',
    intro: 'Every pot in the shop starts as a lump of clay on this wheel.',
    tools: [
      {
        id: 'brent-cxc',
        name: 'Brent CXC wheel',
        maker: 'Brent, by AMACO',
        why: [
          'This is the wheel I throw every piece on. It has the power to center a big lump of clay without bogging down, and I trim on it too.',
        ],
        link: { href: 'https://www.theceramicshop.com/product/758/brent-cxc-pottery-wheel/', label: 'See the Brent CXC' },
      },
    ],
  },
  {
    id: 'throwing-and-trimming',
    title: 'Throwing and trimming',
    intro: 'The hand tools that shape the walls, cut the feet and finish each piece.',
    tools: [
      {
        id: 'mudtools',
        name: 'Mudtools',
        maker: 'Mudtools',
        why: ['The ribs and tools I reach for on almost every pot, to shape the walls and smooth them while they are still on the wheel.'],
        link: { href: 'https://mudtools.com/', label: 'See Mudtools' },
      },
      {
        id: 'hsin-chuen-7s',
        name: 'Hsin Chuen 7S trimming tool',
        maker: 'Hsin Chuen',
        why: [
          'My go-to for trimming feet. The S shape gets into curves a straight blade cannot reach, so I can cut a clean foot on bowls and cups. Every foot it cuts is the one I sign by hand with the MM.',
        ],
        link: { href: 'https://kruegerpottery.com/products/hsin-trimmer', label: 'See Hsin trimming tools' },
      },
      {
        id: 'shimpo-banding-wheels',
        name: 'Shimpo banding wheels, small and large',
        maker: 'Nidec Shimpo',
        why: [
          'The heavy blue turntables you see in my videos. They are heavy, so they spin smooth and keep going with a light push. I use them for handles, finishing and turning a piece while I look it over.',
        ],
        link: {
          href: 'https://www.nidec.com/en/products/other-products/pottery-product-equipment/banding-wheels/NSCJ-HandTurning/',
          label: 'See Shimpo banding wheels',
        },
      },
    ],
  },
  {
    id: 'clay',
    title: 'Clay',
    intro: 'What every piece is made of.',
    tools: [
      {
        id: 'custom-clay',
        name: 'Custom clay body',
        maker: 'Made for the studio',
        why: [
          'I do not use a stock clay off the shelf. The clay is a custom body made for my work, and it is the bare clay you see flash warm orange wherever the glaze stops.',
        ],
      },
    ],
  },
  {
    id: 'what-i-wear',
    title: 'What I wear',
    intro: 'Clay gets everywhere. These keep it off me and out of my lungs.',
    tools: [
      {
        id: 'carhartt',
        name: 'Carhartt apron and overalls',
        maker: 'Carhartt',
        why: ['Heavy canvas that takes wet clay all day and comes out of the wash ready to go again.'],
        link: { href: 'https://www.carhartt.com/product/106667/firm-duck-apron', label: 'See Carhartt aprons' },
      },
      {
        id: 'dust-mask',
        name: 'Disposable dust mask',
        maker: 'From the hardware store',
        why: ['The simple white masks you can pick up at Home Depot. I put one on whenever there is dry clay dust in the air: sanding or sweeping up.'],
      },
    ],
  },
];

export const allTools = toolGroups.flatMap((g) => g.tools);
export const hasAffiliateLinks = allTools.some((t) => t.link && t.affiliate);
