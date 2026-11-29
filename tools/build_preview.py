"""Génère les pages web d'un aperçu à partir de la prévision publique copiée."""

import json
import re

from pipeline import config, seo

HEAD = re.compile(r"<head\b[^>]*>", re.IGNORECASE)
ROBOTS_META = re.compile(r"""<meta\b[^>]*\sname=["']robots["'][^>]*>""", re.IGNORECASE)


def main():
    root = config.OUT_DIR.resolve()
    if root == config.WEB_DIR.resolve():
        raise SystemExit("Définir METEO_OUT_DIR vers une copie de web/.")

    payload = json.loads(config.OUTPUT_FILE.read_text(encoding="utf-8"))
    if not payload.get("spots") or payload.get("_test"):
        raise SystemExit("La copie des prévisions publiques est vide ou marquée comme test.")

    count = seo.generate(payload)
    if seo.LAST_ERRORS:
        raise SystemExit(f"Échec de la génération des pages : {seo.LAST_ERRORS}")

    for page in root.rglob("*.html"):
        html = ROBOTS_META.sub("", page.read_text(encoding="utf-8"))
        html = HEAD.sub(r'\g<0>\n<meta name="robots" content="noindex">', html, count=1)
        page.write_text(html, encoding="utf-8")

    (root / "CNAME").unlink(missing_ok=True)
    (root / "sitemap.xml").unlink(missing_ok=True)
    (root / "robots.txt").write_text("User-agent: *\nAllow: /\n", encoding="utf-8")
    print(f"{count} pages générées dans {root}")


if __name__ == "__main__":
    main()
