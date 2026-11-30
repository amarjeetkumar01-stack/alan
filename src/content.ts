/**
 * alann.site: every string on the site lives here. Full copy deck with sources: ../copy.md
 * Voice (from /brand voice rules measured on @alannnfx): lowercase line starts, short lines, no full stops at line
 * ends, colon labels ("note:"), no oxford comma, no em dashes, no ! ; … # * ~ symbols, no hype words.
 * Proper names keep their caps (AI, X, Claude, Kitlink in body is written "kitlink" on purpose, like Alan does).
 * X numbers are real public metrics read 30 Nov 2026 (IST). Refresh at build time or keep showMetrics=false.
 */
export const showMetrics = true; // views column in the works index. Set false if you can't refresh them.

export const profile = {
  name: "alan",
  handle: "@alannnfx",
  status: "open for ai launches",
  // hero meta, bottom left. Source: X bio "ghostwriter and building in AI | connecting brands with creators"
  meta: ["ghostwriter and building in AI", "connecting brands with creators", "founder of kitlink"],
  // hero h1 (small, under the giant name). Source: alann.site + his launch posts
  intro: "i help AI products get heard on X",
  marquee: "alan", // giant name, repeated in the hero marquee
  pfp: {
    density: "/media/pfp/pfp-density-1024.png",
    clean: "/media/pfp/pfp-1600-clean.png",
    cutout: "/media/pfp/pfp-1600-cutout.png",
    tile: "/media/pfp/pfp-tile-256.webp", // works centre tile: real pfp, face crop, untinted
    tile2x: "/media/pfp/pfp-tile-512.webp",
    eyeBar: [0.3625, 0.4637, 0.1288, 0.0325] as [number, number, number, number],
  },
  links: {
    x: "https://x.com/alannnfx",
    telegram: "https://t.me/Alan_Earn",
    telegramChannel: "https://t.me/alanncommunity",
    email: "alannnfx.business@gmail.com", // from the public X bio: confirm before shipping
  },
};

export const nav = [
  { label: "work", href: "#work" },
  { label: "ghostwriting", href: "#ghostwriting" },
  { label: "about", href: "#about" },
  { label: "contact", href: "#contact" },
];

/** Scroll-scrubbed statement under the hero. Each array item is one line. */
export const statement = {
  label: "what i do",
  lines: [
    "i test new AI models and tools every day",
    "then i explain them in plain words",
    "so people actually get it",
  ],
  // Source: X bio "works with 80+ AI brands". Alan's own public claim: confirm it is still true before shipping.
  proof: "80+ AI brands have trusted me with their launch",
};

export type Work = {
  slug: string;
  name: string;
  line: string; // the one line shown on the site, lowercase, taken from Alan's own launch post
  company?: string;
  category: "Models" | "Inference" | "Design" | "Robotics" | "Agents" | "Video" | "Creative tools" | "Voice AI" | "Identity";
  site: string;
  post: string;
  date: string; // ISO date of Alan's post
  oneLiner: string; // what the product is, from its own site
  angle: string; // the hook Alan used, from the post
  points: string[]; // 3 short bullets from the post
  brand: { bg: string; accent: string; dark: boolean };
  thumb: string; // 1600x1000 site screenshot (webp)
  thumbSmall: string; // 960x600
  media?: string; // image or video poster from the X post
  og?: string;
  logo: string;
  metrics?: { views: number; likes: number; replies: number; reposts: number; bookmarks: number; asOf: string };
  flag?: string; // note for Alan, not rendered
};

const M = (views: number, likes: number, replies: number, reposts: number, bookmarks: number) =>
  ({ views, likes, replies, reposts, bookmarks, asOf: "2026-11-30" }); // read from X on 2026-11-30 (IST)

