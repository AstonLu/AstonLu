// Rebuilds README.md and assets/c-*.svg.  node tools/build.mjs
// The 3D hero is separate: tools/hero3d/encode.sh. The contribution graph: scripts/contrib.mjs.
import { writeFileSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

process.chdir(fileURLToPath(new URL("..", import.meta.url)));

const SANS = `-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif`;
const uri = f => `data:${{ svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg" }[f.split(".").pop()]};base64,${readFileSync(f).toString("base64")}`;
const svgDoc = (w, h, label, css, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">
<style>text{font-family:${SANS}}${css}</style>
${body}
</svg>`;
const THEME = {
  light: { ink: "#181818", muted: "#595959", accent: "#215898", card: "#ffffff", bar: "#f3f5f8", rule: "#d9dee5", m1: "#c0daf6", m2: "#e1edfb", dots: ["#215898", "#4a7fc0", "#86b0e0"] },
  dark: { ink: "#e6edf3", muted: "#9198a1", accent: "#85bbf0", card: "#131a23", bar: "#1b2430", rule: "#2d3846", m1: "#1f4470", m2: "#17304f", dots: ["#c6e0fb", "#85bbf0", "#4a86c4"] },
};

// The hero is a pre-rendered 3D loop (hero3d/render.html -> assets/c-hero3d-*.webp).
const LABEL = "Hi, I'm Aston Lu. Corporate strategy in financial services, Taiwan. Vague problem, clear definition, easier to manage.";

/* ---------- ticker of the background fields ---------- */
function ticker(t) {
  const items = [["FINANCE", 92], ["MANAGEMENT CONSULTING", 262], ["MARTECH", 100], ["E-COMMERCE", 134], ["CONSUMER ELECTRONICS", 250]];
  let x = 0, run = "";
  for (const [w, len] of items) {
    run += `<text x="${x}" y="34" font-size="17" font-weight="700" letter-spacing="1.5" fill="${t.ink}" textLength="${len}" lengthAdjust="spacingAndGlyphs">${w}</text><rect x="${x + len + 24}" y="24" width="8" height="8" rx="2" fill="${t.accent}"/>`;
    x += len + 56;
  }
  return svgDoc(830, 56, "Background: finance, management consulting, MarTech, e-commerce, consumer electronics.",
    `.run{animation:run 28s linear infinite}@keyframes run{to{transform:translateX(-${x}px)}}@media (prefers-reduced-motion:reduce){.run{animation:none}}`,
    `<defs><linearGradient id="f"><stop stop-color="#000"/><stop offset=".08" stop-color="#fff"/><stop offset=".92" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient><mask id="m"><rect width="830" height="56" fill="url(#f)"/></mask></defs>
<path d="M0 1H830M0 55H830" stroke="${t.rule}"/>
<g mask="url(#m)"><g class="run">${run}<g transform="translate(${x} 0)">${run}</g></g></g>`);
}

/* ---------- product cards: browser frame that flips through the site's pages ---------- */
const CARDS = [
  { id: "fi", name: "Financial Intelligence", host: "fi.astonlu.com", paths: ["", "/industry", "/companies"], text: ["Compare Taiwan's financial institutions", "and trace every number to its source"] },
  { id: "fin-ai", name: "Financial AI Daily", host: "fin-ai.astonlu.com", paths: ["", "/daily"], text: ["How financial firms adopt AI", "and what regulators require"] },
  { id: "tokenburn", name: "Tokenburn", host: "tokenburn.astonlu.com", paths: ["", ""], text: ["AI tokens burned across three", "coding agents, priced in USD"] },
  { id: "mappetite", name: "Mappetite", host: "mappetite.astonlu.com", paths: ["", "/filter", "/draw"], text: ["A food map of the 380+ places", "I've rated"] },
  { id: "bezel", name: "Bezel", host: "bezel.astonlu.com", paths: ["", "", ""], text: ["Preview a web page inside true-to-spec", "iPhone, iPad, and MacBook frames"] },
  { id: "peek", name: "Peek", host: "peek.astonlu.com", paths: ["", ""], text: ["Turn an HTML file into a share link", "that you can expire or switch off"] },
];
function card(t, c, k) {
  const n = c.paths.length, D = n * 3.6, step = 100 / n, fade = 100 * .55 / D;
  const f = v => v.toFixed(2);
  // Each page slides in from the right, holds, then leaves to the left; the first is the resting state.
  const delay = i => f(i * 3.6 - D - (k % 3) * .5);
  const css = `.pg{opacity:0;animation:pg ${D}s cubic-bezier(.6,0,.2,1) infinite}@keyframes pg{0%{opacity:0;transform:translateX(60px)}${f(fade)}%,${f(step)}%{opacity:1;transform:none}${f(step + fade)}%,100%{opacity:0;transform:translateX(-60px)}}
.lb{opacity:0;animation:lb ${D}s linear infinite}@keyframes lb{0%{opacity:0}${f(fade)}%,${f(step)}%{opacity:1}${f(step + fade)}%,100%{opacity:0}}
.dot{opacity:.25;animation:dot ${D}s linear infinite}@keyframes dot{0%{opacity:.25}${f(fade)}%,${f(step)}%{opacity:1}${f(step + fade)}%,100%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.pg,.lb,.dot{animation:none}.first{opacity:1}}`;
  const layer = (cls, i) => `class="${cls}${i ? "" : " first"}" style="animation-delay:${delay(i)}s"`;
  return svgDoc(600, 456, `${c.name}: ${c.text.join(" ")}`, css,
    `<defs><clipPath id="c"><rect x="1" y="1" width="598" height="454" rx="15"/></clipPath><clipPath id="s"><rect y="42" width="600" height="300"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="600" height="456" fill="${t.card}"/>
<rect width="600" height="42" fill="${t.bar}"/><circle cx="22" cy="21" r="5.5" fill="#e0685e"/><circle cx="40" cy="21" r="5.5" fill="#e3b04b"/><circle cx="58" cy="21" r="5.5" fill="#64b45c"/>
<rect x="80" y="9" width="300" height="24" rx="12" fill="${t.card}"/>${c.paths.map((p, i) => `<text ${layer("lb", i)} x="94" y="26" font-size="14" fill="${t.muted}">${c.host}${p}</text>`).join("")}
${c.paths.map((_, i) => `<circle ${layer("dot", i)} cx="${578 - (n - 1 - i) * 18}" cy="21" r="4.5" fill="${t.accent}"/>`).join("")}
<g clip-path="url(#s)"><rect y="42" width="600" height="300" fill="#fff"/>${c.paths.map((_, i) => `<g ${layer("pg", i)}><image y="42" width="600" height="300" href="${uri(`tools/source/${c.id}-${i + 1}.jpg`)}"/></g>`).join("")}</g>
<path d="M0 342H600" stroke="${t.rule}"/>
<text x="26" y="380" font-size="27" font-weight="750" fill="${t.ink}">${c.name}</text>
<text x="548" y="380" font-size="28" fill="${t.accent}">→</text>
<text x="26" y="413" font-size="20" fill="${t.muted}">${c.text[0]}</text><text x="26" y="440" font-size="20" fill="${t.muted}">${c.text[1]}</text>
</g><rect x="1" y="1" width="598" height="454" rx="15" fill="none" stroke="${t.rule}" stroke-width="2"/>`);
}

/* ---------- contact buttons ---------- */
const BTNS = [["site", "astonlu.com", "https://astonlu.com", true], ["linkedin", "LinkedIn", "https://www.linkedin.com/in/astonlu"], ["mail", "ceo@astonlu.com", "mailto:ceo@astonlu.com"]];
const button = (t, [, text, , main]) => svgDoc(220, 52, text, "",
  `<rect x="1" y="1" width="218" height="50" rx="25" fill="${main ? "#215898" : t.card}" stroke="${main ? "#215898" : t.accent}" stroke-width="1.5"/><text x="110" y="32" text-anchor="middle" font-size="17" font-weight="600" fill="${main ? "#fff" : t.accent}">${text}</text>`);

for (const [n, t] of Object.entries(THEME)) {
  const out = (name, s) => writeFileSync(`assets/c-${name}-${n}.svg`, s);
  out("ticker", ticker(t));
  CARDS.forEach((c, k) => out(`card-${c.id}`, card(t, c, k)));
  BTNS.forEach(b => out(`btn-${b[0]}`, button(t, b)));
}
const pic = (name, alt, width) => `<picture><source media="(prefers-color-scheme: dark)" srcset="assets/${name}-dark.svg"><img alt="${alt}" src="assets/${name}-light.svg" width="${width}"></picture>`;
const srcs = [["(prefers-reduced-motion: reduce) and (max-width: 600px) and (prefers-color-scheme: dark)", "mobile-dark-still.png"], ["(prefers-reduced-motion: reduce) and (max-width: 600px)", "mobile-light-still.png"],
  ["(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)", "dark-still.png"], ["(prefers-reduced-motion: reduce)", "light-still.png"],
  ["(max-width: 600px) and (prefers-color-scheme: dark)", "mobile-dark.webp"], ["(max-width: 600px)", "mobile-light.webp"], ["(prefers-color-scheme: dark)", "dark.webp"]];
const heroPic = `<picture>
${srcs.map(([m, f]) => `  <source media="${m}" srcset="assets/c-hero3d-${f}">`).join("\n")}
  <img alt="${LABEL}" src="assets/c-hero3d-light.webp" width="100%">
</picture>`;
const readme = [
  heroPic,
  `<p>I work in corporate strategy at a financial institution. I like taking vague problems, defining them clearly, and using data, design, and AI to make them easier to manage.</p>
<p>My background spans finance, management consulting, MarTech, e-commerce, and consumer electronics.</p>
<p><b>Academic background</b> · National Taiwan University (NTU)</p>`,
  pic("c-ticker", "Finance · Management consulting · MarTech · E-commerce · Consumer electronics", "100%"),
  `<h2>Things I've built</h2>
<p align="center">
${CARDS.map(c => `<a href="https://${c.host}">${pic(`c-card-${c.id}`, `${c.name}: ${c.text.join(" ")}`, 410)}</a>`).join("\n")}
</p>
<p>Also: <a href="https://drop.astonlu.com">Drop</a> (send files that expire after three hours)<br>
Source code: <a href="https://github.com/AstonLu/fi-ai-hot">Financial AI Daily</a> · <a href="https://github.com/AstonLu/tokenburn">Tokenburn</a></p>
<p>I build these with AI and coding agents, and I'm particular about two things: data you can trace, and an interface that feels smooth to use.</p>`,
  `<h2>The last twelve months</h2>\n${pic("activity-3d", "Contributions in the last year", "100%")}`,
  `<h2>Outside of work</h2>
<p>🏃 Four half-marathons · 📷 Walks and trips with a Fujifilm camera · 🗺️ Planning the itinerary is part of the trip</p>
<h2>Find me</h2>
<p align="center">
${BTNS.map(b => `<a href="${b[2]}">${pic(`c-btn-${b[0]}`, b[1], 200)}</a>`).join("\n")}
</p>`,
].join("\n\n") + "\n";
writeFileSync("README.md", readme);
console.log("ok");
