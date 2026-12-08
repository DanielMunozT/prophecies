# Prophecies

Public website: https://prophecies.munoz.app/

Two Quarto HTML books by Daniel Muñoz:

- [Daniel](https://prophecies.munoz.app/daniel/)
- [Revelation](https://prophecies.munoz.app/revelation/)

Complete bilingual study readers:

- Daniel: [Spanish](https://prophecies.munoz.app/biblia/daniel/) · [English](https://prophecies.munoz.app/biblia/daniel/en.html), 12 chapters / 357 verses.
- Revelation: [Spanish](https://prophecies.munoz.app/biblia/revelation/) · [English](https://prophecies.munoz.app/biblia/revelation/en.html), 22 chapters / 405 verses, including separate 12:18.

Both readers provide original-language word identities, grammar, working
transliteration, vocabulary labels, and concordance navigation. Running text and
transliteration follow original word order, including lists and numeral position.
Colors retain original grammatical gender; italics identify supplied words.
English distinguishes singular thou/thee/thy from plural ye/you/your.
These are AI-assisted editorial drafts; each reader links its review record,
methodology, and full source/license credits. Text and alignment adaptations are
CC BY-SA 4.0; other source credits are preserved separately. Generated reader data
must be edited and rebuilt from the private source repository, not patched here.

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

- `site/`: collection homepage and static readers.
- `site/biblia/daniel/`: complete Spanish and English Daniel readers and generated data.
- `site/biblia/revelation/`: complete Spanish and English Revelation readers and generated data.
- `books/daniel/`: released Daniel manuscript.
- `books/revelation/`: released Revelation manuscript.
- `scripts/`: build and link checks.
- `.github/workflows/publish.yml`: automatic publication.

The custom domain is configured in repository Settings → Pages. DNS uses a
`prophecies` CNAME pointing to `danielmunozt.github.io`. HTTPS is managed by GitHub.
