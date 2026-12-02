"""Garde-fou statique de la mesure d'audience (pas une preuve de conformité RGPD/CNIL).   python -m tests.test_mesure_audience

Sans réseau. Vérifie que :
  - l'application (web/index.html) et chaque page générée (gabarit seo.page) chargent GoatCounter une seule fois ;
  - aucun autre outil de mesure ou de publicité n'est chargé ;
  - la page Confidentialité nomme GoatCounter et dit qu'il n'y a pas de cookie.
Ne teste ni les événements ni le réseau : voir docs/product-analytics.md, § 8.
"""
import re
from pathlib import Path

from pipeline import pages

GC = '<script data-goatcounter="https://houlalah.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>'
# des domaines, pas des mots : « amplitude » est aussi un mot de la houle
OTHERS = re.compile(r"googletagmanager\.com|google-analytics\.com|gtag\(|plausible\.io|umami\.is|matomo|hotjar\.com|clarity\.ms|"
                    r"posthog\.com|connect\.facebook\.net|segment\.com|mixpanel\.com|amplitude\.com|doubleclick\.net|adsbygoogle", re.I)
SITE = "https://houlalah.fr"


def check(name, html):
    assert html.count("gc.zgo.at/count.js") == 1 and GC in html, f"{name} : GoatCounter absent ou chargé plusieurs fois"
    m = OTHERS.search(html)
    assert not m, f"{name} : outil tiers non déclaré ({m.group(0)})"


check("web/index.html", Path("web/index.html").read_text(encoding="utf-8"))
specs = [v for v in vars(pages).values() if isinstance(v, dict) and "slug" in v and "body" in v]
assert len(specs) >= 5, "pages de contenu introuvables"
for spec in specs:
    check(spec["slug"], pages.render(SITE, spec))

privacy = pages.render(SITE, pages.PRIVACY)
assert "GoatCounter" in privacy and "sans cookie" in privacy, "Confidentialité : GoatCounter et l'absence de cookie doivent être annoncés"
print(f"OK : GoatCounter seul et annoncé dans Confidentialité ({len(specs) + 1} pages)")
