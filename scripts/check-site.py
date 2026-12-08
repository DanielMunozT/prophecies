#!/usr/bin/env python3
"""Check the rendered entry points and local HTML links before deploying."""
from html.parser import HTMLParser
from pathlib import Path
import sys
from urllib.parse import unquote, urlsplit

root = Path(sys.argv[1]).resolve()
entry_points = {"index.html": "en", "es/index.html": "es"}
for book in ("daniel", "revelation"):
    entry_points.update({
        f"{book}/index.html": "en", f"es/{book}/index.html": "es",
        f"biblia/{book}/index.html": "es", f"biblia/{book}/en.html": "en",
        f"biblia/{book}/methodology.html": "es", f"biblia/{book}/methodology-en.html": "en",
    })
for page in entry_points:
    if not (root / page).is_file():
        raise SystemExit(f"Missing entry point: {page}")

class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
        self.in_title = False
        self.title = ""
        self.language = None
        self.language_selectors = 0
    def handle_data(self, data):
        if self.in_title:
            self.title += data
    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == "html":
            self.language = attributes.get("lang")
        if tag == "select" and "data-language-select" in attributes:
            self.language_selectors += 1
        if tag == "title":
            self.in_title = True
        for key, value in attrs:
            if value and (key == "src" or key == "href"):
                self.links.append(value)

errors = []
for page in root.rglob("*.html"):
    parser = Links()
    parser.feed(page.read_text())
    relative = page.relative_to(root).as_posix()
    if relative in entry_points:
        if parser.language != entry_points[relative]:
            errors.append(f"Incorrect language in {relative}: {parser.language}")
        if parser.language_selectors != 1:
            errors.append(f"Expected one language dropdown in {relative}")
    for book in ("daniel", "revelation"):
        if relative == f"{book}/index.html" and book.title() not in parser.title:
            errors.append(f"Incorrect book title in {relative}: {parser.title}")
    for link in parser.links:
        url = urlsplit(link)
        if url.scheme or url.netloc or not url.path:
            continue
        path = unquote(url.path)
        target = (root / path.lstrip("/") if path.startswith("/") else page.parent / path).resolve()
        if not target.is_relative_to(root) or not target.exists():
            errors.append(f"{page.relative_to(root)}: {link}")
if errors:
    raise SystemExit("Broken local links:\n" + "\n".join(errors))
print("Validated both languages, all reader and book entry points, language dropdowns, and local HTML links.")
