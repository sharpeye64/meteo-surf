"""Assemble un aperçu isolé à partir d'une copie de la prévision publique."""

import json
import re

from pipeline import config, home_index, seo


def main():
    root = config.OUT_DIR.resolve()
    if root == config.WEB_DIR.resolve():
        raise SystemExit("Définir METEO_OUT_DIR vers une copie de web/.")
    forecast = config.OUTPUT_FILE
    data = json.loads(forecast.read_text(encoding="utf-8"))
    if not data.get("spots") or data.get("_test") or data.get("meta", {}).get("_test"):
        raise SystemExit("Le fichier doit être une édition publique des prévisions.")
    catalogue = json.loads(config.SPOTS_FILE.read_text(encoding="utf-8"))
    home_index.export(forecast, catalogue)
    count = seo.generate(data)
    if seo.LAST_ERRORS:
        raise SystemExit(f"Échec de la génération des pages : {seo.LAST_ERRORS}")
    robots = re.compile(r"""<meta\b[^>]*\sname=["']robots["'][^>]*>""", re.IGNORECASE)
    counter = re.compile(r'<script\b[^>]*data-goatcounter=[^>]+></script>', re.IGNORECASE)
    for page in root.rglob("*.html"):
        html = robots.sub("", page.read_text(encoding="utf-8"))
        html = re.sub(r"<head\b[^>]*>", r'\g<0>\n<meta name="robots" content="noindex">', html, count=1, flags=re.IGNORECASE)
        page.write_text(counter.sub("", html), encoding="utf-8")
    (root / "CNAME").unlink(missing_ok=True)
    (root / "sitemap.xml").unlink(missing_ok=True)
    (root / "_headers").write_text("/*\n  X-Robots-Tag: noindex\n", encoding="utf-8")
    print(f"{count} pages et deux fichiers météo de la même édition dans {root}")


if __name__ == "__main__":
    main()
