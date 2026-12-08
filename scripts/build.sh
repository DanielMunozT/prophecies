#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v quarto >/dev/null 2>&1; then
  quarto_bin="$(command -v quarto)"
elif [[ -x "$HOME/.local/bin/quarto" ]]; then
  quarto_bin="$HOME/.local/bin/quarto"
else
  echo "Install Quarto 1.11.9: https://quarto.org/docs/get-started/" >&2
  exit 1
fi
rm -rf _site
mkdir -p _site
cp -R site/. _site/
"$quarto_bin" render books/daniel --to html
"$quarto_bin" render books/revelation --to html
"$quarto_bin" render books/es/daniel --to html
"$quarto_bin" render books/es/revelation --to html
python3 scripts/check-site.py _site
