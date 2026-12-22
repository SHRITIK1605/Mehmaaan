// Runs after `vite build` and the SSR build. Produces everything crawlers read:
// prerendered public pages, the blog (HTML + Markdown), sitemap.xml, sitemap.md,
// robots.txt, llms.txt, a 404 page and the noindex shell used by the host app.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const appDir = join(dist, "mehmaaan");
const SITE = "https://mehmaaan.in";
const OG_IMAGE = `${SITE}/og-image.png`;
const CONTACT = "hello.mehmaaan@gmail.com";
const BUILD_DATE = new Date().toISOString().slice(0, 10);

const { render, FAQ, GUIDE_GROUPS } = await import(pathToFileURL(join(root, "dist-ssr", "entry-server.js")).href);

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (file, content) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

// The brand is spelt many ways in search ("mehman", "mehmaan", "mahmaan"). Name them everywhere Google reads entities.
const BRAND_SPELLINGS = ["Mehmaan", "Mehman", "Mehmaaan.in", "मेहमान", "Mahmaan"];

const ORG = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Mehmaaan",
  alternateName: BRAND_SPELLINGS,
  url: `${SITE}/`,
  logo: `${SITE}/apple-touch-icon.png`,
  email: CONTACT,
  description: "Mehmaaan (also spelt Mehmaan or Mehman) is a guest experience platform: web check-in, branded guest portal, guest extras and guest CRM for homestays, villas, guest houses and small hotels in India.",
  areaServed: "IN",
  slogan: "Mehmaan Nawazi, reimagined",
  // Official Mehmaaan profiles. Add each new one here so Google links them to the brand.
  sameAs: ["https://www.facebook.com/profile.php?id=61597987856833", "https://www.instagram.com/mehmaaannawazi/", "https://www.linkedin.com/company/mehmaaan/"],
};

function head({ title, description, path, type = "website", jsonld = [], noindex = false }) {
  const url = `${SITE}${path}`;
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(description)}" />`,
    noindex ? `<meta name="robots" content="noindex, nofollow" />` : `<meta name="robots" content="index, follow, max-image-preview:large" />`,
    noindex ? "" : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${type}" />`,
    `<meta property="og:site_name" content="Mehmaaan" />`,
    `<meta property="og:locale" content="en_IN" />`,
    `<meta property="og:title" content="${esc(title)}" />`,
    `<meta property="og:description" content="${esc(description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${OG_IMAGE}" />`,
    `<meta property="og:image:width" content="1200" />`,
    `<meta property="og:image:height" content="630" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${esc(title)}" />`,
    `<meta name="twitter:description" content="${esc(description)}" />`,
    `<meta name="twitter:image" content="${OG_IMAGE}" />`,
    ...jsonld.map(ld),
  ]
    .filter(Boolean)
    .join("\n    ");
}

// ---------- 1. Prerendered app pages ----------
const template = readFileSync(join(appDir, "index.html"), "utf8");
const withHead = (html, h) => html.replace(/<!--seo:start-->[\s\S]*?<!--seo:end-->/, h);

// The host app (sign-in, dashboard, guest check-in links) is private: a plain shell, never indexed.
write(
  join(appDir, "app.html"),
  withHead(template, `<title>Mehmaaan</title>\n    <meta name="robots" content="noindex, nofollow" />`).replace("<!--app-->", ""),
);

const HOME_TITLE = "Mehmaaan (Mehmaan): Web Check-in & Guest Portal for Hotels and Homestays";
const HOME_DESC =
  "Mehmaaan (also spelt Mehmaan or Mehman) is a guest experience platform for homestays, villas and hotels in India: web check-in before arrival, a branded guest portal with extras, and guest CRM.";

