/**
 * All site content for the redesign. Copy rules: soft and simple, no em dashes (use a colon), no invented numbers.
 * X numbers below are real public metrics read on 30 Nov 2026 (IST). They go stale: show them only if you refresh them
 * at build time, otherwise keep `showMetrics = false`.
 */
export const showMetrics = false;

export const profile = {
  name: "Alan",
  handle: "@alannnfx",
  role: "AI creator and ghostwriter",
  roles: ["AI creator", "Ghostwriter", "Builder", "Marketer"], // hero rotator
  headline: ["I help AI products", "get heard."], // hero H1, two lines; "heard." uses the serif italic .hl style
  subline: "I write, launch and explain AI products on X. Ghostwriting for founders, launch posts for new models and tools, and content that makes complex things simple.",
  available: "Open for AI launches",
  pfp: {
    clean: "/media/pfp/pfp-1600-clean.png",
    cutout: "/media/pfp/pfp-1600-cutout.png",
    // eye bar rectangle in the 1600x1600 image, normalised [x, y, w, h]
    eyeBar: [0.3625, 0.4637, 0.1288, 0.0325] as [number, number, number, number],
  },
  links: {
    x: "https://x.com/alannnfx",
    telegram: "https://t.me/Alan_Earn",
    telegramChannel: "https://t.me/alanncommunity",
    email: "alannnfx.business@gmail.com", // from the public X bio: confirm before shipping
  },
};

