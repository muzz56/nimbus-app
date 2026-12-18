#!/usr/bin/env bash
# Builds the web version into dist/ for GitHub Pages (served at /nimbus-app).
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf dist
npx expo export -p web

# Pages runs Jekyll by default, which hides folders starting with "_" (like _expo/).
touch dist/.nojekyll
cp assets/og.png dist/og.png

# Describe the page for link previews.
node -e '
const fs = require("fs");
const f = "dist/index.html";
let html = fs.readFileSync(f, "utf8");
const desc = "Nimbus: a React Native (Expo) self-care app for a fictional prepaid carrier, running in the browser with react-native-web.";
const site = "https://muzz56.github.io/nimbus-app/";
const meta = [
  `<meta name="description" content="${desc}" />`,
  `<meta property="og:type" content="website" />`,
  `<meta property="og:title" content="Nimbus · a carrier app, from sign-up to self-care" />`,
  `<meta property="og:description" content="${desc}" />`,
  `<meta property="og:url" content="${site}" />`,
  `<meta property="og:image" content="${site}og.png" />`,
  `<meta property="og:image:width" content="1200" />`,
  `<meta property="og:image:height" content="630" />`,
  `<meta name="twitter:card" content="summary_large_image" />`,
  `<meta name="twitter:image" content="${site}og.png" />`,
].join("");
if (!html.includes("name=\"description\"")) html = html.replace("</head>", meta + "</head>");
html = html.replace("<body>", "<body style=\"background:#151312\">");
// A launch screen, as a native app has: the mark, centred, painted with the HTML. React replaces
// it when it first renders into #root, so it costs no layout shift.
const bars = [9.5, 21.625, 33.75, 45.875].map((x) => `<rect x="${x}" y="14" width="8.625" height="36" fill="#FF5A36"/>`).join("");
const launch = `<div style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center" aria-hidden="true"><svg width="72" height="45" viewBox="9.5 18 45 28"><defs><clipPath id="launch"><circle cx="27.5" cy="32" r="14"/><circle cx="44.5" cy="36" r="10"/><rect x="9.5" y="32" width="45" height="14" rx="7"/></clipPath></defs><g clip-path="url(#launch)">${bars}</g></svg></div>`;
html = html.replace("<div id=\"root\"></div>", `<div id="root">${launch}</div>`);
// Every route needs the root layout chunk, but the entry script only asks for it once it
// has run. Preload it so it downloads alongside the entry. It is the _layout chunk that
// carries the root providers (it mentions "SafeAreaProvider" or "PortalHost"); the tabs
// layout chunk mentions neither.
const js = "dist/_expo/static/js/web";
const root = fs.readdirSync(js).find((n) => /^_layout-[0-9a-f]+\.js$/.test(n) && /SafeAreaProvider|PortalHost/.test(fs.readFileSync(`${js}/${n}`, "utf8")));
if (!root) console.warn("build-web: root layout chunk not found, not preloaded");
else if (!html.includes(root)) html = html.replace("</head>", `<link rel="preload" href="/nimbus-app/_expo/static/js/web/${root}" as="script"></head>`);
fs.writeFileSync(f, html);
'

# Give every route its own copy of the app shell (e.g. dist/payment.html), so a
# reload or deep link gets a 200 from GitHub Pages instead of the 404 page.
# Anything not listed still falls back to the shell through 404.html.
node -e '
const fs = require("fs");
const path = require("path");
const shell = fs.readFileSync("dist/index.html");
const routes = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(full);
    else if (/\.tsx$/.test(e.name) && !e.name.startsWith("_")) {
      const route = path.relative("src/app", full).replace(/\.tsx$/, "").replace(/\([^)]+\)\//g, "");
      if (route !== "index") routes.push(route);
    }
  }
})("src/app");
// Help topics are the only dynamic route; their ids come from src/data/catalog.ts.
const catalog = fs.readFileSync("src/data/catalog.ts", "utf8");
const start = catalog.indexOf("export const HELP_TOPICS");
const end = catalog.indexOf("\nexport ", start + 1);
const block = catalog.slice(start, end === -1 ? undefined : end);
const ids = [...block.matchAll(/id: \x27([a-z-]+)\x27/g)].map((m) => m[1]);
for (const r of routes.flatMap((r) => (r.includes("[id]") ? ids.map((id) => r.replace("[id]", id)) : [r]))) {
  const out = path.join("dist", r + ".html");
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, shell);
}
console.log("Route pages:", routes.length, "plus", ids.length, "help topics");
'
cp dist/index.html dist/404.html
echo "Built dist/"
