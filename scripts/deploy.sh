#!/usr/bin/env bash
# Builds the web app and force-pushes dist/ to the gh-pages branch of "origin".
# Uses your normal git credentials. If GH_TOKEN is set, it is passed to git
# for this push only (never written to disk).
set -euo pipefail
cd "$(dirname "$0")/.."

bash scripts/build-web.sh

REMOTE_URL="$(git remote get-url origin)"
NAME="$(git config user.name)"
EMAIL="$(git config user.email)"
SHA="$(git rev-parse --short HEAD)"

cd dist
rm -rf .git
git init -q -b gh-pages
git add -A
git -c user.name="$NAME" -c user.email="$EMAIL" commit -q -m "Deploy web build from ${SHA}"
if [ -n "${GH_TOKEN:-}" ]; then
  git -c credential.helper= \
    -c 'credential.helper=!f(){ echo username=x-access-token; echo "password=$GH_TOKEN"; }; f' \
    push -f "$REMOTE_URL" gh-pages "$@"
else
  git push -f "$REMOTE_URL" gh-pages "$@"
fi
rm -rf .git
echo "Deployed to gh-pages"
