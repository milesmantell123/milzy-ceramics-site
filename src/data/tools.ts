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
  { title: 'The wheel', tools: [] },
  { title: 'Throwing and trimming', tools: [] },
  { title: 'Clay', tools: [] },
  { title: 'In the glaze room', tools: [] },
  { title: 'What I wear', tools: [] },
  { title: 'Around the studio', tools: [] },
];

export const liveToolGroups = toolGroups.filter((g) => g.tools.length > 0);
export const hasAffiliateLinks = toolGroups.some((g) => g.tools.some((t) => t.link && t.affiliate));
