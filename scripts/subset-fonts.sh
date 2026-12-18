#!/usr/bin/env bash
# Builds the web fonts in public/fonts: the same Google Fonts files the native app
# loads, cut down to Latin (with French and the punctuation the copy uses) and
# compressed as WOFF2. Needs fonttools with brotli: pip install fonttools brotli.
# The output is committed, so the normal build doesn't need Python.
set -euo pipefail
cd "$(dirname "$0")/.."
UNICODES="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+2074,U+20AC,U+2122,U+2190-2199,U+2212,U+2215,U+2248,U+2260,U+2264-2265"
subset() { # <ttf> <out name>
  pyftsubset "$1" --unicodes="$UNICODES" --layout-features='kern,liga,calt,tnum,lnum,case' \
    --flavor=woff2 --output-file="public/fonts/$2.woff2"
}
G=node_modules/@expo-google-fonts
subset $G/schibsted-grotesk/700Bold/SchibstedGrotesk_700Bold.ttf SchibstedGrotesk_700Bold
subset $G/instrument-sans/400Regular/InstrumentSans_400Regular.ttf InstrumentSans_400Regular
subset $G/instrument-sans/500Medium/InstrumentSans_500Medium.ttf InstrumentSans_500Medium
subset $G/instrument-sans/600SemiBold/InstrumentSans_600SemiBold.ttf InstrumentSans_600SemiBold
subset $G/instrument-sans/700Bold/InstrumentSans_700Bold.ttf InstrumentSans_700Bold
ls -l public/fonts