/** New works, newest first. Order in the stack follows this array. */
export const works: Work[] = [
  {
    slug: "silkcompute", line: "run kimi k3.1 pro, deepseek and glm with 1M context through one api", name: "Silk Compute", category: "Inference",
    site: "https://silkcompute.com/", post: "https://x.com/alannnfx/status/2126009511165247867", date: "2026-11-26",
    oneLiner: "An LLM API for open models like Kimi, DeepSeek and GLM, compatible with OpenAI and Anthropic clients.",
    angle: "Kimi K3.1 Pro and other open models with 1M context, through one API.",
    points: ["Kimi K3.1 Pro, DeepSeek v4.1 Flash, GLM 5.3", "1M context", "Works with OpenCode, Cline and Cursor"],
    brand: { bg: "#FAFAF9", accent: "#B8693A", dark: false },
    thumb: "/media/thumbs/silkcompute.webp", thumbSmall: "/media/thumbs/silkcompute-960.webp",
    media: "/media/x-media/silkcompute.jpg", og: "/media/og/silkcompute-og.webp", logo: "/media/logos/silkcompute.svg",
    metrics: M(8200, 72, 6, 2, 29),
    flag: "Brand sells 'uncensored / abliterated' models. Fine to keep, but the card copy avoids that wording on purpose.",
  },
  {
    slug: "lutheos", line: "deepseek and glm models through a single api, pay only for what you use", name: "Lutheos", category: "Inference",
    site: "https://lutheos.com/", post: "https://x.com/alannnfx/status/2126179965033222617", date: "2026-11-27",
    oneLiner: "A private LLM API for DeepSeek and GLM models, OpenAI and Anthropic compatible, with zero data retention.",
    angle: "Open models through a single API, pay only for what you use.",
    points: ["DeepSeek and GLM variants", "Pay as you go", "Plugs into your coding tools"],
    brand: { bg: "#FFFFFF", accent: "#3C2424", dark: false },
    thumb: "/media/thumbs/lutheos.webp", thumbSmall: "/media/thumbs/lutheos-960.webp",
    media: "/media/x-media/lutheos.jpg", og: "/media/og/lutheos-og.webp", logo: "/media/logos/lutheos.svg",
    metrics: M(10362, 67, 8, 1, 9),
    flag: "Same 'abliterated' positioning as Silk Compute.",
  },
  {
    slug: "recursive", line: "a 40B coding model that runs on your macbook, your code stays on your machine", name: "Recursive", company: "Recursive (Flint)", category: "Models",
    site: "https://recursive.com/", post: "https://x.com/alannnfx/status/2112951299256058135", date: "2026-10-21",
    oneLiner: "Recursive self-improving AI that automates scientific discovery.",
    angle: "Flint: a 40B open weights coding model that runs on a MacBook Pro, built with help from its own AI research system.",
    points: ["40B coding model, open weights", "125+ tokens per second on a MacBook Pro", "Offline: your code stays on your machine"],
    brand: { bg: "#1D1B25", accent: "#8C8CC8", dark: true },
    thumb: "/media/thumbs/recursive.webp", thumbSmall: "/media/thumbs/recursive-960.webp",
    media: "/media/x-media/recursive.jpg", og: "/media/og/recursive-og.webp", logo: "/media/logos/recursive.png",
    metrics: M(3038, 26, 10, 1, 4),
  },
  {
    slug: "generalcompute", line: "gpus for prefill, memory first chips for token generation", name: "General Compute", category: "Inference",
    site: "https://www.generalcompute.com/", post: "https://x.com/alannnfx/status/2112600882923843666", date: "2026-10-20",
    oneLiner: "The inference cloud for alternative chips.",
    angle: "Adding Positron to its lineup: GPUs for prefill, memory first chips for token generation.",
    points: ["Atlas first, planned for Q1 2027", "Titan next, for bigger models and longer context", "Memory first chips for decoding"],
    brand: { bg: "#F3F7FD", accent: "#7B2BFC", dark: false },
    thumb: "/media/thumbs/generalcompute.webp", thumbSmall: "/media/thumbs/generalcompute-960.webp",
    logo: "/media/logos/generalcompute.png",
    metrics: M(2534, 11, 4, 0, 5),
    flag: "No og:image on their site and no media on the post: thumbnail is a site screenshot.",
  },
  {
    slug: "vyb", line: "AI design that uses your real logo, fonts and brand colors", name: "Vyb", company: "Coco Labs", category: "Design",
    site: "https://cocolabs.ai/vyb", post: "https://x.com/alannnfx/status/2112589160079048790", date: "2026-10-20",
    oneLiner: "An AI design model that starts from your logo, fonts, colors and photos and builds designs in editable layers.",
    angle: "AI design should look like your brand, not everyone else's.",
    points: ["Uses your real logo, fonts and colors", "Editable layers, not one flat image", "Keeps product photos untouched"],
    brand: { bg: "#C3EEFD", accent: "#1E5BFF", dark: false },
    thumb: "/media/thumbs/vyb.webp", thumbSmall: "/media/thumbs/vyb-960.webp",
    media: "/media/x-media/vyb.jpg", og: "/media/og/vyb-og.webp", logo: "/media/logos/vyb.svg",
    metrics: M(3267, 28, 14, 3, 4),
  },
  {
    slug: "tuesdaylabs", line: "finally, a home robot with some personality", name: "Voxel", company: "Tuesday Labs", category: "Robotics",
    site: "https://tuesdaylabs.com/reserve", post: "https://x.com/alannnfx/status/2112570772141359576", date: "2026-10-20",
    oneLiner: "Voxel Series-1, a home robot butler from a New York robotics lab and design studio.",
    angle: "Finally, a home robot with some personality.",
    points: ["Resets your space and finds lost items", "Fetches things and cares for plants", "First 999 units open for reservation"],
    brand: { bg: "#0C6CFC", accent: "#FF7A1A", dark: true },
    thumb: "/media/thumbs/tuesdaylabs.webp", thumbSmall: "/media/thumbs/tuesdaylabs-960.webp",
    media: "/media/x-media/tuesdaylabs.jpg", og: "/media/og/tuesdaylabs-og.webp", logo: "/media/logos/tuesdaylabs.png",
    metrics: M(5591, 17, 12, 1, 1),
  },
  {
    slug: "skyfall", line: "SKY-001 turns ideas into complex 3D designs for CAD and BIM", name: "Skyfall AI", category: "Models",
    site: "https://skyfall.ai/", post: "https://x.com/alannnfx/status/2112247702872641680", date: "2026-10-19",
    oneLiner: "Engineering world models for the autonomous enterprise.",
    angle: "SKY-001 turns ideas into complex 3D designs for CAD and BIM.",
    points: ["World model for CAD and BIM", "Faster and cheaper than the models they tested", "A step toward AI that helps build real things"],
    brand: { bg: "#FFFFFF", accent: "#4C6FE0", dark: false },
    thumb: "/media/thumbs/skyfall.webp", thumbSmall: "/media/thumbs/skyfall-960.webp",
    media: "/media/x-media/skyfall.jpg", logo: "/media/logos/skyfall.svg",
    metrics: M(4779, 35, 16, 0, 2),
    flag: "Post quotes Skyfall's own benchmark claims (51 to 125x faster, 150 to 210x cheaper). Card copy keeps them out.",
  },
  {
    slug: "elorian", line: "Glimpse reasons through images and videos, not just text", name: "Elorian", company: "Elorian (Glimpse)", category: "Models",
    site: "https://elorian.ai/", post: "https://x.com/alannnfx/status/2111147100969042319", date: "2026-10-16",
    oneLiner: "Frontier intelligence for visual thinking.",
    angle: "Glimpse reasons through images and videos.",
    points: ["Understands visual patterns", "Tracks actions and movement", "Free to try in their chat"],
    brand: { bg: "#EEE9E3", accent: "#2FB24A", dark: false },
    thumb: "/media/thumbs/elorian.webp", thumbSmall: "/media/thumbs/elorian-960.webp",
    media: "/media/x-media/elorian.jpg", logo: "/media/logos/elorian.svg",
    metrics: M(4765, 21, 7, 1, 4),
    flag: "Site has no description or og:image: one-liner taken from its title and hero line.",
  },
  {
    slug: "vn", line: "build characters, scenes and shots, then edit it all in one place", name: "vn.ai", company: "vn studio", category: "Video",
    site: "https://www.vn.ai/", post: "https://x.com/alannnfx/status/2111093765066932678", date: "2026-10-16",
    oneLiner: "Create videos and images with AI and prove you own what you create.",
    angle: "More than video generation: characters, scenes and shot comparison in one studio.",
    points: ["Build characters and environments", "Compare shots and edit", "Copyright checks and authorship tracking"],
    brand: { bg: "#111314", accent: "#9CCCFC", dark: true },
    thumb: "/media/thumbs/vn.webp", thumbSmall: "/media/thumbs/vn-960.webp",
    media: "/media/x-media/vn.jpg", og: "/media/og/vn-og.webp", logo: "/media/logos/vn.png",
    metrics: M(2792, 23, 11, 1, 8),
  },
  {
    slug: "envato", line: "pick a real photo, change the light, keep editing until it looks right", name: "Envato", category: "Creative tools",
    site: "https://linktr.ee/Envato", post: "https://x.com/alannnfx/status/2110938942635925668", date: "2026-10-16",
    oneLiner: "The one-stop destination for creative assets.",
    angle: "Start from a real photo you like and make it your own.",
    points: ["Pick a real photo", "Change background or lighting", "Keep editing until it looks right"],
    brand: { bg: "#FFF5ED", accent: "#82B541", dark: false },
    thumb: "/media/thumbs/envato.webp", thumbSmall: "/media/thumbs/envato-960.webp",
    media: "/media/x-media/envato.jpg", og: "/media/og/envato-og.webp", logo: "/media/logos/envato.png",
    metrics: M(4575, 23, 9, 1, 4),
    flag: "Link is Envato's Linktree. Consider linking https://elements.envato.com instead.",
  },
  {
    slug: "bland", line: "business websites turned into AI agents you can actually chat with", name: "Bland", category: "Voice AI",
    site: "https://www.bland.ai/", post: "https://x.com/alannnfx/status/2110788673524650289", date: "2026-10-15",
    oneLiner: "Enterprise voice AI platform for phone agents that sound human.",
    angle: "Business websites turned into AI agents you can text with.",
    points: ["Ask questions", "Book things", "Pay inside the chat"],
    brand: { bg: "#F8F6EF", accent: "#6C2424", dark: false },
    thumb: "/media/thumbs/bland.webp", thumbSmall: "/media/thumbs/bland-960.webp",
    og: "/media/og/bland-og.webp", logo: "/media/logos/bland.png",
    metrics: M(6546, 17, 9, 0, 3),
  },
  {
    slug: "self", line: "let AI agents shop for you without exposing your card details", name: "Self", company: "Self (Agent Vault)", category: "Identity",
    site: "https://self.xyz/", post: "https://x.com/alannnfx/status/2110778898149695699", date: "2026-10-15",
    oneLiner: "Identity and agent infrastructure for humans and AI agents.",
    angle: "Agent Vault: let AI agents shop for you without exposing your card.",
    points: ["Agents can pay and log in", "You set the spending limits", "Card details stay private"],
    brand: { bg: "#D7DCDF", accent: "#0CB4FC", dark: false },
    thumb: "/media/thumbs/self.webp", thumbSmall: "/media/thumbs/self-960.webp",
    media: "/media/x-media/self.jpg", og: "/media/og/self-og.webp", logo: "/media/logos/self.png",
    metrics: M(3835, 21, 5, 1, 2),
    flag: "Self is a zero knowledge identity protocol with web3 roots (onchain proofs). This post is about AI agent payments, so it stays. Your call.",
  },
];

