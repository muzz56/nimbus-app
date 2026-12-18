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
// Fonts: preload the WOFF2 subsets so they download alongside the JS (useAppFonts.web.ts
// sees the declarations below and skips adding its own).
const fams = ["SchibstedGrotesk_700Bold", "InstrumentSans_400Regular", "InstrumentSans_500Medium", "InstrumentSans_600SemiBold", "InstrumentSans_700Bold"];
const font = (f) => `/nimbus-app/fonts/${f}.woff2`;
const preload = fams.map((f) => `<link rel="preload" href="${font(f)}" as="font" type="font/woff2" crossorigin>`).join("");
const faces = fams.map((f) => `@font-face{font-family:"${f}";src:url("${font(f)}") format("woff2");font-display:swap}`).join("");
if (!html.includes("nimbus-fonts")) html = html.replace("</head>", `${preload}<style id="nimbus-fonts">${faces}</style></head>`);
// Every route needs the root layout chunk, but the entry script only asks for it once it
// has run. Preload it so it downloads alongside the entry. It is the _layout chunk that
// carries the font loader (the "nimbus-fonts" id from useAppFonts.web.ts).
const js = "dist/_expo/static/js/web";
const root = fs.readdirSync(js).find((n) => /^_layout-[0-9a-f]+\.js$/.test(n) && fs.readFileSync(`${js}/${n}`, "utf8").includes("nimbus-fonts"));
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
