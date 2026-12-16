// The Learn section.
//
// The first eight entries are essays with their own pages in src/pages/learn/.
// Entries with a `published` date are buyer questions whose text lives in
// src/articles/<slug>.astro. They are built by src/pages/learn/[slug].astro
// only once their date has arrived, so they go live one at a time, twice a
// week. A scheduled rebuild every Tuesday and Friday (.github/workflows/weekly-publish.yml)
// makes each one appear on its date with no further work.

export interface Faq {
  q: string;
  a: string;
}

export interface ArticleEntry {
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  minutes: number;
  /** Search result title, when it should differ from the page heading. */
  seoTitle?: string;
  /** Meta description for search results, when it should differ from the summary. */
  description?: string;
  /** YYYY-MM-DD. The article is not built before this date (UTC). */
  published?: string;
  /** The photo at the top: a piece's slug, or a studio photo path (see src/data/photos.ts). */
  hero: string;
  /** Which of the hero piece's photos to show, 1 or 2. Defaults to 1. */
  heroN?: 1 | 2;
  /** "The short answer" box at the top. Defaults to the first quick answer. */
  short?: string;
  /** Short answers shown at the end of the article and marked up for Google. */
  faqs?: Faq[];
}

export const articles: ArticleEntry[] = [
  {
    slug: 'soda-firing',
    hero: 'tall-mug-oribe',
    heroN: 2,
    title: 'What is soda firing?',
    subtitle: 'Soda-fired pottery, explained',
    seoTitle: 'What Is Soda Firing? Soda-Fired Pottery and Ceramics Explained',
    summary:
      'How a cloud of vaporised soda turns bare clay into glaze, what soda-fired ceramics look like, and why no two pieces from the same kiln are alike.',
    description:
      'What is soda firing? A potter explains how soda-fired ceramics are made, what the orange flashing and glassy surface come from, soda vs salt and wood firing, and how to care for it.',
    short:
      'Soda firing is a way of firing pottery where soda ash is sprayed into a kiln at its hottest, around 2,350\u00b0F. The soda turns to vapour, rides the flame through the kiln, and melts into the clay surface as a thin glaze, leaving glossy patches and warm orange flashing wherever the fire reached. No two soda-fired pieces come out alike.',
    minutes: 8,
    faqs: [
      { q: 'What is soda firing?', a: 'A high-temperature firing in which soda ash (sodium carbonate) or baking soda is introduced into the kiln near its peak temperature. The vapour reacts with the silica in the clay to form a thin, glassy glaze, unevenly, wherever the flame carries it.' },
      { q: 'What does soda-fired pottery look like?', a: 'Glossy, orange-peel textured patches where soda landed thickly, warm orange and rust flashing on bare clay, and drier, paler areas where the flame did not reach. The pattern follows the path of the fire, so every piece is different.' },
      { q: 'What is the difference between salt and soda firing?', a: 'Both add sodium to a hot kiln to glaze the clay. Salt firing uses common salt and gives off chlorine fumes. Soda firing uses sodium carbonate or bicarbonate, which avoids those fumes and tends to give a softer, more varied surface.' },
      { q: 'Is soda-fired pottery food safe?', a: 'Soda-fired stoneware is fired to around cone 10, which makes the clay dense and the surface well melted. Pieces are food safe when the maker uses stable, lead-free glazes on surfaces food touches. Every Milzy Ceramics piece is food, dishwasher and microwave safe.' },
      { q: 'Why is soda-fired pottery more expensive?', a: 'The firings are long and hands-on, a potter has to watch and feed the kiln for many hours, and results are unpredictable, so some pieces do not come out well enough to sell. Every successful piece is one of a kind.' },
    ],
  },
  {
    slug: 'faceting',
    hero: '/images/studio/learn-facet.jpg',
    title: 'Cut while soft',
    subtitle: 'The craft of faceting',
    summary:
      'Why a round pot is cut into planes, and how those edges catch the glaze and the flame.',
    minutes: 4,
  },
  {
    slug: 'stoneware',
    hero: '/images/studio/learn-stoneware.jpg',
    title: 'Stoneware at cone 10',
    subtitle: 'What the numbers mean',
    summary:
      'Earthenware, stoneware and porcelain, what a pyrometric cone is, and why a high firing makes a pot you can use every day.',
    minutes: 5,
  },
  {
    slug: 'reading-the-surface',
    hero: 'handleless-cup-tidepool-2',
    title: 'How to read a pot',
    subtitle: 'The marks of the fire',
    summary:
      'A short field guide to the marks a soda kiln leaves behind, so you can see where the flame went and how a surface came to be.',
    minutes: 5,
  },
  {
    slug: 'oribe-and-shino',
    hero: 'matcha-bowl-oribe-2',
    title: 'Oribe, four hundred years on',
    subtitle: 'Where the green glaze comes from',
    summary:
      'The copper green glaze named after a sixteenth century tea master, its white sibling Shino, and why both still feel at home in a modern kiln.',
    minutes: 5,
  },
  {
    slug: 'tea-vessels',
    hero: '/images/studio/hero-tea-bowl.jpg',
    title: 'Yunomi and chawan',
    subtitle: 'A guide to Japanese tea vessels',
    summary:
      'The everyday tea cup and the tea bowl for matcha: what each one is for, how they differ, and how to choose.',
    minutes: 4,
  },
  {
    slug: 'potters-to-know',
    hero: '/images/studio/studio-tilt.jpg',
    title: 'Potters worth knowing',
    subtitle: 'The tradition behind the work',
    summary:
      'The potters, books and museums that shaped functional, fire-marked pottery, and where to see great work in Southern California.',
    minutes: 6,
  },
  {
    slug: 'choosing-a-mug',
    hero: '/images/studio/hero-mug.jpg',
    title: 'Choosing a handmade mug',
    subtitle: 'What to look for',
    summary:
      'Weight, handle, lip and volume. A few simple things to check so the mug you buy becomes the one you reach for every morning.',
    minutes: 4,
  },

  // Buyer questions. All 11 released together on 2026-12-14 (Miles's choice).
  {
    slug: 'is-handmade-pottery-food-safe',
    hero: 'mug-bone-3',
    title: 'Is handmade pottery food safe?',
    subtitle: 'Lead, glaze and what to ask',
    seoTitle: 'Is Handmade Pottery Food Safe? Lead, Glazes and What to Ask',
    summary:
      'What makes a glaze safe to eat and drink from, where the worry about lead comes from, and the four questions that tell you whether a piece is safe.',
    description:
      'Is handmade pottery safe to eat and drink from? A potter explains lead in glazes, why firing temperature matters, and four questions to ask before you buy.',
    minutes: 6,
    published: '2026-12-14',
    faqs: [
      { q: 'Is handmade pottery safe to drink from?', a: 'Yes, when it is made with a stable, lead-free glaze and fired to the right temperature. High-fired stoneware and porcelain from a potter who can tell you what is in the glaze is as safe as any tableware.' },
      { q: 'Does handmade pottery have lead in it?', a: 'Most modern studio pottery in the US is lead free. Lead is mainly a concern with some old, imported, low-fired or decorative pottery. The simplest way to know is to ask the potter whether their glazes contain lead.' },
      { q: 'How can I tell if pottery is food safe?', a: 'Ask the maker whether the glazes contain lead, what temperature the work is fired to, and whether the food surface is glazed. Be cautious with pieces labelled decorative, very old pottery, and glazes that turn dull or chalky after washing.' },
      { q: 'Are Milzy Ceramics pieces food safe?', a: 'Yes. Every glaze is mixed by hand from lead-free materials, no commercial glazes are used, and every piece is stoneware fired to cone 10. All pieces are food, dishwasher and microwave safe.' },
    ],
  },
  {
    slug: 'dishwasher-and-microwave-safe-pottery',
    hero: 'mug-cobalt-4',
    short:
      'High-fired stoneware and porcelain, from a potter who says so, can usually go in both the dishwasher and the microwave. Low-fired pottery, pieces with metallic glazes or gold lustre, and anything the maker has not tested are the exceptions. When in doubt, ask, and when you cannot ask, hand wash and use the kettle.',
    title: 'Can handmade mugs go in the dishwasher and microwave?',
    subtitle: 'Everyday care, plainly',
    seoTitle: 'Is Handmade Pottery Dishwasher and Microwave Safe?',
    summary:
      'Which handmade pottery can go in the dishwasher and the microwave, why some mugs get hot, and the habits that keep a glaze looking new for years.',
    description:
      'Can handmade pottery go in the dishwasher or microwave? How to tell before you buy, why some mugs get hot in the microwave, and how to make them last.',
    minutes: 5,
    published: '2026-12-14',
    faqs: [
      { q: 'Can handmade mugs go in the dishwasher?', a: 'High-fired stoneware and porcelain mugs usually can, if the maker says so. Over many years a dishwasher can slowly dull a glaze, so hand washing the pieces you love most keeps them looking new longest.' },
      { q: 'Why does my mug get hot in the microwave?', a: 'The clay is absorbing moisture, or the glaze contains a lot of metal. Low-fired, porous clay heats up because of the water inside it. Well-fired stoneware absorbs almost nothing and behaves much like a shop-bought mug.' },
      { q: 'Can stoneware go in the microwave?', a: 'High-fired stoneware without metallic lustre or gold trim is generally microwave safe. Avoid moving it straight from the freezer into the microwave.' },
      { q: 'Are Milzy Ceramics pieces dishwasher and microwave safe?', a: 'Yes. Every piece is stoneware fired to cone 10, with no metallic lustre, and is food, dishwasher and microwave safe. Hand washing is suggested but not required.' },
    ],
  },
  {
    slug: 'why-handmade-mugs-cost-more',
    hero: 'mug-ember',
    title: 'Why do handmade mugs cost more?',
    subtitle: 'And are they worth it',
    seoTitle: 'Why Are Handmade Mugs So Expensive? A Potter Explains',
    summary:
      'Every step a handmade mug goes through, from wedging the clay to a three-day firing, what you get for the price, and when handmade is worth it.',
    description:
      'Why is handmade pottery so expensive? A potter walks through every step of making a mug, the losses in the kiln, and what you get for the price.',
    minutes: 5,
    published: '2026-12-14',
    faqs: [
      { q: 'Why is handmade pottery so expensive?', a: 'Each piece is formed, trimmed, handled, glazed and fired by hand over several weeks, some pieces are lost in drying and firing, and high-temperature firing uses a lot of fuel. You are paying for skilled hours and a one-of-one object.' },
      { q: 'How much does a handmade mug cost?', a: 'Handmade mugs from independent potters commonly cost between about $40 and $100, depending on size, technique and firing. Wood and soda fired work often sits at the higher end because the firings are long and unpredictable.' },
      { q: 'Is handmade pottery worth it?', a: 'For pieces you use every day and want to keep for years, yes. High-fired handmade stoneware is durable, one of a kind, and made by someone who can tell you exactly how it was made.' },
    ],
  },
  {
    slug: 'how-to-choose-a-matcha-bowl',
    hero: 'matcha-bowl-tidepool-2',
    title: 'How to choose a matcha bowl',
    subtitle: 'Size, shape and what to look for',
    seoTitle: 'How to Choose a Matcha Bowl: Size, Shape and Material',
    summary:
      'Do you need a matcha bowl, what size to buy, wide or tall, spout or no spout, and what to check inside before you buy.',
    description:
      'Choosing a matcha bowl (chawan)? What size to buy, wide vs tall shapes, spouts, the best material, and whether matcha bowls are dishwasher safe.',
    minutes: 5,
    published: '2026-12-14',
    faqs: [
      { q: 'Do you need a matcha bowl?', a: 'Not strictly, but it helps. A matcha bowl gives the bamboo whisk room to move, which makes smooth, frothy tea much easier than in a mug.' },
      { q: 'What size should a matcha bowl be?', a: 'Traditional chawan are around 4.5 to 5 inches across and about 3 inches tall. For matcha lattes, choose one that holds at least 8 ounces so there is room for milk.' },
      { q: 'What is the best material for a matcha bowl?', a: 'High-fired stoneware is the most practical. It is heavy enough to stay still while you whisk, holds heat well, and is durable enough for daily use.' },
      { q: 'Are matcha bowls dishwasher safe?', a: 'High-fired stoneware bowls usually are. Raku and antique bowls are not. Many tea drinkers simply rinse their bowl in warm water and let it air dry.' },
    ],
  },
  {
    slug: 'crazing-in-mugs',
    hero: 'yunomi-ash',
    title: 'Crazing: what are the fine lines in my mug?',
    subtitle: 'And is it still safe',
    seoTitle: 'Crazing in Mugs and Pottery: What It Is and Is It Safe?',
    summary:
      'Why a glaze crazes, how crazing differs from crackle and from a real crack, and when a crazed mug is fine to use.',
    description:
      'Fine lines in your mug glaze? What crazing is, how it differs from crackle glaze and a real crack, whether crazed pottery is safe, and how to care for it.',
    minutes: 5,
    published: '2026-12-14',
    faqs: [
      { q: 'What is crazing in pottery?', a: 'Crazing is a network of fine lines in the glaze, caused when the glaze shrinks more than the clay as a pot cools. The lines are in the glaze only, and the clay underneath is usually sound.' },
      { q: 'Is crazed pottery safe to drink from?', a: 'On dense, high-fired stoneware or porcelain that is washed in hot water, crazing is mainly a cleanliness consideration. On porous low-fired pottery, liquid can seep in, so those pieces are better kept for decoration. Retire any piece whose lines stain dark or smell after washing.' },
      { q: 'What is the difference between crazing and a crack?', a: 'Crazing is a web of shallow lines in the glaze. A crack runs through the clay, usually as a single line, may leak, and makes the pot sound dull when tapped. A cracked mug should be retired.' },
    ],
  },
  {
    slug: 'can-stoneware-go-in-the-oven',
    hero: 'serving-bowl-bone',
    title: 'Can stoneware go in the oven?',
    subtitle: 'Heat, cold and how to avoid cracks',
    seoTitle: 'Can Stoneware Go in the Oven? How to Avoid Cracks',
    summary:
      'Why the oven is not the problem but sudden temperature changes are, and seven simple rules for going from oven to table safely.',
    description:
      'Can stoneware go in the oven? Yes, with a few rules. How thermal shock cracks pottery and how to go from fridge to oven to table safely.',
    minutes: 4,
    published: '2026-12-14',
    faqs: [
      { q: 'Can stoneware go in the oven?', a: 'Yes, if the maker says it is oven safe. Stoneware is fired far hotter than any home oven. The risk is sudden temperature change, so start with the dish at room temperature.' },
      { q: 'Can stoneware go from the fridge to the oven?', a: 'Not directly. Let it sit out for 20 to 30 minutes first, and avoid putting a cold dish into a very hot oven.' },
      { q: 'Can stoneware go on the stovetop?', a: 'No. Stoneware is not designed for direct flame or a burner, which heats one spot far too quickly.' },
      { q: 'Are Milzy Ceramics pieces oven safe?', a: 'Yes. All pieces are stoneware fired to cone 10 and are oven, microwave and dishwasher safe. Avoid sudden temperature changes.' },
    ],
  },
  {
    slug: 'pottery-gifts',
    hero: 'canister-cobalt-2',
    title: 'Handmade pottery gifts',
    subtitle: 'Including the ninth anniversary',
    seoTitle: 'Handmade Pottery Gifts: Ideas for Him, Her and the 9th Anniversary',
    summary:
      'How to choose a ceramic gift for a coffee drinker, a tea drinker, a cook or someone who has everything, and why pottery is the ninth anniversary gift.',
    description:
      'Handmade pottery gift ideas for coffee and tea lovers, cooks and hosts, plus why pottery is the traditional 9th anniversary gift and mistakes to avoid.',
    minutes: 4,
    published: '2026-12-14',
    faqs: [
      { q: 'What is the 9th anniversary gift?', a: 'Pottery is the traditional ninth wedding anniversary gift, sometimes paired with willow. A pair of handmade mugs or cups is a classic choice.' },
      { q: 'What is a good pottery gift for someone who has everything?', a: 'A vase. It needs no sizing, fits any home, and a handmade one is impossible to duplicate.' },
      { q: 'Is pottery a good gift?', a: 'Yes. Handmade pottery is used every day, lasts for decades, and is one of a kind. Check that pieces meant for food are food safe.' },
    ],
  },
  {
    slug: 'stoneware-vs-ceramic-vs-porcelain',
    hero: 'tumbler-oribe-2',
    title: 'Stoneware vs ceramic vs porcelain',
    subtitle: 'A buyer’s comparison',
    seoTitle: 'Stoneware vs Ceramic vs Porcelain: Which Is Best for Everyday Use?',
    summary:
      'Which is most durable, safest and best for everyday mugs and dishes, and what the labels actually mean.',
    description:
      'Stoneware vs ceramic vs porcelain: durability, safety, weight, dishwasher and microwave use compared, and which to choose for everyday mugs and dishes.',
    minutes: 5,
    published: '2026-12-14',
    faqs: [
      { q: 'Is stoneware the same as ceramic?', a: 'Stoneware is a type of ceramic. Ceramic is the umbrella term for fired clay, which includes earthenware, stoneware and porcelain.' },
      { q: 'Which is more durable, stoneware or porcelain?', a: 'Both are far tougher than earthenware. Stoneware’s thicker walls make it the most forgiving of everyday knocks. Porcelain is very hard but thin rims can chip.' },
      { q: 'Is stoneware or ceramic better for dinnerware?', a: 'For everyday use, high-fired stoneware is usually the better choice: dense, chip resistant, holds heat, and generally safe in the dishwasher, microwave and oven.' },
    ],
  },
  {
    slug: 'how-to-tell-if-pottery-is-handmade',
    hero: 'handleless-cup-oribe',
    title: 'How to tell if pottery is handmade',
    subtitle: 'Seven things to look for',
    seoTitle: 'How to Tell if Pottery Is Handmade: 7 Signs to Look For',
    summary:
      'Thrown, hand built or slip cast: how to read the foot, the throwing lines, the handle and the glaze to know what you are buying.',
    description:
      'How to tell handmade pottery from mass-produced: check the foot, throwing lines, seams, handle, glaze and weight, and what to ask the maker.',
    minutes: 4,
    published: '2026-12-14',
    faqs: [
      { q: 'How can you tell if pottery is handmade?', a: 'Look at the foot for trimming marks and a maker’s mark, feel for throwing lines inside, check for mould seams, and compare pieces: handmade ones vary slightly in size, weight and glaze.' },
      { q: 'What is slip cast pottery?', a: 'Pottery made by pouring liquid clay into a plaster mould. It produces identical pieces and is how most factory ceramics are made.' },
      { q: 'Is the Milzy Ceramics work handmade?', a: 'Yes. Every piece is thrown on the wheel by hand, trimmed, signed by hand with the MM mark, and soda fired to cone 10 in Southern California.' },
    ],
  },
  {
    slug: 'remove-stains-from-ceramic-mugs',
    hero: 'mug-bone',
    title: 'How to remove coffee and tea stains from ceramic mugs',
    subtitle: 'Gentle methods that work',
    seoTitle: 'How to Remove Coffee and Tea Stains From Ceramic Mugs',
    summary:
      'Baking soda, an oxygen soak and vinegar: three gentle ways to clean a stained mug, what to avoid, and how to keep a handmade glaze looking new.',
    description:
      'Remove coffee and tea stains from ceramic mugs with baking soda, an oxygen soak or vinegar. What works, what damages glaze, and how to prevent stains.',
    minutes: 4,
    published: '2026-12-14',
    faqs: [
      { q: 'How do you get coffee stains out of a ceramic mug?', a: 'Rub the inside with a paste of baking soda and a little water, leave it a few minutes, then rinse. For heavy stains, soak overnight in hot water with an oxygen-based cleaner or a denture tablet.' },
      { q: 'Does vinegar clean coffee stains?', a: 'Vinegar is best for chalky white mineral film from hard water. For brown coffee and tea stains, baking soda or an oxygen soak works better.' },
      { q: 'What should you not use on a ceramic mug?', a: 'Avoid steel wool, scouring pads and harsh powdered cleansers. They can scratch or dull the glaze and leave grey metal marks.' },
    ],
  },
  {
    slug: 'choosing-a-vase-for-flowers',
    hero: 'small-vase-ash',
    title: 'Choosing a ceramic vase for flowers',
    subtitle: 'Height, opening and shape',
    seoTitle: 'How to Choose a Ceramic Vase for Flowers: Size and Shape Guide',
    summary:
      'The simple height rule florists use, why the opening matters more than the size, and which shapes suit which flowers.',
    description:
      'How to choose a vase for flowers: the height rule florists use, opening sizes, which shapes suit tulips, branches and bunches, and does ceramic hold water.',
    minutes: 4,
    published: '2026-12-14',
    faqs: [
      { q: 'How tall should flowers be compared to the vase?', a: 'A common rule is that flowers should stand about one and a half to two times the height of the vase.' },
      { q: 'Do ceramic vases hold water?', a: 'Glazed or high-fired stoneware vases hold water. Low-fired unglazed pottery can slowly seep, so test it on a plate first and use a felt pad on wood.' },
      { q: 'What vase is best for a single flower?', a: 'A bud vase or narrow-necked vase with an opening of about 1 to 2 inches holds a single stem upright on its own.' },
    ],
  },
];

// Netlify deploy previews (and SHOW_ALL_ARTICLES=1 locally) show every article,
// so new ones can be read before their date. The live site follows the dates.
const showAll = process.env.CONTEXT === 'deploy-preview' || process.env.SHOW_ALL_ARTICLES === '1';

/** True once an article's date has arrived. Essays without a date are always live. */
export const isLive = (a: ArticleEntry, now = Date.now()) =>
  showAll || !a.published || new Date(`${a.published}T00:00:00Z`).getTime() <= now;

/**
 * What the Learn page and sitemap show: newest buyer questions first, then the
 * studio essays in their usual order. Unreleased articles are left out.
 */
export const liveArticles: ArticleEntry[] = [
  ...articles
    .filter((a) => a.published && isLive(a))
    .sort((a, b) => b.published!.localeCompare(a.published!)),
  ...articles.filter((a) => !a.published),
];
