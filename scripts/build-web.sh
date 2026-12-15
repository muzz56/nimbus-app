#!/usr/bin/env bash
# Builds the web version into dist/ for GitHub Pages (served at /nimbus-app).
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf dist
npx expo export -p web

# Pages runs Jekyll by default, which hides folders starting with "_" (like _expo/).
touch dist/.nojekyll

# Describe the page for link previews.
node -e '
const fs = require("fs");
const f = "dist/index.html";
let html = fs.readFileSync(f, "utf8");
const meta = `<meta name="description" content="Nimbus: a React Native (Expo) self-care app for a fictional prepaid carrier, running in the browser with react-native-web." />`;
if (!html.includes("name=\"description\"")) html = html.replace("</head>", meta + "</head>");
html = html.replace("<body>", "<body style=\"background:#121433\">");
fs.writeFileSync(f, html);
'

# Deep links (e.g. /nimbus-app/payment) fall back to the app shell.
cp dist/index.html dist/404.html
echo "Built dist/"
