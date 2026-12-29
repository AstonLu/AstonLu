// Draws the contribution graph as self-hosted SVGs. No dependencies.
// CI:    GITHUB_TOKEN=... node scripts/contrib.mjs --fetch AstonLu assets
// Local: node scripts/contrib.mjs calendar.json assets [suffix]
import { readFileSync, writeFileSync } from "node:fs";

const [src, a, b] = process.argv.slice(2);
let data, out, suffix = "";
if (src === "--fetch") {
  const query = `query($u:String!){user(login:$u){contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionCount contributionLevel}}}}}}`;
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${process.env.GITHUB_TOKEN}`, "User-Agent": "contrib-svg" },
    body: JSON.stringify({ query, variables: { u: a } }),
  });
  data = await res.json();
  if (!res.ok || data.errors) throw new Error(JSON.stringify(data.errors ?? res.status)); // keep the old SVG
  out = b;
} else {
  data = JSON.parse(readFileSync(src, "utf8"));
  out = a; suffix = b ?? "";
}

const cal = data.data.user.contributionsCollection.contributionCalendar;
const LEVEL = { NONE: 0, FIRST_QUARTILE: 1, SECOND_QUARTILE: 2, THIRD_QUARTILE: 3, FOURTH_QUARTILE: 4 };
const THEME = {
  light: { ink: "#181818", muted: "#595959", walker: "#d9822b", c: ["#eef0f3", "#c0daf6", "#86b0e0", "#4a7fc0", "#215898"] },
  dark: { ink: "#e6edf3", muted: "#9198a1", walker: "#f0b35a", c: ["#171c24", "#17365c", "#22538a", "#3f7cc0", "#85bbf0"] },
};
const STEP = 15.4, SIZE = 12, X = 8, Y = 58;
const W = 830, H = Math.ceil(Y + 7 * STEP + 8);

function svg(t, walk) {
  let cells = "", months = "", last = "", lastX = -99;
  cal.weeks.forEach((w, i) => {
    const x = X + i * STEP;
    const m = new Date(w.contributionDays[0].date + "T00:00:00Z").toLocaleString("en", { month: "short", timeZone: "UTC" });
    const partial = i === 0 && cal.weeks[2]?.contributionDays[0].date.slice(5, 7) !== w.contributionDays[0].date.slice(5, 7);
    if (!partial && m !== last && x - lastX > 40 && x < W - 30) { months += `<text x="${x}" y="48">${m}</text>`; lastX = x; }
    last = m;
    let col = "";
    for (const d of w.contributionDays) {
      const row = new Date(d.date + "T00:00:00Z").getUTCDay();
      col += `<rect x="${x.toFixed(1)}" y="${(Y + row * STEP).toFixed(1)}" width="${SIZE}" height="${SIZE}" rx="2.5" fill="${t.c[LEVEL[d.contributionLevel]]}"/>`;
    }
    cells += `<g class="col" style="animation-delay:${i * 18}ms">${col}</g>`;
  });
  let walker = "";
  if (walk) {
    let path = "";
    cal.weeks.forEach((_, i) => {
      const x = (X + i * STEP + SIZE / 2).toFixed(1), top = (Y + SIZE / 2).toFixed(1), bottom = (Y + 6 * STEP + SIZE / 2).toFixed(1);
      const [from, to] = i % 2 ? [bottom, top] : [top, bottom];
      path += `${i ? "L" : "M"}${x} ${from}L${x} ${to}`;
    });
    for (let n = 0; n < 6; n++)
      walker += `<rect class="walk" x="-6" y="-6" width="12" height="12" rx="3" fill="${t.walker}" opacity="${1 - n * 0.14}"><animateMotion dur="60s" begin="${-60 + n * 0.11}s" repeatCount="indefinite" path="${path}"/></rect>`;
  }
  const total = cal.totalContributions.toLocaleString("en-US");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${total} contributions in the last year">
<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;font-size:12px;fill:${t.muted}}.n{font-size:22px;font-weight:700;fill:${t.ink}}.col{animation:in .5s ease-out both}@keyframes in{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:reduce){.col{animation:none}.walk{display:none}}</style>
<text x="${X}" y="22"><tspan class="n">${total}</tspan><tspan dx="8">contributions in the last year</tspan></text>
${months}${cells}${walker}
</svg>`;
}

