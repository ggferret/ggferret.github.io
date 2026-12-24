// Builds the site: reads site.json and every .md file in writings/, writes plain HTML into dist/.
// Run with:  node build.js
const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const DIST = path.join(ROOT, "dist");
const site = JSON.parse(fs.readFileSync(path.join(ROOT, "site.json"), "utf8"));

// Colors for writings that have no image. Each tab gets the next color.
const TILE_COLORS = ["#2f6b57", "#d9734e", "#3d5a80", "#8a5a83", "#b08a3e"];

const esc = s => String(s ?? "").replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const inline = s => esc(s)
  .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
  .replace(/\*(.+?)\*/g, "<em>$1</em>")
  .replace(/!!(.+?)!!/g, '<span class="red">$1</span>');
const slugify = s => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

// ---------- read the writings ----------
function parse(file) {
  const name = path.basename(file);
  const raw = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
  const m = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!m) throw new Error(`${name} needs a --- header at the top (see README)`);
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const key of ["title", "date"]) if (!meta[key]) throw new Error(`${name} is missing "${key}"`);
  if (meta.preview && !fs.existsSync(path.join(ROOT, "images", meta.preview))) {
    console.warn(`! ${name}: images/${meta.preview} not found, using the site's preview image instead`);
    meta.preview = "";
  }
  if (meta.image && !fs.existsSync(path.join(ROOT, "images", meta.image))) {
    console.warn(`! ${name}: images/${meta.image} not found, using a color tile instead`);
    meta.image = "";
  }
  const slug = name.replace(/\.md$/, "").replace(/^\d{4}-\d{2}-\d{2}-/, "");
  const blocks = m[2].trim().split(/\n\s*\n/).map(b => b.trim()).filter(Boolean);
  return { ...meta, slug, blocks };
}

const posts = fs.readdirSync(path.join(ROOT, "writings"))
  .filter(f => f.endsWith(".md"))
  .map(f => parse(path.join(ROOT, "writings", f)))
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

// Tabs: the ones in site.json, plus any new category used in a writing.
const tabs = [...(site.tabs || [])];
for (const p of posts) if (p.category && !tabs.includes(p.category)) tabs.push(p.category);
const tileColor = cat => TILE_COLORS[Math.max(0, tabs.indexOf(cat)) % TILE_COLORS.length];