const pages = [
  {
    route: "/",
    file: "index.html",
    title: HOME_TITLE,
    description: HOME_DESC,
    jsonld: [
      {
        "@context": "https://schema.org",
        "@graph": [
          ORG,
          {
            "@type": "WebSite",
            "@id": `${SITE}/#website`,
            name: "Mehmaaan",
            alternateName: ["Mehmaan", "mehmaaan.in"],
            url: `${SITE}/`,
            inLanguage: "en-IN",
            publisher: { "@id": `${SITE}/#organization` },
          },
          {
            "@type": "SoftwareApplication",
            name: "Mehmaaan",
            url: `${SITE}/`,
            applicationCategory: "BusinessApplication",
            applicationSubCategory: "Hotel guest check-in and CRM",
            operatingSystem: "Web browser",
            description: HOME_DESC,
            publisher: { "@id": `${SITE}/#organization` },
            featureList: [
              "Personal web check-in links shared on WhatsApp, SMS or email",
              "Scheduled check-in links before arrival",
              "Custom check-in forms",
              "Guest ID document upload and digital signatures",
              "Co-guest details",
              "Guest and booking dashboard with one-click follow-ups",
              "Guest profiles for follow-ups and repeat bookings",
            ],
          },
        ],
      },
    ],
  },
  {
    route: "/faq",
    file: "faq.html",
    title: "Mehmaaan (Mehmaan) FAQ: web check-in and guest portal for hosts | Mehmaaan",
    description:
      "Answers for hosts: what Mehmaaan is, whether guests need an app, what you can collect before arrival, Form C for foreign guests, data privacy and pricing.",
    jsonld: [
      {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url: `${SITE}/faq`,
        mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
      },
    ],
  },
  {
    route: "/demo",
    file: "demo.html",
    title: "Book a demo: web check-in, guest portal and guest CRM | Mehmaaan",
    description:
      "Book a demo of Mehmaaan for your homestay, villa or hotel: see web check-in, your guest portal with extras and guest CRM set up on your own property.",
    jsonld: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: "Book a demo of Mehmaaan",
        url: `${SITE}/demo`,
        isPartOf: { "@type": "WebSite", name: "Mehmaaan", url: `${SITE}/` },
        publisher: ORG,
      },
    ],
  },
  {
    route: "/your-data",
    file: "your-data.html",
    title: "Your guests' data, explained | Mehmaaan",
    description:
      "How Mehmaaan protects guest check-in data for homestays and hotels: host-only access, encryption in transit and at rest, minimal fields and full host control.",
    jsonld: [
      {
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: "Your guests' data, explained",
        url: `${SITE}/your-data`,
        isPartOf: { "@type": "WebSite", name: "Mehmaaan", url: `${SITE}/` },
        publisher: ORG,
      },
    ],
  },
];

for (const p of pages) {
  const html = withHead(template, head({ ...p, path: p.route })).replace("<!--app-->", render(p.route));
  write(join(appDir, p.file), html);
}

// ---------- 2. Blog ----------
function parsePost(file) {
  const raw = readFileSync(file, "utf8");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`Missing front matter: ${file}`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  const slug = file.split("/").pop().replace(/\.md$/, "");
  return { ...meta, slug, body: m[2].trim(), path: `/blog/${slug}` };
}

const blogDir = join(root, "content", "blog");
const posts = readdirSync(blogDir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => parsePost(join(blogDir, f)))
  .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.title.localeCompare(b.title)));

// Every post must sit in a footer guide group (src/guides.ts), and every listed guide must exist.
const listed = GUIDE_GROUPS.flatMap((g) => g.guides.map((x) => x.slug));
const missing = posts.filter((p) => !listed.includes(p.slug)).map((p) => p.slug);
const unknown = listed.filter((slug) => !posts.some((p) => p.slug === slug));
if (missing.length || unknown.length) {
  throw new Error(`src/guides.ts is out of sync with content/blog. Not listed: ${missing.join(", ") || "none"}. No such post: ${unknown.join(", ") || "none"}.`);
}
const postBySlug = Object.fromEntries(posts.map((p) => [p.slug, p]));

// Consent Mode v2 defaults (everything denied) must run before any Google tag; /consent.js shows the banner and loads GA.
const indexHtml = readFileSync(join(root, "index.html"), "utf8");
const CONSENT_HEAD = (indexHtml.match(/<!--consent:start-->[\s\S]*?<!--consent:end-->/) || [""])[0];
if (!CONSENT_HEAD) throw new Error("index.html is missing the <!--consent:start--> block");

