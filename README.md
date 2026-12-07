# Prophecies

Public website: https://prophecies.munoz.app/

Two Quarto HTML books by Daniel Muñoz:

- [Daniel](https://prophecies.munoz.app/daniel/)
- [Revelation](https://prophecies.munoz.app/revelation/)

This repository contains released manuscript files and website infrastructure.
Research is maintained separately. Do not place unpublished notes here.

## Local build

Install Quarto 1.11.9 and Python 3.9 or newer, then run:

```sh
bash scripts/build.sh
python3 -m http.server 8000 --directory _site
```

Open http://localhost:8000. The homepage links to each book.
Pushes to `main` build both books, check local links, and deploy `_site/` using GitHub Pages.

## Structure

- `site/`: collection homepage.
- `books/daniel/`: released Daniel manuscript.
- `books/revelation/`: released Revelation manuscript.
- `scripts/`: build and link checks.
- `.github/workflows/publish.yml`: automatic publication.

The custom domain is configured in repository Settings → Pages. DNS uses a
`prophecies` CNAME pointing to `danielmunozt.github.io`. HTTPS is managed by GitHub.