// ---------- pieces of the page ----------
function prettyDate(iso) {
  const d = new Date(iso + "T12:00:00");
  return isNaN(d) ? iso : d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

const ICONS = {
  instagram: ["Instagram", "https://instagram.com/", `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>`],
  x: ["X", "https://x.com/", `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M18.9 2H22l-7.6 8.7L23.3 22h-7l-5.5-7.2L4.5 22H1.4l8.1-9.3L1 2h7.1l5 6.6L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z"/></svg>`],
  tiktok: ["TikTok", "https://tiktok.com/@", `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M16.6 2h-3.4v13.3a2.9 2.9 0 1 1-2.1-2.8V9.1a6.3 6.3 0 1 0 5.5 6.2V8.6a7.9 7.9 0 0 0 4.4 1.4V6.6a4.5 4.5 0 0 1-4.4-4.6Z"/></svg>`],
  youtube: ["YouTube", "https://youtube.com/@", `<svg viewBox="0 0 24 24" fill="currentColor"><path d="M23 7.2a3 3 0 0 0-2.1-2.1C19 4.6 12 4.6 12 4.6s-7 0-8.9.5A3 3 0 0 0 1 7.2 31 31 0 0 0 .5 12a31 31 0 0 0 .5 4.8 3 3 0 0 0 2.1 2.1c1.9.5 8.9.5 8.9.5s7 0 8.9-.5a3 3 0 0 0 2.1-2.1 31 31 0 0 0 .5-4.8 31 31 0 0 0-.5-4.8ZM9.8 15.1V8.9l5.8 3.1-5.8 3.1Z"/></svg>`],
  email: ["Email", "mailto:", `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>`],
};
function socials() {
  const links = Object.entries(site.socials || {}).filter(([k, v]) => v && ICONS[k]).map(([k, v]) => {
    const [label, base, svg] = ICONS[k];
    const url = /^https?:\/\//.test(v) ? v : base + v.replace(/^@/, "");
    const ext = k === "email" ? "" : ` target="_blank" rel="noopener"`;
    return `<a href="${esc(url)}" aria-label="${label}"${ext}>${svg}</a>`;
  });
  return links.length ? `<div class="socials">${links.join("")}</div>` : "";
}

const initials = site.name.split(/\s+/).map(w => w[0]).join("").slice(0, 2).toUpperCase();

function profile(root) {
  const photo = site.photo && fs.existsSync(path.join(ROOT, "images", site.photo))
    ? `<img class="avatar" src="${root}images/${esc(site.photo)}" alt="${esc(site.name)}">`
    : `<div class="avatar" aria-hidden="true">${esc(initials)}</div>`;
  return `<section class="profile">${photo}<div><h1>${esc(site.name)}</h1>${socials()}<p>${esc(site.bio)}</p></div></section>`;
}

function thumb(p, root) {
  if (p.image) return `<div class="thumb"><img src="${root}images/${esc(p.image)}" alt="" loading="lazy"></div>`;
  return `<div class="thumb"><div class="ph" style="background:${tileColor(p.category)}">${esc(p.category || "")}</div></div>`;
}

function list(items, root) {
  if (!items.length) return `<p class="empty">Nothing here yet.</p>`;
  return `<ul class="list">\n${items.map(p => `<li><a href="${root}writings/${p.slug}.html">${thumb(p, root)}<div>${p.category ? `<span class="tag">${esc(p.category)}</span>` : ""}<h2>${esc(p.title)}</h2>${p.blurb ? `<p>${esc(p.blurb)}</p>` : ""}<span class="date">${esc(prettyDate(p.date))}</span></div></a></li>`).join("\n")}\n</ul>`;
}

// Paragraphs are separated by a blank line. Lines starting with "> " are a quote.
// A paragraph that is only ![caption](file.jpg) shows a picture from images/.
function renderBody(blocks) {
  let html = "", quote = [];
  const flush = () => {
    if (quote.length) html += `<blockquote>${quote.map(q => `<p>${inline(q)}</p>`).join("")}</blockquote>\n`;
    quote = [];
  };
  for (const b of blocks) {
    const img = b.match(/^!\[(.*?)\]\((.+?)\)$/);
    if (img) {
      flush();
      if (!fs.existsSync(path.join(ROOT, "images", img[2]))) console.warn(`! images/${img[2]} not found`);
      html += `<figure><img src="../images/${esc(img[2])}" alt="${esc(img[1])}" loading="lazy">${img[1] ? `<figcaption>${esc(img[1])}</figcaption>` : ""}</figure>\n`;
      continue;
    }
    if (b.startsWith(">")) quote.push(b.split("\n").map(l => l.replace(/^>\s?/, "")).join(" "));
    else { flush(); html += `<p>${inline(b.replace(/\n/g, " "))}</p>\n`; }
  }
  flush();
  return html;
}

// Full web address of a page or image, like https://nathanferrel.com/writings/x.html
const siteUrl = (site.url || "").replace(/\/$/, "");
const fullUrl = rel => `${siteUrl}/${rel}`;

// Tags that make a big preview card when a link is posted on X, iMessage, Facebook and others.
function shareTags({ title, description, url, image, type }) {
  if (!siteUrl) return "";
  const img = image ? fullUrl(`images/${image}`) : "";
  const tags = [
    ["property", "og:site_name", site.name],
    ["property", "og:type", type],
    ["property", "og:title", title],
    ["property", "og:description", description],
    ["property", "og:url", url],
    img && ["property", "og:image", img],
    img && ["property", "og:image:width", "1200"],
    img && ["property", "og:image:height", "630"],
    ["name", "twitter:card", img ? "summary_large_image" : "summary"],
    ["name", "twitter:title", title],
    ["name", "twitter:description", description],
    img && ["name", "twitter:image", img],
  ].filter(Boolean);
  return `<link rel="canonical" href="${esc(url)}">\n` + tags.map(([attr, key, val]) => `<meta ${attr}="${key}" content="${esc(val)}">`).join("\n");
}

function page({ title, description, root, current, content, scripts = "", share = "" }) {
  const nav = [["Home", "index.html"], ...tabs.map(t => [t, `${slugify(t)}.html`])]
    .map(([label, href]) => `<a href="${root}${href}"${label === current ? ` aria-current="page"` : ""}>${esc(label)}</a>`).join("");
  const [first, ...rest] = site.name.split(" ");
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${share}
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;700;800&family=Newsreader:ital,opsz,wght@0,6..72,400;1,6..72,400&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${root}style.css">
</head>
<body>
<header class="topbar"><div class="in">
  <a class="brand" href="${root}index.html">${esc(first)} <span>${esc(rest.join(" "))}</span></a>
  <nav class="tabs" aria-label="Sections">${nav}</nav>
</div></header>
<main>
${content}
</main>
<footer>© ${new Date().getFullYear()} ${esc(site.name)}</footer>
${scripts}
</body>
</html>
`;
}

// ---------- write the site ----------
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(path.join(DIST, "writings"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "src/style.css"), path.join(DIST, "style.css"));
fs.copyFileSync(path.join(ROOT, "src/copy.js"), path.join(DIST, "copy.js"));
// The imposter party game is its own page at /imposter/.
fs.cpSync(path.join(ROOT, "src/imposter"), path.join(DIST, "imposter"), { recursive: true });
// CNAME holds the custom domain (nathanferrel.com) for GitHub Pages.
if (fs.existsSync(path.join(ROOT, "CNAME"))) fs.copyFileSync(path.join(ROOT, "CNAME"), path.join(DIST, "CNAME"));
if (fs.existsSync(path.join(ROOT, "images"))) fs.cpSync(path.join(ROOT, "images"), path.join(DIST, "images"), { recursive: true });

const write = (file, html) => fs.writeFileSync(path.join(DIST, file), html);

write("index.html", page({
  title: `${site.name} — Writings`, description: site.bio, root: "", current: "Home",
  share: shareTags({ title: `${site.name} — Writings`, description: site.bio, url: fullUrl(""), image: site.preview, type: "website" }),
  content: `${profile("")}\n<h2 class="section-title">Latest from ${esc(site.name)}</h2>\n${list(posts, "")}`,
}));

for (const t of tabs) {
  write(`${slugify(t)}.html`, page({
    title: `${t} — ${site.name}`, description: site.bio, root: "", current: t,
    share: shareTags({ title: `${t} — ${site.name}`, description: site.bio, url: fullUrl(`${slugify(t)}.html`), image: site.preview, type: "website" }),
    content: `${profile("")}\n<h2 class="section-title">${esc(t)}</h2>\n${list(posts.filter(p => p.category === t), "")}`,
  }));
}

for (const p of posts) {
  write(`writings/${p.slug}.html`, page({
    title: `${p.title} — ${site.name}`, description: p.blurb || p.title, root: "../", current: p.category,
    share: shareTags({ title: p.title, description: p.blurb || p.title, url: fullUrl(`writings/${p.slug}.html`), image: p.preview || p.image || site.preview, type: "article" }),
    content: `<div class="reading">
<a class="back" href="../index.html">← All writings</a>
${p.category ? `<div><a class="tag" href="../${slugify(p.category)}.html" style="text-decoration:none">${esc(p.category)}</a></div>` : ""}
<h1>${esc(p.title)}</h1>
<span class="date">${esc(prettyDate(p.date))}</span>
${p.image ? `<img class="cover" src="../images/${esc(p.image)}" alt="">` : ""}
<div class="body">
${renderBody(p.blocks)}</div>
<div class="copy"><button id="cp" type="button">Copy text</button><span class="msg" id="msg" aria-live="polite"></span></div>
</div>`,
    scripts: `<script src="../copy.js"></script>`,
  }));
}

console.log(`Built ${posts.length} writing${posts.length === 1 ? "" : "s"} and ${tabs.length} tab${tabs.length === 1 ? "" : "s"} into dist/`);
