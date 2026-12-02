"""Compare deux sorties SEO construites avec la même édition publique."""

import json
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit


SITE = "https://houlalah.fr"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
PAGE_METADATA = {"description", "robots", "og:title", "og:description", "og:url", "og:image"}
STATIC_SCIENTIFIC = ("/spots/", "/bouees/", "/meteo-surf-")


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.canonicals, self.urls, self.structured, self.text = [], [], [], {}
        self.meta = {}
        self.active = None
        self.buffer = []
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        name = attrs.get("name") or attrs.get("property")
        if tag == "meta" and name in PAGE_METADATA:
            self.meta[name] = attrs.get("content")
        if tag == "link" and attrs.get("rel") == "canonical":
            self.canonicals.append(attrs.get("href"))
        if tag == "a" and attrs.get("href"):
            self.urls.append(attrs["href"])
        if tag in {"title", "h1"} or (tag == "script" and attrs.get("type") == "application/ld+json"):
            self.active, self.buffer = tag, []

    def handle_data(self, content):
        if self.active:
            self.buffer.append(content)

    def handle_endtag(self, tag):
        if tag != self.active:
            return
        value = "".join(self.buffer).strip()
        if tag == "script":
            self.structured.append(json.loads(value))
        else:
            self.text.setdefault(tag, []).append(re.sub(r"\s+", " ", value))
        self.active = None


def sitemap(root):
    return {entry.text for entry in ET.parse(root / "sitemap.xml").findall("s:url/s:loc", NS)}


def verify(before, after):
    reference, candidate = sitemap(before), sitemap(after)
    assert reference <= candidate, sorted(reference - candidate)
    protected, links = 0, 0
    for url in sorted(candidate):
        route = urlsplit(url).path
        if route == "/":
            continue
        path = Path(route.lstrip("/")) / "index.html"
        page = Page(after / path)
        assert page.canonicals == [url], (url, page.canonicals)
        assert len(page.text.get("h1", [])) == 1, (url, page.text)
        assert "noindex" not in (page.meta.get("robots") or "").lower(), url
        if url in reference and route.startswith(STATIC_SCIENTIFIC):
            old = Page(before / path)
            assert (page.text, page.meta, page.structured) == (old.text, old.meta, old.structured), url
            protected += 1
        for href in page.urls:
            dest = urlsplit(urljoin(url, href))
            if dest.netloc != "houlalah.fr":
                continue
            target = unquote(dest.path)
            if target == "/":
                continue
            if not target.startswith(("/guide/", *STATIC_SCIENTIFIC)):
                continue
            assert (after / target.lstrip("/") / "index.html").is_file(), (url, href)
            links += 1
    assert (before / "robots.txt").read_bytes() == (after / "robots.txt").read_bytes()
    extra = sorted(candidate - reference)
    assert len(extra) == 1 and extra[0].startswith(SITE + "/guide/"), extra
    print(f"{len(reference)} URL conservées, {len(candidate)} URL candidates, "
          f"{protected} pages météo aux métadonnées identiques, {links} liens vérifiés.")
    print("Guide ajouté :", extra[0])


if __name__ == "__main__":
    verify(*(Path(arg) for arg in sys.argv[1:]))
