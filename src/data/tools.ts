// Studio tools page (/tools/). Only list tools Miles actually uses.
// `link` stays empty until a brand gives us an affiliate or referral link;
// with no link the tool is still listed, just without a button.
// Set `affiliate: true` when the link earns the studio a commission.

export interface Tool {
  name: string; // what it is, e.g. "Shimpo VL-Whisper wheel"
  why: string; // one or two plain sentences in Miles's voice
  link?: string;
  affiliate?: boolean;
  code?: string; // discount code a brand gives readers, if any
}

export interface ToolGroup {
  title: string;
  tools: Tool[];
}

export const toolGroups: ToolGroup[] = [
  {
    title: 'The wheel',
    tools: [
      {
        name: 'Brent CXC wheel',
        why: 'Every piece in the shop starts here. Strong, quiet and steady, from centering to trimming.',
      },
    ],
  },
  {
    title: 'Throwing and trimming',
    tools: [
      {
        name: 'Mudtools',
        why: 'The ribs and tools I use on almost every pot to shape and smooth the walls.',
      },
      {
        name: 'Hsin Chuen 7S shaped trimming tool',
        why: 'My go-to for trimming feet. The S shape gets into curves that a straight blade can’t reach.',
      },
      {
        name: 'Shimpo banding wheels, small and large',
        why: 'Heavy cast iron, so they spin smooth and keep going. I use them for handles, finishing and turning pieces while I work.',
      },
    ],
  },
  {
    title: 'Clay',
    tools: [
      {
        name: 'Custom clay body',
        why: 'A custom clay body made for my work, not a stock clay off the shelf.',
      },
    ],
  },
  {
    title: 'What I wear',
    tools: [
      {
        name: 'Carhartt apron and overalls',
        why: 'Clay gets everywhere. These hold up to it wash after wash.',
      },
      {
        name: 'Disposable dust mask',
        why: 'The simple white masks from the hardware store, worn whenever there is dry clay dust in the air.',
      },
    ],
  },
];

export const liveToolGroups = toolGroups.filter((g) => g.tools.length > 0);
export const hasAffiliateLinks = toolGroups.some((g) => g.tools.some((t) => t.link && t.affiliate));