export type Work = {
  slug: string;
  name: string;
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
  ({ views, likes, replies, reposts, bookmarks, asOf: "2026-11-30" });

/** New works, newest first. Order in the stack follows this array. */
export const works: Work[] = [
  {
    slug: "silkcompute", name: "Silk Compute", category: "Inference",
    site: "https://silkcompute.com/", post: "https://x.com/alannnfx/status/2126009511165247867", date: "2026-11-26",
    oneLiner: "An LLM API for open models like Kimi, DeepSeek and GLM, compatible with OpenAI and Anthropic clients.",
    angle: "Kimi K3.1 Pro and other open models with 1M context, through one API.",
    points: ["Kimi K3.1 Pro, DeepSeek v4.1 Flash, GLM 5.3", "1M context", "Works with OpenCode, Cline and Cursor"],
    brand: { bg: "#FAFAF9", accent: "#B8693A", dark: false },
    thumb: "/media/thumbs/silkcompute.webp", thumbSmall: "/media/thumbs/silkcompute-960.webp",
    media: "/media/x-media/silkcompute.jpg", og: "/media/og/silkcompute-og.webp", logo: "/media/logos/silkcompute.svg",
    metrics: M(7841, 72, 6, 2, 29),
    flag: "Brand sells 'uncensored / abliterated' models. Fine to keep, but the card copy avoids that wording on purpose.",
  },
  {
    slug: "lutheos", name: "Lutheos", category: "Inference",
    site: "https://lutheos.com/", post: "https://x.com/alannnfx/status/2126179965033222617", date: "2026-11-27",
    oneLiner: "A private LLM API for DeepSeek and GLM models, OpenAI and Anthropic compatible, with zero data retention.",
    angle: "Open models through a single API, pay only for what you use.",
    points: ["DeepSeek and GLM variants", "Pay as you go", "Plugs into your coding tools"],
    brand: { bg: "#FFFFFF", accent: "#3C2424", dark: false },
    thumb: "/media/thumbs/lutheos.webp", thumbSmall: "/media/thumbs/lutheos-960.webp",
    media: "/media/x-media/lutheos.jpg", og: "/media/og/lutheos-og.webp", logo: "/media/logos/lutheos.svg",
    metrics: M(9908, 67, 8, 1, 9),
    flag: "Same 'abliterated' positioning as Silk Compute.",
  },
  {
    slug: "recursive", name: "Recursive", company: "Recursive (Flint)", category: "Models",
    site: "https://recursive.com/", post: "https://x.com/alannnfx/status/2112951299256058135", date: "2026-10-21",
    oneLiner: "Recursive self-improving AI that automates scientific discovery.",
    angle: "Flint: a 40B open weights coding model that runs on a MacBook Pro, built with help from its own AI research system.",
    points: ["40B coding model, open weights", "125+ tokens per second on a MacBook Pro", "Offline: your code stays on your machine"],
    brand: { bg: "#1D1B25", accent: "#8C8CC8", dark: true },
    thumb: "/media/thumbs/recursive.webp", thumbSmall: "/media/thumbs/recursive-960.webp",
    media: "/media/x-media/recursive.jpg", og: "/media/og/recursive-og.webp", logo: "/media/logos/recursive.png",
    metrics: M(3034, 26, 10, 1, 4),
  },
  {
    slug: "generalcompute", name: "General Compute", category: "Inference",
    site: "https://www.generalcompute.com/", post: "https://x.com/alannnfx/status/2112600882923843666", date: "2026-10-20",
    oneLiner: "The inference cloud for alternative chips.",
    angle: "Adding Positron to its lineup: GPUs for prefill, memory first chips for token generation.",
    points: ["Atlas first, planned for Q1 2027", "Titan next, for bigger models and longer context", "Memory first chips for decoding"],
    brand: { bg: "#F3F7FD", accent: "#7B2BFC", dark: false },
    thumb: "/media/thumbs/generalcompute.webp", thumbSmall: "/media/thumbs/generalcompute-960.webp",
    logo: "/media/logos/generalcompute.png",
    metrics: M(2531, 11, 4, 0, 5),
    flag: "No og:image on their site and no media on the post: thumbnail is a site screenshot.",
  },
  {
    slug: "vyb", name: "Vyb", company: "Coco Labs", category: "Design",
    site: "https://cocolabs.ai/vyb", post: "https://x.com/alannnfx/status/2112589160079048790", date: "2026-10-20",
    oneLiner: "An AI design model that starts from your logo, fonts, colors and photos and builds designs in editable layers.",
    angle: "AI design should look like your brand, not everyone else's.",
    points: ["Uses your real logo, fonts and colors", "Editable layers, not one flat image", "Keeps product photos untouched"],
    brand: { bg: "#C3EEFD", accent: "#1E5BFF", dark: false },
    thumb: "/media/thumbs/vyb.webp", thumbSmall: "/media/thumbs/vyb-960.webp",
    media: "/media/x-media/vyb.jpg", og: "/media/og/vyb-og.webp", logo: "/media/logos/vyb.svg",
    metrics: M(3262, 28, 14, 3, 4),
  },
  {
    slug: "tuesdaylabs", name: "Voxel", company: "Tuesday Labs", category: "Robotics",
    site: "https://tuesdaylabs.com/reserve", post: "https://x.com/alannnfx/status/2112570772141359576", date: "2026-10-20",
    oneLiner: "Voxel Series-1, a home robot butler from a New York robotics lab and design studio.",
    angle: "Finally, a home robot with some personality.",
    points: ["Resets your space and finds lost items", "Fetches things and cares for plants", "First 999 units open for reservation"],
    brand: { bg: "#0C6CFC", accent: "#FF7A1A", dark: true },
    thumb: "/media/thumbs/tuesdaylabs.webp", thumbSmall: "/media/thumbs/tuesdaylabs-960.webp",
    media: "/media/x-media/tuesdaylabs.jpg", og: "/media/og/tuesdaylabs-og.webp", logo: "/media/logos/tuesdaylabs.png",
    metrics: M(5588, 17, 12, 1, 1),
  },
  {
    slug: "skyfall", name: "Skyfall AI", category: "Models",
    site: "https://skyfall.ai/", post: "https://x.com/alannnfx/status/2112247702872641680", date: "2026-10-19",
    oneLiner: "Engineering world models for the autonomous enterprise.",
    angle: "SKY-001 turns ideas into complex 3D designs for CAD and BIM.",
    points: ["World model for CAD and BIM", "Faster and cheaper than the models they tested", "A step toward AI that helps build real things"],
    brand: { bg: "#FFFFFF", accent: "#4C6FE0", dark: false },
    thumb: "/media/thumbs/skyfall.webp", thumbSmall: "/media/thumbs/skyfall-960.webp",
    media: "/media/x-media/skyfall.jpg", logo: "/media/logos/skyfall.svg",
    metrics: M(4776, 35, 16, 0, 2),
    flag: "Post quotes Skyfall's own benchmark claims (51 to 125x faster, 150 to 210x cheaper). Card copy keeps them out.",
  },
  {
    slug: "elorian", name: "Elorian", company: "Elorian (Glimpse)", category: "Models",
    site: "https://elorian.ai/", post: "https://x.com/alannnfx/status/2111147100969042319", date: "2026-10-16",
    oneLiner: "Frontier intelligence for visual thinking.",
    angle: "Glimpse reasons through images and videos.",
    points: ["Understands visual patterns", "Tracks actions and movement", "Free to try in their chat"],
    brand: { bg: "#EEE9E3", accent: "#2FB24A", dark: false },
    thumb: "/media/thumbs/elorian.webp", thumbSmall: "/media/thumbs/elorian-960.webp",
    media: "/media/x-media/elorian.jpg", logo: "/media/logos/elorian.svg",
    metrics: M(4762, 21, 7, 1, 4),
    flag: "Site has no description or og:image: one-liner taken from its title and hero line.",
  },
  {
    slug: "vn", name: "vn.ai", company: "vn studio", category: "Video",
    site: "https://www.vn.ai/", post: "https://x.com/alannnfx/status/2111093765066932678", date: "2026-10-16",
    oneLiner: "Create videos and images with AI and prove you own what you create.",
    angle: "More than video generation: characters, scenes and shot comparison in one studio.",
    points: ["Build characters and environments", "Compare shots and edit", "Copyright checks and authorship tracking"],
    brand: { bg: "#111314", accent: "#9CCCFC", dark: true },
    thumb: "/media/thumbs/vn.webp", thumbSmall: "/media/thumbs/vn-960.webp",
    media: "/media/x-media/vn.jpg", og: "/media/og/vn-og.webp", logo: "/media/logos/vn.png",
    metrics: M(2790, 23, 11, 1, 8),
  },
  {
    slug: "envato", name: "Envato", category: "Creative tools",
    site: "https://linktr.ee/Envato", post: "https://x.com/alannnfx/status/2110938942635925668", date: "2026-10-16",
    oneLiner: "The one-stop destination for creative assets.",
    angle: "Start from a real photo you like and make it your own.",
    points: ["Pick a real photo", "Change background or lighting", "Keep editing until it looks right"],
    brand: { bg: "#FFF5ED", accent: "#82B541", dark: false },
    thumb: "/media/thumbs/envato.webp", thumbSmall: "/media/thumbs/envato-960.webp",
    media: "/media/x-media/envato.jpg", og: "/media/og/envato-og.webp", logo: "/media/logos/envato.png",
    metrics: M(4574, 23, 9, 1, 4),
    flag: "Link is Envato's Linktree. Consider linking https://elements.envato.com instead.",
  },
  {
    slug: "bland", name: "Bland", category: "Voice AI",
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
    slug: "self", name: "Self", company: "Self (Agent Vault)", category: "Identity",
    site: "https://self.xyz/", post: "https://x.com/alannnfx/status/2110778898149695699", date: "2026-10-15",
    oneLiner: "Identity and agent infrastructure for humans and AI agents.",
    angle: "Agent Vault: let AI agents shop for you without exposing your card.",
    points: ["Agents can pay and log in", "You set the spending limits", "Card details stay private"],
    brand: { bg: "#D7DCDF", accent: "#0CB4FC", dark: false },
    thumb: "/media/thumbs/self.webp", thumbSmall: "/media/thumbs/self-960.webp",
    media: "/media/x-media/self.jpg", og: "/media/og/self-og.webp", logo: "/media/logos/self.png",
    metrics: M(3835, 21, 5, 1, 2),
    flag: "Self is a zero knowledge identity protocol with onchain proofs. This post is about AI agent payments, so it stays. Your call.",
  },
];

/** Older AI works from the previous site that stay. */
export const earlierWorks = [
  { name: "Tavus", post: "https://x.com/alannnfx/status/2098098690749776186", logo: "/logos/tavus.png" },
  { name: "Sapient Intelligence", post: "https://x.com/alannnfx/status/2096397114435838090", logo: "/logos/sapient-intelligence.png",
    more: ["https://x.com/alannnfx/status/2094968399889870905", "https://x.com/alannnfx/status/2093870768677703770"] },
  { name: "Fanvue", post: "https://x.com/alannnfx/status/2065678107764502539", logo: "/logos/fanvue.png" },
  { name: "Z.ai", post: "https://x.com/alannnfx/status/2074374165331882391", logo: "/logos/zai.png" },
  { name: "Atomic Chat", post: "https://x.com/alannnfx/status/2071258839589265432", logo: "/logos/atomicchat.png" },
  { name: "TSL", post: "https://x.com/alannnfx/status/2061482181176987686", logo: "/logos/tsl.png" },
]; // logo paths = whatever the repo already uses: keep existing files

export const experience = [
  {
    role: "Ghostwriter",
    org: "Independent, for founders and AI teams",
    period: "Ongoing",
    summary: "I write posts, threads and launch copy for founders and teams, mostly in AI and tech. I turn product details into clear, simple stories that people actually read.",
    bullets: ["Launch threads and announcement posts", "Founder voice: posts written to sound like them", "Explainers that make technical products easy to get"],
    // REAL QUOTES ONLY. Leave the array empty until Alan sends real client feedback with permission to show it.
    testimonials: [
      // { quote: "[PASTE REAL CLIENT QUOTE]", name: "[CLIENT NAME]", title: "[ROLE, COMPANY]", avatar: "/media/testimonials/[file].jpg" },
    ] as { quote: string; name: string; title: string; avatar?: string }[],
    note: "Clients stay private by default. Show names only with permission.",
  },
  {
    role: "AI creator",
    org: "@alannnfx on X",
    period: "Ongoing",
    summary: "I test new models, agents and tools and explain them in plain words for people building with AI.",
    bullets: ["Launch posts for new models and tools", "Hands-on tests and quick explainers", "Building in public"],
  },
];

export const services = [
  { num: "01", title: "Ghostwriting", desc: "Posts and threads in your voice, for founders and AI teams who want to show up on X without spending hours writing." },
  { num: "02", title: "Launch posts", desc: "Clear launch content for new models, tools and products, written so people get it in one read." },
  { num: "03", title: "AI content strategy", desc: "A simple plan for what to post, when, and why, so your product reaches the right people." },
  { num: "04", title: "AI agent builds", desc: "Custom agents with memory, tools and multi-step workflows for creators and small teams." },
];

export const tools = ["ChatGPT", "Claude", "Gemini", "GLM", "Cursor", "Perplexity", "NotebookLM", "n8n", "OpenAI", "Anthropic", "Hermes", "Obsidian", "X", "Midjourney", "Llama", "Mistral", "Groq", "GitHub"]; // same as current site

/** Link and logo for each tool, carried over from the current site's tool cards. */
export const toolMeta: Record<string, { url: string; logo: string }> = {
  ChatGPT: { url: "https://chat.openai.com", logo: "/logos/openai.png" },
  Claude: { url: "https://claude.ai", logo: "/logos/anthropic.svg" },
  Gemini: { url: "https://gemini.google.com", logo: "/logos/googlegemini.svg" },
  GLM: { url: "https://chatglm.cn", logo: "/logos/glm.png" },
  Cursor: { url: "https://cursor.com", logo: "/logos/cursor.svg" },
  Perplexity: { url: "https://perplexity.ai", logo: "/logos/perplexity.svg" },
  NotebookLM: { url: "https://notebooklm.google.com", logo: "/logos/google.svg" },
  n8n: { url: "https://n8n.io", logo: "/logos/n8n.svg" },
  OpenAI: { url: "https://openai.com", logo: "/logos/openai.png" },
  Anthropic: { url: "https://anthropic.com", logo: "/logos/anthropic.svg" },
  Hermes: { url: "https://nousresearch.com", logo: "/logos/hermes.png" },
  Obsidian: { url: "https://obsidian.md", logo: "/logos/obsidian.svg" },
  X: { url: "https://x.com", logo: "/logos/x.svg" },
  Midjourney: { url: "https://midjourney.com", logo: "/logos/midjourney.png" },
  Llama: { url: "https://llama.com", logo: "/logos/llama.svg" },
  Mistral: { url: "https://mistral.ai", logo: "/logos/mistralai.svg" },
  Groq: { url: "https://groq.com", logo: "/logos/groq.png" },
  GitHub: { url: "https://github.com", logo: "/logos/github.svg" },
};

export const nav = [
  { label: "Work", href: "#work" },
  { label: "Writing", href: "#experience" },
  { label: "Services", href: "#services" },
  { label: "Contact", href: "#contact" },
];

export const contact = {
  title: ["Have an AI launch", "coming up?"],
  body: "Tell me what you are building. I reply on Telegram and X.",
  cta: { label: "Message on Telegram", href: "https://t.me/Alan_Earn" },
  secondary: { label: "DM on X", href: "https://x.com/alannnfx" },
};
