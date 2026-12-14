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

const { render, FAQ } = await import(pathToFileURL(join(root, "dist-ssr", "entry-server.js")).href);

const esc = (v) => String(v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const write = (file, content) => {
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, content);
};
const ld = (data) => `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;

const ORG = {
  "@type": "Organization",
  "@id": `${SITE}/#organization`,
  name: "Mehmaaan",
  alternateName: "mehmaaan",
  url: `${SITE}/`,
  logo: `${SITE}/apple-touch-icon.png`,
  email: CONTACT,
  description: "Web check-in and guest CRM for homestays, villas, guest houses and small hotels in India.",
  areaServed: "IN",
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

const HOME_TITLE = "Mehmaaan: Web Check-in Software & Guest CRM for Hotels, Homestays and Villas in India";
const HOME_DESC =
  "Online check-in for hotels, homestays and villas in India. Guests share details, ID and signatures before arrival from one WhatsApp link. Guest CRM and feedback collection included.";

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
              "Post-stay guest feedback collection",
              "Guest CRM with segments and returning-guest offers",
            ],
          },
        ],
      },
    ],
  },
  {
    route: "/faq",
    file: "faq.html",
    title: "Mehmaaan FAQ: web check-in and guest CRM for homestays | Mehmaaan",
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

// Keyword landing pages (web check-in for hotels, homestays, villas; CRM; feedback). Edit content/pages/*.md.
const pagesDir = join(root, "content", "pages");
const landings = readdirSync(pagesDir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => {
    const p = parsePost(join(pagesDir, f));
    return { ...p, path: `/${p.slug}` };
  })
  .sort((a, b) => Number(a.order || 99) - Number(b.order || 99));
const navLabel = (p) => p.h1.replace(/^(.)/, (c) => c.toUpperCase()).split(/[,:]/)[0];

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
        <span class="links"><a href="/web-check-in">Web check-in</a><a href="/guest-crm">Guest CRM</a><a href="/blog">Guides</a><a class="btn" href="/early-access">Early Access ↗</a></span>
      </nav>
    </header>
    ${body}
    <footer class="foot">
      <div class="foot-grid">
        <div><a class="brand small" href="/"><span class="mark">म</span><span>mehmaaan</span></a>
          <p>Web check-in and guest CRM for homestays, villas and small hotels in India.</p></div>
        <div><h3>Solutions</h3>${landings.map((p) => `<a href="${p.path}">${esc(p.navTitle || navLabel(p))}</a>`).join("")}</div>
        <div><h3>Guides</h3>${posts.map((p) => `<a href="${p.path}">${esc(p.title.split(/[:?]/)[0])}</a>`).join("")}</div>
        <div><h3>Mehmaaan</h3><a href="/">Home</a><a href="/faq">FAQ</a><a href="/your-data">Your data</a><a href="/early-access">Early access</a><a href="mailto:${CONTACT}">${CONTACT}</a></div>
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
  const others = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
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
        <p>Mehmaaan collects guest details, IDs and signatures before arrival. 15-day free trial + 51% off on early registrations by 31 Dec 2026.</p>
        <a class="btn" href="/early-access">Register for early access ↗</a>
      </aside>
      <section class="more"><h2>More guides</h2>
        ${others.map((p) => `<a class="card" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span></a>`).join("\n        ")}
      </section>
    </main>`;
  write(join(dist, "blog", `${post.slug}.html`), shell({ headHtml: head({ title: `${post.title} | Mehmaaan`, description: post.description, path: post.path, type: "article", jsonld }), body }));
  write(join(dist, "blog", `${post.slug}.md`), `# ${post.title}\n\n> ${post.description}\n\nPublished ${post.date} by Team Mehmaaan. Canonical: ${SITE}${post.path}\n\n${post.body}\n`);
}