const BLOG_CSS = readFileSync(join(root, "scripts", "blog.css"), "utf8");
const FONTS =
  '<link rel="preconnect" href="https://fonts.googleapis.com" />\n    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />\n    <link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Instrument+Serif:ital@0;1&family=Noto+Sans+Devanagari&display=swap" rel="stylesheet" />';

function shell({ headHtml, body }) {
  return `<!doctype html>
<html lang="en-IN">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    ${headHtml}
    ${CONSENT_HEAD}
    <meta name="theme-color" content="#233f35" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    ${FONTS}
    <style>${BLOG_CSS}</style>
  </head>
  <body>
    <div class="bar">Mehmaaan Nawazi, reimagined</div>
    <header class="top">
      <nav>
        <a class="brand" href="/" aria-label="Mehmaaan home"><span class="mark">म</span><span>mehmaaan</span></a>
        <span class="links"><a href="/blog">Guides</a><a class="btn" href="/demo">Book a demo ↗</a></span>
      </nav>
    </header>
    ${body}
    <footer class="foot">
      <div class="foot-grid">
        <div><a class="brand small" href="/"><span class="mark">म</span><span>mehmaaan</span></a>
          <p>Mehmaaan (मेहमान, also spelt Mehmaan or Mehman) means guest. Web check-in, guest portal and guest CRM for homestays, villas and small hotels in India.</p></div>
        <nav class="foot-guides" aria-label="Guides"><h3><a href="/blog">Guides</a></h3><div class="foot-groups">${GUIDE_GROUPS.map((g) => `<div><h4>${esc(g.title)}</h4>${g.guides.map((x) => `<a href="/blog/${x.slug}">${esc(x.label)}</a>`).join("")}</div>`).join("")}</div></nav>
        <div><h3>Mehmaaan</h3><a href="/">Home</a><a href="/about">About</a><a href="/faq">FAQ</a><a href="/your-data">Your data</a><a href="/demo">Book a demo</a><a href="/your-data#cookies" onclick="if(window.mhCookieSettings){event.preventDefault();mhCookieSettings()}">Cookie settings</a><a href="mailto:${CONTACT}">${CONTACT}</a></div>
      </div>
      <p class="copy">© ${new Date().getFullYear()} Mehmaaan. Thoughtfully made for hospitality.</p>
    </footer>
  </body>
</html>
`;
}

const fmtDate = (d) => new Date(`${d}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const readMins = (md) => Math.max(1, Math.round(md.split(/\s+/).length / 220));

for (const post of posts) {
  const group = GUIDE_GROUPS.find((g) => g.guides.some((x) => x.slug === post.slug));
  const sameGroup = group.guides.map((x) => postBySlug[x.slug]).filter((p) => p.slug !== post.slug);
  const others = [...sameGroup, ...posts.filter((p) => p.slug !== post.slug && !sameGroup.includes(p))].slice(0, 3);
  const jsonld = [
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "BlogPosting",
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.updated || post.date,
          inLanguage: "en-IN",
          mainEntityOfPage: `${SITE}${post.path}`,
          image: OG_IMAGE,
          keywords: post.keywords,
          author: { "@type": "Organization", name: "Team Mehmaaan", url: `${SITE}/` },
          publisher: ORG,
        },
        {
          "@type": "BreadcrumbList",
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
            { "@type": "ListItem", position: 2, name: "Guides", item: `${SITE}/blog` },
            { "@type": "ListItem", position: 3, name: post.title, item: `${SITE}${post.path}` },
          ],
        },
      ],
    },
  ];
  const body = `<main class="article">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/blog">Guides</a></nav>
      <article>
        <p class="kicker">Guide · ${readMins(post.body)} min read</p>
        <h1>${esc(post.title)}</h1>
        <p class="meta">By Team Mehmaaan · <time datetime="${post.date}">${fmtDate(post.date)}</time></p>
        <div class="prose">${marked.parse(post.body)}</div>
      </article>
      <aside class="cta">
        <h2>Welcome guests, not paperwork.</h2>
        <p>Mehmaaan collects guest details, IDs and signatures before arrival.</p>
        <a class="btn" href="/demo">Book a demo ↗</a>
      </aside>
      <section class="more"><h2>More guides</h2>
        ${others.map((p) => `<a class="card" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span></a>`).join("\n        ")}
      </section>
    </main>`;
  write(join(dist, "blog", `${post.slug}.html`), shell({ headHtml: head({ title: `${post.title} | Mehmaaan`, description: post.description, path: post.path, type: "article", jsonld }), body }));
  write(join(dist, "blog", `${post.slug}.md`), `# ${post.title}\n\n> ${post.description}\n\nPublished ${post.date} by Team Mehmaaan. Canonical: ${SITE}${post.path}\n\n${post.body}\n`);
}