// Isometric "skyline": one block per day, height by count (by level if the count is missing).
const SKY = {
  light: ["#e6e9ee", "#b9d3f3", "#7fabdf", "#4479bd", "#1d4f8c"],
  dark: ["#1a212b", "#1c4270", "#2a62a3", "#4a8bd0", "#9ccaf8"],
};
const shade = (hex, f) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * f).toString(16).padStart(2, "0")).join("");
function skyline(t, name) {
  // u = one week step, v = one day step (screen pixels); k leaves a gap between blocks.
  const W = 830, H = 500, u = [13.2, 4.3], v = [-11, 10], ox = 108, oy = 150, k = .86;
  const at = (c, r) => [ox + c * u[0] + r * v[0], oy + c * u[1] + r * v[1]];
  const days = cal.weeks.flatMap((w, c) => w.contributionDays.map(d => ({ ...d, c, r: new Date(d.date + "T00:00:00Z").getUTCDay() })));
  const max = Math.max(1, ...days.map(d => d.contributionCount ?? 0));
  const n = x => x.toFixed(1), a = `${n(u[0] * k)} ${n(u[1] * k)}`, b = `${n(v[0] * k)} ${n(v[1] * k)}`;
  const na = `${n(-u[0] * k)} ${n(-u[1] * k)}`, nb = `${n(-v[0] * k)} ${n(-v[1] * k)}`;
  const rows = {};
  for (const d of days) {
    const lv = LEVEL[d.contributionLevel];
    const h = !lv ? 3 : d.contributionCount === undefined ? 3 + lv * 26 : 10 + Math.sqrt(d.contributionCount / max) * 128;
    const [x, y] = at(d.c, d.r), top = SKY[name][lv];
    (rows[d.c + d.r] ??= []).push(
      `<path fill="${top}" d="M${n(x)} ${n(y - h)}l${a}l${b}l${na}z"/>` +
      `<path fill="${shade(top, .76)}" d="M${n(x + v[0] * k)} ${n(y + v[1] * k - h)}l${a}v${n(h)}l${na}z"/>` +
      `<path fill="${shade(top, .58)}" d="M${n(x + u[0] * k)} ${n(y + u[1] * k - h)}l${b}v${n(h)}l${nb}z"/>`);
  }
  const blocks = Object.entries(rows).sort((p, q) => p[0] - q[0]).map(([i, f]) =>
    `<g class="in" style="animation-delay:${i * 22}ms"><g class="wave" style="animation-delay:${(2 + i * .045).toFixed(3)}s">${f.join("")}</g></g>`).join("");
  let months = "", last = "", lastC = -9;
  cal.weeks.forEach((w, c) => {
    const m = new Date(w.contributionDays[0].date + "T00:00:00Z").toLocaleString("en", { month: "short", timeZone: "UTC" });
    if (last && m !== last && c - lastC > 2) { const [x, y] = at(c, 8.4); months += `<text x="${n(x)}" y="${n(y + 8)}" text-anchor="middle">${m}</text>`; lastC = c; }
    last = m;
  });
  const total = cal.totalContributions.toLocaleString("en-US");
  const active = days.filter(d => LEVEL[d.contributionLevel]).length;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${total} contributions in the last year, ${active} active days">
<style>text{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;font-size:13px;fill:${t.muted}}.n{font-size:64px;font-weight:800;fill:${t.ink};letter-spacing:-2px}.m{font-size:18px}.in{animation:in .7s cubic-bezier(.22,1,.36,1) both}@keyframes in{from{opacity:0;transform:translateY(26px)}to{opacity:1;transform:none}}.wave{animation:wave 9s ease-in-out infinite}@keyframes wave{0%,14%,100%{transform:none}6%{transform:translateY(-9px)}}@media (prefers-reduced-motion:reduce){.in,.wave{animation:none}}</style>
<text class="n" x="${W - 12}" y="66" text-anchor="end">${total}</text>
<text class="m" x="${W - 12}" y="96" text-anchor="end">contributions in the last year</text>
<text class="m" x="${W - 12}" y="122" text-anchor="end">${active} active days</text>
${blocks}${months}
</svg>`;
}

for (const [name, t] of Object.entries(THEME)) {
  writeFileSync(`${out}/activity-3d${suffix}-${name}.svg`, skyline(t, name));
  if (src === "--fetch") continue; // the flat graphs are only for local drafts
  writeFileSync(`${out}/activity${suffix}-${name}.svg`, svg(t, false));
  writeFileSync(`${out}/activity-walk${suffix}-${name}.svg`, svg(t, true));
}
