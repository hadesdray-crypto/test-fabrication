#!/bin/bash
set -e; cd "$(dirname "$0")"; mkdir -p www/polices
node_modules/.bin/esbuild src/ui.js --bundle --minify --format=iife --target=chrome80 --outfile=www/app.js --log-level=warning
cp src/index.html src/style.css www/; [ -f src/couverture.jpg ] && cp src/couverture.jpg www/ || true
for w in 400 500 600 700; do cp node_modules/@fontsource/barlow/files/barlow-latin-$w-normal.woff2 www/polices/barlow-$w.woff2; done
ls -la www | tail -5