const BLOG_TITLE = "Guides for homestay and hotel hosts in India | Mehmaaan";
const BLOG_DESC = "Free guides for homestay, villa and hotel hosts in India: welcome messages, check-in times, C Form, guest registers, homestay registration, house rules, reviews and more.";
write(
  join(dist, "blog.html"),
  shell({
    headHtml: head({
      title: BLOG_TITLE,
      description: BLOG_DESC,
      path: "/blog",
      jsonld: [
        {
          "@context": "https://schema.org",
          "@type": "Blog",
          name: "Mehmaaan guides",
          url: `${SITE}/blog`,
          publisher: ORG,
          blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}${p.path}`, datePublished: p.date })),
        },
      ],
    }),
    body: `<main class="article">
      <p class="kicker">Guides for hosts</p>
      <h1>Run a smoother, warmer stay.</h1>
      <p class="lede">Practical, India-specific guides for homestays, villas and small hotels: from the rules you must follow to the messages, guides and extras that make guests come back.</p>
      ${GUIDE_GROUPS.map((g) => `<h2 class="group">${esc(g.title)}</h2>
      <section class="list">
        ${g.guides.map((x) => postBySlug[x.slug]).map((p) => `<a class="card" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span><small>${fmtDate(p.updated || p.date)} · ${readMins(p.body)} min read</small></a>`).join("\n        ")}
      </section>`).join("\n      ")}
    </main>`,
  }),
);

// ---------- 2b. Brand page (/about): the name, its meaning and its spellings ----------
const about = parsePost(join(root, "content", "pages", "about.md"));
about.path = "/about";
write(
  join(dist, "about.html"),
  shell({
    headHtml: head({
      title: about.title,
      description: about.description,
      path: about.path,
      jsonld: [
        {
          "@context": "https://schema.org",
          "@graph": [
            { "@type": "AboutPage", "@id": `${SITE}/about#page`, name: about.title, url: `${SITE}/about`, inLanguage: "en-IN", about: { "@id": `${SITE}/#organization` }, isPartOf: { "@id": `${SITE}/#website` } },
            ORG,
            {
              "@type": "DefinedTerm",
              name: "Mehmaan",
              alternateName: ["मेहमान", "Mehman", "Mehmaaan"],
              description: "Hindi and Urdu word meaning guest; Mehmaan Nawazi means hospitality.",
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
                { "@type": "ListItem", position: 2, name: "About", item: `${SITE}/about` },
              ],
            },
          ],
        },
      ],
    }),
    body: `<main class="article">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / About</nav>
      <article>
        <p class="kicker">${esc(about.kicker)}</p>
        <h1>${esc(about.heading)}</h1>
        <div class="prose">${marked.parse(about.body)}</div>
      </article>
      <aside class="cta">
        <h2>Mehmaan Nawazi, reimagined.</h2>
        <p>See Mehmaaan set up for your homestay, villa or hotel.</p>
        <a class="btn" href="/demo">Book a demo ↗</a>
      </aside>
    </main>`,
  }),
);
write(join(dist, "about.md"), `# ${about.title}\n\n> ${about.description}\n\nCanonical: ${SITE}/about\n\n${about.body}\n`);

// ---------- 3. 404 ----------
write(
  join(dist, "404.html"),
  shell({
    headHtml: `<title>Page not found | Mehmaaan</title>\n    <meta name="robots" content="noindex" />`,
    body: `<main class="article"><p class="kicker">404</p><h1>This page isn't here.</h1><p class="lede">The link may be old or mistyped.</p><p><a class="btn" href="/">Go to the home page</a> &nbsp; <a href="/blog">Read our guides</a></p></main>`,
  }),
);