/** Older AI works from the current site that stay (crypto ones removed, see PROMPT section 2). */
export const worksCopy = {
  label: "selected work",
  title: "launches i wrote for",
  sub: "12 AI launches from this year: models, inference, robotics, design, voice and video",
  surgeLabel: "show more launches",
  hint: "click me",
  // rendered by WorksCarousel: a conveyor through the pfp tile, from Alan's reference video
};

export const ghostwriting = {
  label: "ghostwriting",
  title: ["i write the posts", "you don't have time for"],
  body: [
    "founders building in AI send me what they're working on",
    "i turn it into posts that sound like them, not like a press release",
  ],
  privacy: "most of my clients stay private, that's kind of the point",
  feedback: "they keep coming back, that's the feedback i care about most",
  writesLabel: "what i write",
  writes: ["founder posts", "launch posts", "product explainers", "weekly X presence"],
  howLabel: "how it works",
  how: [
    { n: "01", title: "we talk", text: "you tell me what you're building and who it's for" },
    { n: "02", title: "i write", text: "drafts in your voice, short and clear" },
    { n: "03", title: "we post", text: "you approve, we ship, we keep tuning week by week" },
  ],
  // REAL QUOTES ONLY, with permission. Empty array hides the block.
  testimonials: [
    // { quote: "[PASTE REAL CLIENT QUOTE]", name: "[NAME or 'founder, AI startup']", role: "[ROLE]" },
  ] as { quote: string; name: string; role: string }[],
};

export const about = {
  label: "about",
  title: "hey, i'm alan",
  body: [
    "20, ghostwriter and building in AI", // X bio
    "i started on X sharing AI finds, free tools and new models before most people heard of them",
    "now i also run kitlink",
  ],
  kitlink: {
    label: "founder",
    name: "kitlink",
    url: "https://kitlink.in",
    lines: [
      "kitlink is an AI creator manager for launches on X",
      "we work with a hand-picked group of AI creators",
      "brands get the right voices on launch day, creators get real briefs",
    ],
    cta: "visit kitlink.in",
    email: "business@kitlink.in",
  },
};

export const contact = {
  title: ["got an AI launch", "coming up?"],
  body: "tell me what you're building, i reply on telegram and X",
  cta: { label: "message on telegram", href: "https://t.me/Alan_Earn" },
  secondary: { label: "dm on X", href: "https://x.com/alannnfx" },
  columns: {
    index: "index",
    socials: "socials",
    kitlink: "kitlink",
    email: "email",
  },
  meta: ["ghostwriter and building in AI", "back to top"],
};

export const preloader = { word: "alan", note: "loading" };
