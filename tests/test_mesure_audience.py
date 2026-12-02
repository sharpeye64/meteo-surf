"""Garde-fou statique de la mesure d'audience (pas une preuve de conformité RGPD/CNIL).   python -m tests.test_mesure_audience

Sans réseau. Vérifie que :
  - l'application (web/index.html) et chaque page du gabarit seo.page portent le MÊME bloc de mesure (seo.GC_HEAD),
    et chargent GoatCounter une seule fois ;
  - aucun autre outil de mesure ou de publicité n'est chargé ;
  - chaque événement de l'application a un nom fixe, ou une partie variable bornée et connue (jamais de texte saisi) ;
  - le tableau de la semaine des pages spots est marqué (data-hl-prevision) pour l'événement « prevision » ;
  - aucun appel direct à GoatCounter hors du bloc commun (index.html, robot, pages générées) ;
  - la page Confidentialité nomme GoatCounter, l'absence de cookie et propose « Ne plus être compté ».
Le comportement du bloc est testé par tests/mesure_site.test.js (faux GoatCounter) et tests/mesure_countjs.test.js
(vrai count.js, copie figée). Voir docs/product-analytics.md.
"""
import inspect
import re
from pathlib import Path

from pipeline import pages, seo

# des domaines, pas des mots : « amplitude » est aussi un mot de la houle
OTHERS = re.compile(r"googletagmanager\.com|google-analytics\.com|gtag\(|plausible\.io|umami\.is|matomo|hotjar\.com|clarity\.ms|"
                    r"posthog\.com|connect\.facebook\.net|segment\.com|mixpanel\.com|amplitude\.com|doubleclick\.net|adsbygoogle", re.I)
# du code GoatCounter (goatcounter.…, data-goatcounter, count.js), pas le mot dans un texte ni une adresse www.goatcounter.com
DIRECT = re.compile(r"(?<![\w/.])goatcounter(?!\.com)\s*[.(\[]|data-goatcounter|count\.js")
SITE = "https://houlalah.fr"
NAME = re.compile(r"^[a-z0-9-]+(/[a-z0-9-]+)*$")
# parties variables autorisées (valeurs bornées : favori ajouté/retiré, 3 données de carte, bouées connues nettoyées)
DYNAMIC = {
    "state.fav.includes(n)?'favori/ajout':'favori/retrait'",
    "on?'favori/ajout':'favori/retrait'",
    "'carte/donnee/'+({H:'houle',T:'periode',W:'vent'}[v]||'autre')",
    "'bouee/'+String(b.dataset.rv).toLowerCase().replace(/[^a-z0-9-]/g,'').slice(0,40)",
}


def check(name, html):
    assert seo.GC_HEAD in html, f"{name} : bloc de mesure absent ou différent de seo.GC_HEAD"
    assert html.count("gc.zgo.at/count.js") == 1, f"{name} : GoatCounter chargé plusieurs fois"
    m = OTHERS.search(html)
    assert not m, f"{name} : outil tiers non déclaré ({m.group(0)})"


def args(src, fn):
    """Arguments de chaque appel fn(...), parenthèses équilibrées."""
    out, i = [], src.find(fn + "(")
    while i >= 0:
        j = k = i + len(fn) + 1
        depth = 1
        while depth:
            depth += {"(": 1, ")": -1}.get(src[k], 0)
            k += 1
        out.append(src[j:k - 1])
        i = src.find(fn + "(", k)
    return out


app = Path("web/index.html").read_text(encoding="utf-8")   # lecture en mode texte : fins de ligne déjà normalisées
check("web/index.html", app)
specs = [v for v in vars(pages).values() if isinstance(v, dict) and "slug" in v and "body" in v]
assert len(specs) >= 5, "pages de contenu introuvables"
rendered = {sp["slug"]: pages.render(SITE, sp) for sp in specs}
for slug, html in rendered.items():
    check(slug, html)

calls = args(app.split("mesure d'audience : docs/product-analytics.md */", 1)[1].split("</script>", 1)[1], "hlTrack")
assert len(calls) >= 15, f"événements introuvables ({len(calls)})"
for c in calls:
    lit = re.fullmatch(r"'([^']*)'", c)
    assert (lit and NAME.match(lit.group(1))) or c in DYNAMIC, f"événement à valeurs non bornées : hlTrack({c})"
assert "hlPage('/?spot='+slugOf(s.name))" in app, "render() doit passer par hlPage (file d'attente, opposition)"

assert 'data-hl-prevision" if trs' in inspect.getsource(seo.spot_page), "page spot : tableau de la semaine non marqué"

# Aucun appel direct à GoatCounter hors du bloc commun (revue de René, commit cf6c2d3) : sinon l'opposition et le filtrage
# des chemins seraient contournés (ex. l'ancien render_v1).
sources = {"web/index.html": app.replace(seo.GC_HEAD, "")}
for f in sorted(Path("pipeline").glob("*.py")):
    src = f.read_text(encoding="utf-8")
    if f.name == "seo.py":   # la définition du bloc elle-même est le seul endroit autorisé
        a = src.index('GC_HEAD = """')
        src = src[:a] + src[src.index('"""', a + 13) + 3:]
    sources[str(f)] = src
sources.update({f"page {slug}": html.replace(seo.GC_HEAD, "") for slug, html in rendered.items()})
for name, src in sources.items():
    m = DIRECT.search(src)
    assert not m, f"{name} : appel direct à GoatCounter hors du bloc de mesure ({m.group(0)!r})"

privacy = rendered["confidentialite"]
for must in ("GoatCounter", "sans cookie", 'id="hlOpt"', "skipgc", "Ne plus être compté"):
    assert must in privacy, f"Confidentialité : « {must} » manquant"
print(f"OK : bloc de mesure identique sur {len(specs) + 1} pages, {len(calls)} événements bornés, "
      f"aucun appel direct ({len(sources)} sources), opposition proposée")