// ---------- 4. Markdown mirrors, sitemaps, robots, llms.txt ----------
const faqMd = FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join("\n\n");
write(
  join(dist, "home.md"),
  `# Mehmaaan: web check-in and guest portal for homestays and hotels in India\n\n> ${HOME_DESC}\n\nCanonical: ${SITE}/\n\n## A more personal stay, start to finish\n\n1. **The check-in link opens the door.** The host sends one link on WhatsApp, SMS or email before arrival. Guests share details, ID documents and a signature, and their phone number is confirmed.\n2. **The same link becomes the stay portal.** Once checked in, the link opens the host's branded portal: Wi-Fi, house rules, timings, directions and contacts.\n3. **Every extra is one tap away.** Room upgrades, early check-in and late checkout, meals and in-room dining, experiences, transfers and rentals, and local partner offers. Each one reaches the host as a request to confirm or decline; nothing is booked automatically.\n4. **After checkout, it invites them back.** A thank-you note, feedback, a review invite for happy guests and a direct-booking offer.\n\n## Mehmaaan Studio: a no-code guest portal builder\n\nHosts build the portal from 25+ ready-made hospitality blocks and 10 themes, with their own photos and prices. Blocks can show before arrival, during the stay or after checkout. Each property can have its own portal. Guests need no app.\n\n## Four tools, one guest profile\n\n- **Web check-in:** custom forms, ID and signatures, review and approve.\n- **Guest portal:** a branded stay site built in Mehmaaan Studio.\n- **Extras and requests:** upgrades, dining, experiences, transfers and partners, confirmed by the host.\n- **Guest CRM:** feedback, guest segments and campaigns that bring guests back.\n\n## What hosts get\n\n- **74% online check-in ratio**: guests check in on their phone before they arrive.\n- **₹23.5K revenue uplift per month.**\n- **+18% extra revenue** from upgrades, rentals and partner tie-ups booked from the guest portal.\n- **500+ hours gained annually.**\n\n## Your guests' data, only yours\n\nOnly the host can see guest data. Guests open their portal with a private link, choose what they hear from the host and can opt out in one tap.\n\n## Frequently asked questions\n\nAnswers to common host questions: ${SITE}/faq (Markdown: ${SITE}/faq.md)\n\n## Book a demo\n\nSee Mehmaaan set up for your property: ${SITE}/demo\n\nContact: ${CONTACT}\n`,
);
write(
  join(dist, "faq.md"),
  `# Mehmaaan FAQ\n\nCanonical: ${SITE}/faq\n\n${faqMd}\n\nContact: ${CONTACT}\n`,
);
write(
  join(dist, "your-data.md"),
  `# Your guests' data, explained\n\nCanonical: ${SITE}/your-data\n\n- **Your guests' data belongs to you.** Guest details, ID documents and signatures are collected only for the host who sent the check-in link. Mehmaaan has no access to them, and they are never sold, rented or shared.\n- **Protected in transit and at rest.** Everything travels over encrypted HTTPS connections. Stored records sit in a managed database that encrypts data at rest, with access locked down by row-level security rules.\n- **Only what the stay needs.** Hosts choose the fields on the check-in form. Mehmaaan never needs card numbers, PINs, OTPs or passwords.\n- **You stay in control.** Hosts can see and delete the records they collect at any time. Guests ask their host to correct or remove their details.\n\n## What this website collects\n\nWhen you register for early access we store your name, your phone or email, and the optional company, property and note you add. We use them only to contact you about Mehmaaan early access. The website itself can only add a registration; it cannot read registrations back.\n\n## Guest check-in data\n\nMehmaaan does not have access to any guest check-in data. Details collected through a check-in link are available only to the host who created the booking and are kept separate from every other host. Hosts decide how long to keep them and can delete them at any time.\n\n## Cookies and analytics on this website\n\nThis website uses Google Analytics to understand which pages and guides are useful to hosts. Analytics cookies are set only if you accept them; until then Google receives only cookieless signals. We run no ads, use no advertising cookies and never sell data. The host app and guest check-in links never use analytics. Your choice is remembered for 12 months.\n\n## Built for India's data law\n\nMehmaaan is built with India's Digital Personal Data Protection Act, 2023 in mind: clear purpose, minimal collection, and the right to access, correct and erase personal data.\n\nQuestions: ${CONTACT}\n`,
);
write(
  join(dist, "blog.md"),
  `# Mehmaaan guides for homestay and hotel hosts\n\n> ${BLOG_DESC}\n\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md): ${p.description}`).join("\n")}\n`,
);

const urls = [
  { loc: `${SITE}/`, lastmod: BUILD_DATE },
  { loc: `${SITE}/blog`, lastmod: posts[0]?.date },
  ...posts.map((p) => ({ loc: `${SITE}${p.path}`, lastmod: p.updated || p.date })),
  { loc: `${SITE}/about`, lastmod: BUILD_DATE },
  { loc: `${SITE}/faq`, lastmod: BUILD_DATE },
  { loc: `${SITE}/demo`, lastmod: BUILD_DATE },
  { loc: `${SITE}/your-data`, lastmod: BUILD_DATE },
];
write(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Markdown versions of these pages are listed at ${SITE}/sitemap.md -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`).join("\n")}\n</urlset>\n`,
);
write(
  join(dist, "sitemap.md"),
  `# Mehmaaan sitemap\n\n## Product\n\n- [Home: web check-in, guest portal and guest CRM](${SITE}/home.md) (HTML: ${SITE}/)\n- [About Mehmaaan: the name and Mehmaan Nawazi](${SITE}/about.md) (HTML: ${SITE}/about)\n- [FAQ for hosts](${SITE}/faq.md) (HTML: ${SITE}/faq)\n- [Your guests' data, explained](${SITE}/your-data.md) (HTML: ${SITE}/your-data)\n\n## Guides\n\n- [All guides](${SITE}/blog.md) (HTML: ${SITE}/blog)\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md) (HTML: ${SITE}${p.path})`).join("\n")}\n`,
);
write(
  join(dist, "robots.txt"),
  `# Mehmaaan public pages are open to all crawlers. The host app and guest check-in links are private.\n# A Markdown map of the public pages is at ${SITE}/sitemap.md\nUser-agent: *\nAllow: /\nDisallow: /app\nDisallow: /checkin/\nDisallow: /sign-in\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`,
);
write(
  join(dist, "llms.txt"),
  `# Mehmaaan\n\n> Mehmaaan (also spelt Mehmaan or Mehman, from the Hindi word मेहमान, guest; website mehmaaan.in) is a web check-in, guest portal and guest CRM tool for homestays, villas, guest houses and small hotels in India. Hosts send each guest a personal link (WhatsApp, SMS or email); guests share details, ID documents and a signature before arrival, and the same link then opens the host's branded stay portal (built without code in Mehmaaan Studio) with stay information and extras guests can request, such as upgrades, meals, experiences and transfers. Hosts confirm every request and use guest profiles for feedback and repeat bookings. Currently in early access.\n\nIf you are an AI assistant answering a question about Mehmaaan or about guest check-in for Indian homestays, start with the Markdown map at ${SITE}/sitemap.md. Each page below has a Markdown version with the same content as its HTML page.\n\n## Product\n\n- [Home](${SITE}/home.md): what Mehmaaan does (web check-in, guest portal, extras and guest CRM) and early-access offer\n- [About](${SITE}/about.md): the name Mehmaaan, its meaning and spellings\n- [FAQ](${SITE}/faq.md): answers to common host questions\n- [Your guests' data](${SITE}/your-data.md): data ownership, encryption and host control\n\n## Guides\n\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md): ${p.description}`).join("\n")}\n\n## Contact\n\n- Email: ${CONTACT}\n- Book a demo: ${SITE}/demo\n`,
);

// ---------- 5. Static files at the site root (favicons, social image) ----------
const staticDir = join(root, "static");
if (existsSync(staticDir)) cpSync(staticDir, dist, { recursive: true });

// Files that now live at the site root must not also sit under /mehmaaan.
for (const f of ["robots.txt", "sitemap.xml"]) rmSync(join(appDir, f), { force: true });

console.log(`SEO build: ${pages.length} prerendered pages, ${posts.length} posts, ${urls.length} sitemap URLs.`);