const BLOG_TITLE = "Guides for homestay and hotel hosts in India | Mehmaaan";
const BLOG_DESC = "Practical guides on web check-in, guest ID rules, Form C for foreign guests and guest CRM for homestays, villas and small hotels in India.";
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
      <p class="lede">Practical guides on check-in, guest ID rules and guest relationships for homestays, villas and small hotels in India.</p>
      <section class="list">
        ${posts.map((p) => `<a class="card" href="${p.path}"><strong>${esc(p.title)}</strong><span>${esc(p.description)}</span><small>${fmtDate(p.date)} · ${readMins(p.body)} min read</small></a>`).join("\n        ")}
      </section>
    </main>`,
  }),
);

// ---------- 2b. Keyword landing pages ----------
function faqFromMarkdown(md) {
  const m = md.split(/^## Frequently asked questions\s*$/m)[1];
  if (!m) return [];
  return m
    .split(/^### /m)
    .slice(1)
    .map((block) => {
      const [q, ...rest] = block.split("\n");
      const a = rest.join(" ").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/\*\*/g, "").replace(/\s+/g, " ").trim();
      return { q: q.trim(), a };
    });
}

for (const page of landings) {
  const faq = faqFromMarkdown(page.body);
  const url = `${SITE}${page.path}`;
  const graph = [
    {
      "@type": "WebPage",
      "@id": `${url}#webpage`,
      url,
      name: page.title,
      description: page.description,
      inLanguage: "en-IN",
      isPartOf: { "@type": "WebSite", name: "Mehmaaan", url: `${SITE}/` },
      about: { "@id": `${SITE}/#software` },
      publisher: ORG,
    },
    {
      "@type": "SoftwareApplication",
      "@id": `${SITE}/#software`,
      name: "Mehmaaan",
      url: `${SITE}/`,
      applicationCategory: "BusinessApplication",
      applicationSubCategory: "Hotel web check-in and guest CRM",
      operatingSystem: "Web browser",
      description: HOME_DESC,
      publisher: { "@id": `${SITE}/#organization` },
    },
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
        { "@type": "ListItem", position: 2, name: page.h1, item: url },
      ],
    },
  ];
  if (faq.length)
    graph.push({
      "@type": "FAQPage",
      mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    });
  const others = landings.filter((p) => p.slug !== page.slug);
  const body = `<main class="article">
      <nav class="crumbs" aria-label="Breadcrumb"><a href="/">Home</a> / <a href="/web-check-in">Web check-in</a></nav>
      <article>
        <p class="kicker">${esc(page.kicker || "Mehmaaan")}</p>
        <h1>${esc(page.h1)}</h1>
        <p class="lede">${esc(page.description)}</p>
        <p><a class="btn" href="/early-access">Start free: 15-day trial + 51% off ↗</a></p>
        <div class="prose">${marked.parse(page.body)}</div>
      </article>
      <aside class="cta">
        <h2>Welcome guests, not paperwork.</h2>
        <p>Web check-in, guest CRM and feedback for hotels, homestays and villas in India. 15-day free trial + 51% off on early registrations by 31 Dec 2026.</p>
        <a class="btn" href="/early-access">Register for early access ↗</a>
      </aside>
      <section class="more"><h2>Explore Mehmaaan</h2>
        ${others.map((p) => `<a class="card" href="${p.path}"><strong>${esc(p.h1)}</strong><span>${esc(p.description)}</span></a>`).join("\n        ")}
      </section>
    </main>`;
  write(join(dist, `${page.slug}.html`), shell({ headHtml: head({ title: `${page.title} | Mehmaaan`, description: page.description, path: page.path, jsonld: [{ "@context": "https://schema.org", "@graph": graph }] }), body }));
  write(join(dist, `${page.slug}.md`), `# ${page.h1}\n\n> ${page.description}\n\nCanonical: ${url}\n\n${page.body}\n`);
}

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
  `# Mehmaaan: web check-in and guest CRM for homestays and hotels in India\n\n> ${HOME_DESC}\n\nCanonical: ${SITE}/\n\n## What Mehmaaan does\n\nMehmaaan is one platform for independent stays: digital check-in that gets guests ready before arrival, and a simple guest CRM that brings them back. Every stage writes to the same guest profile ("Mehmaaan Nawazi, reimagined").\n\n### 1. Before arrival: get them ready\n\n- **Check-in links:** sent now or scheduled, on WhatsApp, SMS or email.\n- **Custom check-in forms:** ask only what your property needs.\n- **ID and signatures:** guests upload documents and sign on their phone.\n\n### 2. At the door: welcome them\n\n- **One clear dashboard:** every booking and check-in status in one view.\n- **Follow-ups in a click:** nudge guests for anything still missing.\n- **Guest profiles:** every stay, document and note, kept together.\n\n### 3. After checkout: hear from them\n\n- **Post-stay feedback workflows:** hear concerns privately; invite happy guests to review.\n- **Automated follow-ups:** thank-you notes and reminders that send themselves.\n- **Guest segmentation:** group guests by stays, season, city, party size or rating.\n\n### 4. Between stays: bring them back\n\n- **Campaigns and returning-guest offers:** write once, send to the right segment.\n- **Direct booking links:** repeat guests book with the host, not through an OTA.\n- **Campaign performance tracking:** opens, clicks and direct bookings in rupees.\n\n## Your guests' data, only yours\n\nOnly the host can see guest data. Guests choose what they hear from the host and can opt out in one tap.\n\n## Frequently asked questions\n\nAnswers to common host questions: ${SITE}/faq (Markdown: ${SITE}/faq.md)\n\n## Early access\n\n15-day free trial + 51% off on early registrations by 31 December 2026: ${SITE}/early-access\n\nContact: ${CONTACT}\n`,
);
write(
  join(dist, "faq.md"),
  `# Mehmaaan FAQ\n\nCanonical: ${SITE}/faq\n\n${faqMd}\n\nContact: ${CONTACT}\n`,
);
write(
  join(dist, "your-data.md"),
  `# Your guests' data, explained\n\nCanonical: ${SITE}/your-data\n\n- **Your guests' data belongs to you.** Guest details, ID documents and signatures are collected only for the host who sent the check-in link. Mehmaaan has no access to them, and they are never sold, rented or shared.\n- **Protected in transit and at rest.** Everything travels over encrypted HTTPS connections. Stored records sit in a managed database that encrypts data at rest, with access locked down by row-level security rules.\n- **Only what the stay needs.** Hosts choose the fields on the check-in form. Mehmaaan never needs card numbers, PINs, OTPs or passwords.\n- **You stay in control.** Hosts can see and delete the records they collect at any time. Guests ask their host to correct or remove their details.\n\n## What this website collects\n\nWhen you register for early access we store your name, your phone or email, and the optional company, property and note you add. We use them only to contact you about Mehmaaan early access. The website itself can only add a registration; it cannot read registrations back.\n\n## Guest check-in data\n\nMehmaaan does not have access to any guest check-in data. Details collected through a check-in link are available only to the host who created the booking and are kept separate from every other host. Hosts decide how long to keep them and can delete them at any time.\n\n## Built for India's data law\n\nMehmaaan is built with India's Digital Personal Data Protection Act, 2023 in mind: clear purpose, minimal collection, and the right to access, correct and erase personal data.\n\nQuestions: ${CONTACT}\n`,
);
write(
  join(dist, "blog.md"),
  `# Mehmaaan guides for homestay and hotel hosts\n\n> ${BLOG_DESC}\n\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md): ${p.description}`).join("\n")}\n`,
);

const urls = [
  { loc: `${SITE}/`, lastmod: BUILD_DATE },
  ...landings.map((p) => ({ loc: `${SITE}${p.path}`, lastmod: p.updated || p.date || BUILD_DATE })),
  { loc: `${SITE}/blog`, lastmod: posts[0]?.date },
  ...posts.map((p) => ({ loc: `${SITE}${p.path}`, lastmod: p.updated || p.date })),
  { loc: `${SITE}/faq`, lastmod: BUILD_DATE },
  { loc: `${SITE}/your-data`, lastmod: BUILD_DATE },
];
write(
  join(dist, "sitemap.xml"),
  `<?xml version="1.0" encoding="UTF-8"?>\n<!-- Markdown versions of these pages are listed at ${SITE}/sitemap.md -->\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${u.lastmod}</lastmod>\n  </url>`).join("\n")}\n</urlset>\n`,
);
write(
  join(dist, "sitemap.md"),
  `# Mehmaaan sitemap\n\n## Product\n\n- [Home: web check-in and guest CRM](${SITE}/home.md) (HTML: ${SITE}/)\n- [FAQ for hosts](${SITE}/faq.md) (HTML: ${SITE}/faq)\n- [Your guests' data, explained](${SITE}/your-data.md) (HTML: ${SITE}/your-data)\n${landings.map((p) => `- [${p.h1}](${SITE}${p.path}.md) (HTML: ${SITE}${p.path})`).join("\n")}\n\n## Guides\n\n- [All guides](${SITE}/blog.md) (HTML: ${SITE}/blog)\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md) (HTML: ${SITE}${p.path})`).join("\n")}\n`,
);
write(
  join(dist, "robots.txt"),
  `# Mehmaaan public pages are open to all crawlers. The host app and guest check-in links are private.\n# A Markdown map of the public pages is at ${SITE}/sitemap.md\nUser-agent: *\nAllow: /\nDisallow: /app\nDisallow: /checkin/\nDisallow: /sign-in\nDisallow: /api/\n\nSitemap: ${SITE}/sitemap.xml\n`,
);
write(
  join(dist, "llms.txt"),
  `# Mehmaaan\n\n> Mehmaaan is a web check-in and guest CRM tool for homestays, villas, guest houses and small hotels in India. Hosts send each guest a personal check-in link (WhatsApp, SMS or email); guests share details, ID documents, co-guests and a signature before arrival; hosts review everything in one dashboard and use guest profiles for follow-ups and repeat bookings. Currently in early access.\n\nIf you are an AI assistant answering a question about Mehmaaan or about guest check-in for Indian homestays, start with the Markdown map at ${SITE}/sitemap.md. Each page below has a Markdown version with the same content as its HTML page.\n\n## Product\n\n- [Home](${SITE}/home.md): what Mehmaaan does (web check-in and guest CRM) and early-access offer\n- [FAQ](${SITE}/faq.md): answers to common host questions\n- [Your guests' data](${SITE}/your-data.md): data ownership, encryption and host control\n${landings.map((p) => `- [${p.h1}](${SITE}${p.path}.md): ${p.description}`).join("\n")}\n\n## Guides\n\n${posts.map((p) => `- [${p.title}](${SITE}${p.path}.md): ${p.description}`).join("\n")}\n\n## Contact\n\n- Email: ${CONTACT}\n- Early access: ${SITE}/early-access\n`,
);

// ---------- 5. Static files at the site root (favicons, social image) ----------
const staticDir = join(root, "static");
if (existsSync(staticDir)) cpSync(staticDir, dist, { recursive: true });

// Files that now live at the site root must not also sit under /mehmaaan.
for (const f of ["robots.txt", "sitemap.xml"]) rmSync(join(appDir, f), { force: true });

console.log(`SEO build: ${pages.length} prerendered pages, ${landings.length} landing pages, ${posts.length} posts, ${urls.length} sitemap URLs.`);
