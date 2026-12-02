"""Pages statiques pour le référencement (SEO) : une page par spot, une page d'index, sitemap.xml et robots.txt.

Chaque page contient du vrai texte et un tableau de prévisions (pas seulement du JavaScript) : les moteurs de recherche
et les réseaux sociaux la lisent directement. Les pages sont régénérées à chaque passage, avec les prévisions du moment.
"""
import html
import json
import math
import re
import shutil
import statistics
import unicodedata
from datetime import datetime, timedelta
from typing import NamedTuple

from . import config, timefmt

# Mesure d'audience (docs/product-analytics.md) : copie identique dans web/index.html (vérifié par tests.test_mesure_audience).
# GoatCounter ne compte plus seul : chemin = adresse sans paramètres (sauf « /?spot= » d'un spot connu, sur l'accueil seulement), jamais la canonique ; seuls
# ref/utm_* propres partent ; événements une fois par chargement ; « Ne plus être compté » (skipgc) : le script de GoatCounter n'est même pas chargé.
GC_HEAD = """<script>/* mesure d'audience : docs/product-analytics.md */
(function(){var W=window,L=location,S=new URLSearchParams(L.search),sp=S.get("spot"),Q=[],D={},R=0,q="",P0=L.pathname;
["ref","utm_source","utm_medium","utm_campaign"].forEach(function(k){var v=S.get(k);if(v&&/^[\\w.-]{1,40}$/.test(v))q+=(q?"&":"?")+k+"="+v});
function off(){try{return localStorage.getItem("skipgc")==="t"}catch(e){return false}}
function send(v){if(!off())W.goatcounter.count(v)}
function put(v){if(off())return;R?send(v):Q.push(v)}
W.goatcounter={no_onload:true,no_events:true};
W.hlPage=function(p){put({path:p})};
W.hlTrack=function(n){if(D[n])return;D[n]=1;put({path:"ev/"+n,title:n,event:true})};
W.hlGcReady=function(){var g=W.goatcounter,gd=g.get_data;if(!g.count||R)return;g.get_data=function(v){var d=gd(v);d.q=q;return d};
function go(){if(R)return;if(document.readyState==="loading")return document.addEventListener("DOMContentLoaded",go);R=1;if(L.pathname==="/"&&sp&&/^[a-z0-9-]{2,60}$/.test(sp)&&typeof SPOTS!=="undefined"&&typeof slugOf==="function"&&SPOTS.some(function(x){return slugOf(x.name)===sp}))P0+="?spot="+sp;send({path:P0});Q.splice(0).forEach(send)}
if(document.visibilityState==="hidden"){document.addEventListener("visibilitychange",function f(){if(document.visibilityState!=="visible")return;document.removeEventListener("visibilitychange",f);go()})}else go()};
document.addEventListener("DOMContentLoaded",function(){if(document.querySelector("[data-hl-prevision]"))W.hlTrack("prevision")});
if(off())return;var s=document.createElement("script");s.async=true;s.dataset.goatcounter="https://houlalah.goatcounter.com/count";
s.src="https://gc.zgo.at/count.js";s.onload=W.hlGcReady;document.head.appendChild(s);
})();</script>"""
from .seotext import fit, fit_desc

SECTORS = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSO", "SO", "OSO", "O", "ONO", "NO", "NNO"]
DAYS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]
BRAND = "Houlalah"


def paris_now():
    """Heure de Paris sans fuseau : même référence que les heures des mesures, prévisions et marées (config.TIMEZONE)."""
    from zoneinfo import ZoneInfo
    return datetime.now(ZoneInfo(config.TIMEZONE)).replace(tzinfo=None)


def slugify(name):
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", s).strip("-")


def sector(deg):
    return None if deg is None else SECTORS[int((deg % 360) / 22.5 + 0.5) % 16]


def circ_mean(vals):
    v = [x for x in vals if x is not None]
    if not v:
        return None
    sx = sum(math.sin(math.radians(a)) for a in v)
    sy = sum(math.cos(math.radians(a)) for a in v)
    return math.degrees(math.atan2(sx, sy)) % 360


def med(vals):
    v = [x for x in vals if x is not None]
    return statistics.median(v) if v else None


def fr(x, nd=1):
    return "—" if x is None else f"{x:.{nd}f}".replace(".", ",")


def day_rows(sp, coef):
    m, w = sp["marine"], sp["wind"]
    by = {}
    for i, t in enumerate(m["time"]):
        by.setdefault(t[:10], []).append(i)
    rows = []
    for date, idx in sorted(by.items()):
        day = [i for i in idx if 7 <= int(m["time"][i][11:13]) <= 20]
        if len(day) < 6:
            continue
        g = lambda arr, key=None: [arr[i] for i in day if i < len(arr)]
        h = med(g(m["wave_height"]))
        if h is None:
            continue
        wi = [i for i, t in enumerate(w["time"]) if t[:10] == date and 7 <= int(t[11:13]) <= 20]
        d = datetime.strptime(date, "%Y-%m-%d")
        rows.append({
            "date": date, "label": DAYS[d.weekday()].capitalize(), "dm": d.strftime("%d/%m"),
            "hs": h, "hmin": min(x for x in g(m["wave_height"]) if x is not None), "hmax": max(x for x in g(m["wave_height"]) if x is not None),
            "tp": med(g(m["wave_period"])), "dir": circ_mean(g(m["wave_direction"])),
            "wind": med([w["wind_speed_10m"][i] for i in wi]), "wdir": circ_mean([w["wind_direction_10m"][i] for i in wi]),
            "coef": max(coef.get(date) or [0]) or None,
        })
    return rows


def hourly(sp, now):
    """La journée toutes les 3 h (6 h à 21 h), à partir des prévisions horaires déjà calculées. Après 19 h : le lendemain."""
    from datetime import timedelta
    m, w = sp["marine"], sp["wind"]
    # heure locale du spot (issue #2 : Portugal en heure de Lisbonne) ; les heures publiées portent leur décalage
    from . import timefmt
    now = timefmt.now(sp.get("tz") or timefmt.PARIS).replace(tzinfo=None) if sp.get("tz") else now
    today = now.strftime("%Y-%m-%d")
    day = (now + timedelta(days=1 if now.hour >= 19 else 0)).strftime("%Y-%m-%d")
    mi = {t[:16]: i for i, t in enumerate(m["time"])}
    wi = {t[:16]: i for i, t in enumerate(w["time"])}
    g = lambda d, k, i: (d.get(k) or [None] * (i + 1))[i] if i is not None and i < len(d.get(k) or []) else None
    out = []
    for h in (6, 9, 12, 15, 18, 21):
        t = f"{day}T{h:02d}:00"
        i, j = mi.get(t), wi.get(t)
        hs = g(m, "wave_height", i)
        if hs is None:
            continue
        out.append({"h": h, "hs": hs, "tp": g(m, "wave_period", i), "dir": g(m, "wave_direction", i),
                    "w": g(w, "wind_speed_10m", j), "wd": g(w, "wind_direction_10m", j), "gust": g(w, "wind_gusts_10m", j)})
    return {"day": day, "today": today, "rows": out}


def tide_days(sp, coef):
    """Pleines et basses mers de la semaine (horaires calculés pour le port de référence du spot, décalage du spot compris)."""
    t = sp.get("tide") or {}
    by = {}
    for x in t.get("extremes") or []:
        by.setdefault(x["t"][:10], []).append(x)
    rows = []
    for date in sorted(by)[:7]:
        d = datetime.strptime(date, "%Y-%m-%d")
        fmt = lambda x: f"{int(x['t'][11:13])} h {x['t'][14:16]}" + (f" ({fr(x['h'])} m)" if x.get("h") is not None else "")
        rows.append({"date": date, "label": DAYS[d.weekday()].capitalize(), "dm": d.strftime("%d/%m"),
                     "pm": [fmt(x) for x in by[date] if x["type"] == "PM"], "bm": [fmt(x) for x in by[date] if x["type"] == "BM"],
                     "coef": max(coef.get(date) or [0]) or None})
    return {"port": t.get("label"), "rows": rows}


WIND_WORD = {"lisse": "Lisse", "offshore": "Offshore", "side-off": "Side-offshore", "de côté": "Side-shore", "onshore": "Onshore"}


def wind_for_spot(v, wd, ori):
    """Même règle que le site (windInfo) : vent rapporté à l'orientation PROPRE du spot (offshore = vent de terre)."""
    if v is None or wd is None or ori is None:
        return None
    if v < 8:
        return "lisse"
    d = _angle(wd, (ori + 180) % 360)
    return "offshore" if d <= 45 else "side-off" if d <= 80 else "de côté" if d <= 120 else "onshore"


def hav(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a["lat"], a["lon"], b["lat"], b["lon"]))
    h = math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


CSS = """:root{--bg:#F3EFE6;--card:#FFFDF8;--text:#0B1B26;--muted:#5F6B71;--sand:#8A6418;--gold:#D9A441;--aqua:#1C6EA6;--edge:rgba(11,27,38,.09);--navy:#0B1B26;--cream:#F3EFE6}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--text);font:16px/1.6 Manrope,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;-webkit-font-smoothing:antialiased}
a{color:var(--text);text-decoration-color:rgba(11,27,38,.35);text-underline-offset:3px}a:hover{text-decoration-color:currentColor}
.band{position:relative;background:radial-gradient(900px 380px at 88% -20%,rgba(48,118,160,.5),transparent 62%),url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='44' viewBox='0 0 240 44'%3E%3Cpath d='M0 22Q30 10 60 22T120 22T180 22T240 22' fill='none' stroke='rgba(243,239,230,0.07)'/%3E%3C/svg%3E"),#0B1B26;color:var(--cream)}
.band header{max-width:900px;margin:0 auto;padding:18px 20px 22px;display:flex;justify-content:space-between;align-items:center}
.band:after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:16px;background:var(--bg);-webkit-mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 16' preserveAspectRatio='none'%3E%3Cpath d='M0 16V9C100 1 200 1 300 9S500 17 600 9 800 1 900 9 1100 17 1200 9V16Z'/%3E%3C/svg%3E") center/100% 100% no-repeat;mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1200 16' preserveAspectRatio='none'%3E%3Cpath d='M0 16V9C100 1 200 1 300 9S500 17 600 9 800 1 900 9 1100 17 1200 9V16Z'/%3E%3C/svg%3E") center/100% 100% no-repeat}
.band .top{color:rgba(243,239,230,.85);font-weight:700;font-size:14px;text-decoration:none;border:1px solid rgba(243,239,230,.18);border-radius:999px;padding:7px 14px;transition:background .15s}.band .top:hover{background:rgba(243,239,230,.08)}
main{max-width:900px;margin:0 auto;padding:30px 20px 60px}
.brand{font-weight:700;text-decoration:none;color:var(--cream);letter-spacing:.01em;display:inline-flex;align-items:center;gap:9px}.mk{display:block;width:auto;height:26px}.bw{display:block;width:auto;height:15px}
h1{font:700 clamp(30px,5.4vw,48px)/1.05 Unbounded,system-ui,sans-serif;letter-spacing:-.045em;margin:0 0 14px}h2{font:700 21px/1.2 Unbounded,system-ui,sans-serif;letter-spacing:-.035em;margin:38px 0 14px}
.lead{font-size:18px;color:var(--text);margin:0 0 20px}.muted{color:var(--muted);font-size:14px}
.cta{display:inline-flex;align-items:center;gap:8px;background:var(--navy);color:var(--cream);font-weight:800;padding:13px 22px;border-radius:999px;text-decoration:none;margin:6px 0 10px;box-shadow:0 14px 30px -16px rgba(11,27,38,.6);transition:transform .2s}.cta:hover{transform:translateY(-1px)}
table{width:100%;border-collapse:collapse;background:var(--card);border-radius:18px;overflow:hidden;box-shadow:0 0 0 1px var(--edge),0 20px 40px -32px rgba(11,27,38,.35);font-variant-numeric:tabular-nums}
th,td{padding:11px 14px;text-align:left;border-top:1px solid var(--edge);font-size:15px}thead th{border-top:0;color:var(--muted);font-size:11.5px;text-transform:uppercase;letter-spacing:.08em}
dl.fiche{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:0 0 16px}dl.fiche div{background:var(--card);border-radius:16px;padding:12px 15px;box-shadow:0 0 0 1px var(--edge)}dl.fiche dt{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:800}dl.fiche dd{margin:4px 0 0;font-weight:700}
ul.near{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:10px}
ul.near a{display:block;background:var(--card);border-radius:16px;padding:13px 15px;text-decoration:none;color:var(--text);box-shadow:0 0 0 1px var(--edge);transition:box-shadow .15s,transform .15s}ul.near a:hover{transform:translateY(-1px);box-shadow:0 0 0 1px rgba(11,27,38,.2)}ul.near small{display:block;color:var(--muted)}
.grp{margin-top:26px}.grp h2{color:var(--text)}footer{margin-top:48px;padding-top:20px;border-top:1px solid var(--edge);color:var(--muted);font-size:13px}footer nav{margin-bottom:6px}footer a{color:var(--muted)}
.prose p,.prose li{max-width:68ch}.prose ul{padding-left:20px}
@media (max-width:640px){table{display:block;overflow-x:auto;white-space:nowrap;-webkit-overflow-scrolling:touch}th,td{padding:10px 12px}}"""


def country_of(region):
    """Pays d'un spot d'après sa région (données structurées : FR, ES ou PT)."""
    return "ES" if region in ("Espagne Nord", "Galice") else "PT" if region.startswith("Portugal") else "FR"


def org(site):
    """L'éditeur du site, déclaré sur toutes les pages (données structurées) : Houlalah, sans nom de personne."""
    return {"@context": "https://schema.org", "@type": "Organization", "@id": f"{site}/#org", "name": BRAND, "url": f"{site}/",
            "logo": f"{site}/brand/icon-512.png", "email": "contact@houlalah.fr",
            "description": "Prévisions surf de la Bretagne au Portugal, vérifiées avec les mesures des bouées en mer."}


# erreurs de la dernière génération (pages bouées, zones) : build.py les ajoute à meta.errors et à health.json
LAST_ERRORS = {}
# marque des pages générées par les tests : le contrôle de publication refuse tout site qui la contient
TEST_MARK = '<meta name="robots" content="noindex"><meta name="houlalah-test" content="1">'


def page(site, title, desc, canonical, body, jsonld, base="../../", extra_css="", top=None, og_image=None):
    og = f"{site}/{og_image}" if og_image else f"{site}/og.png"
    top = top or ("Tous les spots", "spots/")
    for j in jsonld:   # chaque page se rattache à l'éditeur
        if j.get("@type") in ("WebPage", "CollectionPage", "AboutPage"):
            j.setdefault("publisher", {"@id": f"{site}/#org"})
    jsonld = [org(site)] + list(jsonld)
    ld = "".join(f'<script type="application/ld+json">{json.dumps(j, ensure_ascii=False)}</script>' for j in jsonld)
    esc = html.escape
    return f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(title)}</title><meta name="description" content="{esc(desc)}">
<link rel="canonical" href="{esc(canonical)}">{TEST_MARK if config.TEST_RUN else '<meta name="robots" content="index,follow,max-image-preview:large">'}
<meta property="og:type" content="website"><meta property="og:site_name" content="{BRAND}"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{esc(title)}"><meta property="og:description" content="{esc(desc)}"><meta property="og:url" content="{esc(canonical)}"><meta property="og:image" content="{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{og}"><meta name="twitter:title" content="{esc(title)}"><meta name="twitter:description" content="{esc(desc)}">
<meta name="theme-color" content="#0B1B26">
<link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@700;800&family=Manrope:wght@400;600;700;800&display=swap" rel="stylesheet">
{GC_HEAD}
<link rel="icon" href="{base}brand/favicon.svg" type="image/svg+xml"><link rel="icon" href="{base}brand/icon-192.png" sizes="192x192" type="image/png"><link rel="shortcut icon" href="{base}favicon.ico"><link rel="apple-touch-icon" href="{base}brand/apple-touch-icon.png">
<style>{CSS}{extra_css}</style>{ld}</head><body><div class="band">
<header><a class="brand" href="{base}"><img class="mk" src="{base}brand/symbol.svg" alt="" height="26"><img class="bw" src="{base}brand/wordmark.svg" alt="{BRAND}" height="15"></a><a class="top" href="{base}{top[1]}">{top[0]}</a></header></div><main>
<div class="prose">{body}</div>
<footer><nav aria-label="Informations"><a href="{base}guide/">Comprendre la houle</a> · <a href="{base}comment-ca-marche/">Comment ça marche</a> · <a href="{base}a-propos/">À propos</a> · <a href="{base}mentions-legales/">Mentions légales</a> · <a href="{base}confidentialite/">Confidentialité</a></nav><br>Prévisions calculées à partir de plusieurs modèles (Météo-France, DWD, ECMWF, NOAA, Ifremer) via Open-Meteo, corrigées avec les bouées. Estimations : à confirmer sur place. {BRAND} est un prototype non commercial.</footer>
</main></body></html>"""


def _angle(a, b):
    d = abs(a - b) % 360
    return min(d, 360 - d)


def _low(x):
    return x[:1].lower() + x[1:] if x else x


def _profile_generic(sp):
    esc = html.escape
    name, ori = sp["name"], sp["ori"]
    off_dir = (ori + 180) % 360
    p = (f"<p><b>{esc(name)}</b> ({esc(sp['region'])}) : la plage fait face au secteur {esc(sector(ori))}. Le vent de terre, qui lisse la surface, "
         f"vient donc du secteur {esc(sector(off_dir))} ; un vent du secteur {esc(sector(ori))} est un vent de mer qui hache les vagues.")
    p += "</p>"
    items = [("Orientation", f"vers le {sector(ori)}")]
    dl = "".join(f"<div><dt>{k}</dt><dd>{esc(v)}</dd></div>" for k, v in items)
    return (f'<h2>{esc(name)} en bref</h2><dl class="fiche">{dl}</dl>{p}'
            '<p class="muted">Orientation indicative, à confirmer sur place.</p>')


def profile_html(sp):
    """« Le spot en bref » : fiche tirée des champs du spot (orientation, fond, marée, niveau, taille).
    Rien n'est inventé : tout vient de pipeline/spots.json."""
    esc = html.escape
    name, ori = sp["name"], sp.get("ori")
    off_dir = None if ori is None else (ori + 180) % 360
    if sp.get("generic"):   # spot ajouté sans fiche détaillée : seuls l'orientation et les prévisions sont connus, rien n'est inventé
        return _profile_generic(sp)
    kind = _low(sp["type"])
    p1 = (f"<b>{esc(name)}</b> est un spot de type {esc(kind)} à {esc(sp['commune'])} ({esc(sp['region'])}), au fond de {esc(_low(sp['bottom']))}. "
          f"Il fonctionne en général avec une houle de {fr(sp['min'])} à {fr(sp['max'])} m orientée {esc(sp['swell'])}. ")
    lvl = sp.get("level") or ""
    if lvl in ("Expert", "Big wave / tow-in"):
        p1 += "C'est un spot exigeant, réservé aux surfeurs très expérimentés : renseigne-toi sur place avant de t'y mettre à l'eau."
    elif lvl in ("Débutant", "Débutant / longboard", "Débutant → intermédiaire"):
        p1 += "Il convient bien aux débutants et aux longboardeurs."
    elif lvl == "Tous":
        p1 += "Il est accessible à tous les niveaux quand la taille reste raisonnable."
    elif lvl:
        p1 += f"Niveau conseillé : {esc(_low(lvl))}."
    if sp.get("notes"):
        p1 += " À noter : " + esc(_low(sp["notes"]).rstrip(".")) + "."
    p2 = ""
    if ori is not None:
        p2 = (f"Le spot est orienté vers le secteur {esc(sector(ori))}. Le vent de terre, qui lisse la surface, vient donc du secteur {esc(sector(off_dir))} ; "
              f"un vent du secteur {esc(sector(ori))} est un vent de mer qui hache les vagues.")
    items = [("Type", sp["type"]), ("Fond", sp["bottom"]), ("Niveau", lvl or "—"), ("Marée", sp.get("tide") or "—"),
             ("Houle", sp["swell"]), ("Taille", f"{fr(sp['min'])} à {fr(sp['max'])} m")]
    dl = "".join(f"<div><dt>{k}</dt><dd>{esc(v)}</dd></div>" for k, v in items)
    return (f'<h2>{esc(name)} en bref</h2><dl class="fiche">{dl}</dl><p>{p1}</p>' + (f"<p>{p2}</p>" if p2 else "") +
            '<p class="muted">Repères indicatifs, à confirmer sur place : fonds, courants et dangers changent avec les tempêtes et les saisons.</p>')


class SpotEditorial(NamedTuple):
    display: str
    locality: str
    region: str
    fact: str
    publisher: str
    source: str


SPOT_LOCAL_CONTENT = {
    "la-graviere": SpotEditorial(
        "La Gravière (Hossegor)", "Soorts-Hossegor", "Landes",
        "La Gravière fait partie des plages océaniques de Soorts-Hossegor. Cette fiche concerne ce secteur de dunes, distinct des plages du lac.",
        "Office de tourisme d’Hossegor", "https://www.hossegor.fr/mon-sejour/les-incontournables/les-plages",
    ),
    "la-cote-des-basques": SpotEditorial(
        "La Côte des Basques (Biarritz)", "Biarritz", "Pyrénées-Atlantiques",
        "À la Côte des Basques, la Ville suspend la baignade à marée haute faute d’accès depuis la plage.",
        "Ville de Biarritz", "https://www.biarritz.fr/cadre-de-vie-bizi-ingurunea/plages/cote-des-basques",
    ),
    "les-cavaliers": SpotEditorial(
        "Les Cavaliers (Anglet)", "Anglet", "Pyrénées-Atlantiques",
        "La plage des Cavaliers est bordée au nord par la digue de la Barre. C’est le repère qui la distingue des plages plus au sud d’Anglet.",
        "Carte de la Ville d’Anglet", "https://carte.anglet.fr/poi/17580/details",
    ),
    "la-torche": SpotEditorial(
        "La Torche (Plomeur)", "Plomeur", "Finistère",
        "La pointe de la Torche sépare la baie d’Audierne au nord de l’anse de Pors Carn au sud.",
        "Destination Pays bigouden", "https://www.destination-paysbigouden.com/offres/pointe-de-la-torche-plomeur-fr-5426272/",
    ),
    "carcavelos": SpotEditorial(
        "Carcavelos (Cascais)", "Carcavelos", "Lisbonne",
        "Dans la commune de Cascais, la plage de Carcavelos s’étend entre le fort de São Julião da Barra et la pointe de Rana.",
        "Cascais Ambiente", "https://ambiente.cascais.pt/pt/espacos/praias/praia-carcavelos",
    ),
    "ribeira-d-ilhas": SpotEditorial(
        "Ribeira d’Ilhas (Ericeira)", "Ericeira", "Lisbonne",
        "La plage est à l’embouchure du cours d’eau qui lui donne son nom, à environ 3,5 km d’Ericeira.",
        "Turismo de Portugal", "https://www.visitportugal.com/pt-pt/content/praia-da-ribeira-dilhas",
    ),
    "somo": SpotEditorial(
        "Somo (Ribamontán al Mar)", "Somo", "Cantabrie",
        "La plage de Somo fait partie du même cordon sableux que celles d’El Puntal et de Loredo. La fiche désigne le secteur de Somo.",
        "Office de tourisme de Ribamontán al Mar", "https://turismo.ribamontanalmar.es/bienvenidos-al-mar-de-ribamontan-3/",
    ),
    "lacanau": SpotEditorial(
        "Lacanau-Océan", "Lacanau", "Gironde",
        "Cette fiche concerne le littoral de Lacanau-Océan, distinct du lac et du bourg de Lacanau.",
        "Ville de Lacanau", "https://www.lacanau.fr/lacanau/3-poles-3-ambiances/",
    ),
    "mundaka": SpotEditorial(
        "Mundaka", "Mundaka", "Biscaye",
        "Le spot est à l’embouchure de la ria de Gernika, dans le Pays basque espagnol. Le fond varie au cours de l’année.",
        "Tourisme Euskadi", "https://tourism.euskadi.eus/webtur00-content/en/contenidos/informacion/playas_euskadi/en_playas/mundaka-ficha2.html",
    ),
    "supertubos": SpotEditorial(
        "Supertubos (Peniche)", "Peniche", "Leiria",
        "Supertubos est le nom usuel de la plage de Medão, à Peniche.",
        "Agence portugaise de l’environnement", "https://apambiente.pt/sites/default/files/_SNIAMB_A_APA/Comunicacao/Epoca_balnear/PerfisAB/ARH_TejoOeste/PerfisAguasBalneares/PENICHE/MedaoSupertubos_PTCF2K.pdf",
    ),
}


def forecast_summary_row(day, row):
    label = f'<time datetime="{day.isoformat()}">{DAYS[day.weekday()].capitalize()} {day:%d/%m/%Y}</time>'
    if row is None:
        return f'<p><strong>{label}</strong> · Synthèse indisponible dans cette édition.</p>'
    period = f" · période médiane {fr(row['tp'], 0)} s" if row["tp"] is not None else ""
    direction = f" · direction moyenne {sector(row['dir'])}" if row["dir"] is not None else ""
    wind = f" · vent médian {fr(row['wind'], 0)} km/h" if row["wind"] is not None else ""
    return (f'<p><strong>{label}</strong> '
            f'· hauteur significative médiane {fr(row["hs"])} m{period}{direction}{wind}.</p>')


def forecast_time(instant, tz):
    local = instant.astimezone(timefmt.zone(tz))
    return f'<time datetime="{timefmt.fmt(instant, tz)}">{local:%d/%m/%Y à %Hh%M}</time>'


def spot_timestamp(meta, field):
    value = meta.get(field)
    try:
        return timefmt.parse(value) if value else None
    except (TypeError, ValueError):
        return None


def short_term_summary(rows, now, tz, issued, collected=None):
    """Dates locales du rendu et heure d’édition du fichier, indépendantes."""
    instant = now if now.tzinfo else now.replace(tzinfo=timefmt.zone(timefmt.PARIS))
    today = instant.astimezone(timefmt.zone(tz)).date()
    by_day = {row["date"]: row for row in rows}
    summary = '<h2>Prévisions à court terme</h2>'
    if issued is not None:
        summary += (f'<p class="muted">Données de prévision générées le {forecast_time(issued, tz)} '
                    f'({html.escape(timefmt.tz_label(tz))}).</p>')
    else:
        summary += '<p class="muted">Date de génération des données de prévision indisponible.</p>'
    if collected is not None:
        summary += (f'<p class="muted">Collecte des prévisions la plus ancienne utilisée dans cette édition '
                    f'le {forecast_time(collected, tz)} ({html.escape(timefmt.tz_label(tz))}).</p>')
    for day in (today, today + timedelta(days=1)):
        summary += forecast_summary_row(day, by_day.get(day.isoformat()))
    return summary


def spot_page(site, sp, spots_meta, payload, now, og_image=None):
    name, slug = sp["name"], sp["slug"]
    rows = sp["rows"]
    tz = timefmt.spot_tz(sp)
    meta = payload.get("meta") or {}
    issued = spot_timestamp(meta, "generated")
    collected = spot_timestamp(meta, "forecast_fetched")
    has_tides = bool((sp.get("tides") or {}).get("rows"))
    esc = html.escape
    locality, region = sp["commune"], sp["region"]
    # Ajouter la commune lorsqu’elle distingue le spot sans répéter son nom.
    same = slugify(locality).replace("-", "") in slugify(name).replace("-", "")
    full = f"{name} ({locality})" if locality and not same else name
    local_context = ""
    if editorial := SPOT_LOCAL_CONTENT.get(slug):
        full, locality, region = editorial.display, editorial.locality, editorial.region
        local_context = (f'\n<p>{esc(editorial.fact)} '
                         f'<a href="{esc(editorial.source)}">{esc(editorial.publisher)}</a>.</p>')
    suffix = "houle, vent et marée" if has_tides else "houle et vent"
    title = fit(f"Météo surf {full} – {suffix}", f"Météo surf {full}", f"Météo surf {name}", f"Surf {name}")
    intent = "Houle, vent et horaires de marée indicatifs" if has_tides else "Houle et vent"
    desc = fit_desc(f"Prévisions surf à {full}, {region}. {intent}, synthèse datée et créneaux à l’heure locale.",
                    f"Prévisions surf à {full}. {intent} et synthèse datée à l’heure locale.")
    canonical = f"{site}/spots/{slug}/"
    app = f"../../?spot={slug}"
    trs = "".join(
        f"<tr><td>{r['label']} {r['dm']}</td><td>{fr(r['hmin'])}–{fr(r['hmax'])} m</td><td>{fr(r['tp'], 0)} s {sector(r['dir']) or ''}</td>"
        f"<td>{fr(r['wind'], 0)} km/h {sector(r['wdir']) or ''}</td>" + (f"<td>{r['coef'] or '—'}</td>" if has_tides else "") + "</tr>" for r in rows)
    near = sorted((o for o in spots_meta if o["slug"] != slug), key=lambda o: hav(sp, o))[:6]
    nl = "".join(f'<li><a href="../{o["slug"]}/">{esc(o["name"])}<small>{round(hav(sp, o))} km · {esc(o["commune"])}</small></a></li>' for o in near)
    summary = short_term_summary(rows, now, tz, issued, collected)
    buoy_line = ""
    try:
        g = payload.get("gascogne") or {}
        pool = (payload.get("coast") or []) + (payload.get("offshore") or []) + ([dict(g, id="gascogne", name="Gascogne")] if g.get("lat") is not None else [])
        # même choix que le site et l'appli : bouée abritée réservée à ses spots, bouée de référence des Landes
        cb = [b for b in pool if (b.get("latest") or {}).get("hs") is not None and not b.get("silent")
              and (not config.BUOY_ONLY.get(b["name"]) or name in config.BUOY_ONLY[b["name"]])]
        dist = lambda x: hav(sp, {"lat": float(x["lat"]), "lon": float(x["lon"])})
        ref = config.ref_buoy(sp)
        b = next((x for x in cb if x["id"] == ref), None)
        if b is None and ref == "03302":
            b = next((x for x in cb if x["id"] == "gascogne"), None)
        label = "Bouée de référence"
        if b is None:
            near_b = [x for x in cb if x["id"] != "gascogne"]
            b = min(near_b, key=dist) if near_b else None
            label = "Bouée la plus proche"
            if b is not None and dist(b) > 80:
                b = None
        if b is not None:
            from . import bouees
            L = b["latest"]
            raw = L.get("time")
            obs = timefmt.parse(raw)
            bt = b.get("tz") or timefmt.place_tz(b["lat"], b["lon"])
            obs_local = obs.astimezone(timefmt.zone(bt))
            age = timefmt.age_h(raw, issued or now)
            limit = bouees.station(b)["lim"]
            source = (g.get("source") or "Source non précisée") if b["id"] == "gascogne" else bouees.station(b)["source"]
            state = ("Heure du relevé incohérente" if age < 0 else
                     "Mesure récente" if age < limit * 3 else
                     "Mesure ancienne" if age < 48 else "Mesure de plus de 48 h")
            age_text = "âge indéterminé" if age < 0 else f"{int(age * 60)} min" if age < 1 else f"{int(age)} h"
            age_reference = "à l’édition des données" if issued else "au rendu de la page"
            period = (f"Tp {fr(L['tp'])} s" if L.get("tp") is not None else
                      f"Tm {fr(L['tm'])} s" if L.get("tm") is not None else "Période indisponible")
            direction = sector(L.get("dir")) or "Direction indisponible"
            buoy_line = (f'<section class="spot-observation" aria-label="Observation en mer">'
                         f'<p class="muted"><b>Observation en mer — {label} : <a href="../../bouees/{slugify(b["name"])}/">{esc(b["name"])}</a></b><br>'
                         f'Hauteur significative : <b>{fr(L["hs"])} m</b> · {period} · {direction}<br>'
                         f'{esc(source)} · À {round(dist(b))} km · <time datetime="{esc(timefmt.fmt(obs, bt))}">{obs_local:%d/%m/%Y à %Hh%M}</time> ({esc(timefmt.tz_label(bt))}).<br>'
                         f'{state} {age_reference} · {age_text}.<br>'
                         'Hauteur significative mesurée à la bouée, pas la taille des vagues au bord. '
                         '<a href="../../guide/lire-une-bouee/">Comprendre ce relevé</a></p></section>')
    except (ValueError, TypeError, KeyError, AttributeError):
        buoy_line = ""
    if not buoy_line:
        buoy_line = '<p class="muted">Aucune observation de référence disponible pour cette fiche.</p>'
    from . import zones as _z
    zn = next((z for z in _z.ZONES if z["key"] == sp["region"]), None)
    zone_link = f'<p class="muted" style="margin-top:18px"><a href="../../{zn["slug"]}/">Météo surf {esc(zn["name"])} : tous les spots {zn["in"]}</a></p>' if zn else ""
    hh = sp.get("hours") or {}
    hours_html = ""
    if hh.get("rows"):
        hd = datetime.strptime(hh["day"], "%Y-%m-%d")
        ws = lambda r: WIND_WORD.get(wind_for_spot(r["w"], r["wd"], sp.get("ori")), "—")
        hrs = "".join(f"<tr><td>{r['h']} h</td><td>{fr(r['hs'])} m</td><td>{fr(r['tp'], 0)} s {sector(r['dir']) or ''}</td>"
                      f"<td>{fr(r['w'], 0)} km/h {sector(r['wd']) or ''}{(' (raf. ' + fr(r['gust'], 0) + ')') if r.get('gust') is not None else ''}</td><td>{ws(r)}</td></tr>" for r in hh["rows"])
        hours_label = f"Prévisions par créneau ({DAYS[hd.weekday()]} {hd:%d/%m/%Y})"
        hours_html = (f'<h2>{hours_label}</h2>'
                      f'<table><thead><tr><th>Heure</th><th>Houle</th><th>Période</th><th>Vent</th><th>Pour ce spot</th></tr></thead><tbody>{hrs}</tbody></table>'
                      f'<p class="muted">Toutes les 3 heures. « Pour ce spot » : le vent rapporté à l’orientation de {esc(name)} (face au {sector(sp["ori"]) if sp.get("ori") is not None else "large"}). Le détail heure par heure, les modèles et la bouée : <a href="{app}">prévision complète</a>.</p>')
    td = sp.get("tides") or {}
    tides_html = ""
    if td.get("rows"):
        trw = "".join(f"<tr><td>{r['label']} {r['dm']}</td><td>{' · '.join(r['pm']) or '—'}</td><td>{' · '.join(r['bm']) or '—'}</td><td>{r['coef'] or '—'}</td></tr>" for r in td["rows"])
        tides_html = (f'<h2>Marées à {esc(name)}</h2>'
                      f'<table><thead><tr><th>Jour</th><th>Pleine mer</th><th>Basse mer</th><th>Coef.</th></tr></thead><tbody>{trw}</tbody></table>'
                      f'<p class="muted">Horaires indicatifs calculés pour {esc(td["port"]) if td.get("port") else "le port de référence"} (port de référence du spot).</p>')
    body = f"""<h1>Prévisions surf à {esc(full)}</h1>
{summary}
<p class="muted">Synthèse des prévisions entre 7 h et 20 h, à l’heure locale du spot. Hauteur significative au large, pas au déferlement.</p>
<p><a class="cta" href="{app}">Voir les prévisions heure par heure</a></p>
<p class="muted">{(esc(sp['type']) + ' · fond de ' + esc(sp['bottom'].lower()) + ' · ') if sp.get('type') and sp.get('bottom') else ''}{esc(locality)}, {esc(region)}.</p>{local_context}
<p class="muted"><a href="../../comment-ca-marche/">Sources et méthode de prévision</a></p>
{buoy_line}<h2>Houle et vent sur la semaine à {esc(name)}</h2>
<table{" data-hl-prevision" if trs else ""}><thead><tr><th>Jour</th><th>Houle</th><th>Période</th><th>Vent</th>{"<th>Coef.</th>" if has_tides else ""}</tr></thead><tbody>{trs}</tbody></table>
{"" if has_tides else '<p class="muted">Marées et coefficients non disponibles pour ce spot sur Houlalah.</p>'}
<p class="muted"><a href="../../guide/comprendre-la-houle/">Comprendre la hauteur, la période et la direction de houle</a></p>
{hours_html}{tides_html}
{profile_html(sp)}
<h2>Autres spots autour de {esc(name)}</h2><ul class="near">{nl}</ul>
{zone_link}"""
    ld = [
        {"@context": "https://schema.org", "@type": "WebPage", "name": title, "description": desc, "url": canonical, "inLanguage": "fr",
         "isPartOf": {"@type": "WebSite", "name": BRAND, "url": site + "/"},
         "about": {"@type": "Place", "name": f"{name} (spot de surf)", "geo": {"@type": "GeoCoordinates", "latitude": sp["lat"], "longitude": sp["lon"]},
                   "address": {"@type": "PostalAddress", "addressLocality": locality, "addressRegion": region, "addressCountry": country_of(sp["region"])}},
        },
        {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": BRAND, "item": site + "/"},
            {"@type": "ListItem", "position": 2, "name": "Spots de surf", "item": site + "/spots/"},
            {"@type": "ListItem", "position": 3, "name": name, "item": canonical}]},
    ]
    if issued:
        ld[0]["dateModified"] = timefmt.fmt(issued, tz)
    return page(site, title, desc, canonical, body, ld, og_image=og_image)


def index_page(site, spots_meta, now):
    esc = html.escape
    from . import zones as _z

    def _zl(r):
        z = next((z for z in _z.ZONES if z["key"] == r), None)
        return f'<p class="muted"><a href="../{z["slug"]}/">Météo surf {esc(z["name"])}, vue d’ensemble</a></p>' if z else ""

    order, groups = [], {}
    for s in spots_meta:
        if s["region"] not in groups:
            order.append(s["region"])
        groups.setdefault(s["region"], []).append(s)
    order.sort(key=lambda r: -max(x["lat"] for x in groups[r]))   # du nord au sud
    sec = "".join(
        f'<div class="grp"><h2>{esc(r)}</h2>{_zl(r)}<ul class="near">' + "".join(
            f'<li><a href="{s["slug"]}/">{esc(s["name"])}<small>{esc(s["commune"])}</small></a></li>' for s in groups[r]) + "</ul></div>"
        for r in order)
    title = fit(f"Spots de surf de {order[0]} à {order[-1]} : houle, vent, marée | {BRAND}",
                f"Spots de surf, de la Bretagne au Portugal | {BRAND}", f"Tous les spots de surf | {BRAND}")
    desc = fit_desc(f"Prévisions surf pour {len(spots_meta)} spots de la côte Atlantique, de {order[0]} au {order[-1]} : houle, vent, marées et coefficients, mises à jour toutes les heures.",
                    f"Prévisions surf pour {len(spots_meta)} spots, de la Bretagne au Portugal : houle, vent, marées et coefficients, mises à jour toutes les heures.")
    body = f'<h1>Spots de surf, de la Bretagne au Portugal</h1><p class="lead">{len(spots_meta)} spots, de la Bretagne au Portugal. Choisis ton spot pour voir la houle, le vent, la marée et le coefficient.</p>{sec}'
    ld = [{"@context": "https://schema.org", "@type": "CollectionPage", "name": title, "description": desc, "url": f"{site}/spots/", "inLanguage": "fr"},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
              {"@type": "ListItem", "position": 1, "name": BRAND, "item": site + "/"},
              {"@type": "ListItem", "position": 2, "name": "Spots de surf", "item": f"{site}/spots/"}]}]
    return page(site, title, desc, f"{site}/spots/", body, ld, base="../")


def generate(payload, out_dir=None, site=None):
    """Écrit web/spots/…, web/sitemap.xml et web/robots.txt. Retourne le nombre de pages créées."""
    site = (site or config.SITE_URL).rstrip("/")
    root = out_dir or config.OUT_DIR
    LAST_ERRORS.clear()
    now = paris_now()   # heure de Paris, comme les mesures et les prévisions (le robot GitHub tourne en UTC)
    meta = {s["name"]: s for s in json.loads(config.SPOTS_FILE.read_text(encoding="utf-8"))}
    coef = payload.get("tide_coef") or {}
    spots = []
    for sp in payload["spots"]:
        m = meta.get(sp["name"])
        if not m:
            continue
        spots.append({**m, "slug": slugify(m["name"]), "rows": day_rows(sp, coef), "hours": hourly(sp, now), "tides": tide_days(sp, coef)})
    base = root / "spots"
    if base.exists():
        shutil.rmtree(base)
    if (root / "og").exists():
        shutil.rmtree(root / "og")
    base.mkdir(parents=True)
    (base / "index.html").write_text(index_page(site, spots, now), encoding="utf-8")
    for sp in spots:
        d = base / sp["slug"]
        d.mkdir()
        og = None
        if sp["rows"]:
            from . import share
            og = share.spot_image(root, sp, sp["rows"][0], now)
        (d / "index.html").write_text(spot_page(site, sp, spots, payload, now, og_image=og), encoding="utf-8")
    from . import pages
    for spec in pages.ALL:
        d = root / spec["slug"]
        d.mkdir(parents=True, exist_ok=True)
        (d / "index.html").write_text(pages.render(site, spec), encoding="utf-8")
    try:
        from . import bouees
        burls = bouees.generate(payload, root, site, now)
    except Exception as e:  # pas bloquant ici, mais signalé : le contrôle de publication refusera un site sans pages de bouées
        print(f"  pages bouées non générées : {e}")
        LAST_ERRORS["seo_bouees"] = str(e)[:300]
        burls = []
    try:
        from . import zones
        zurls = zones.generate(spots, payload, root, site, now)
    except Exception as e:  # pas bloquant ici, mais signalé (voir ci-dessus)
        print(f"  pages par zone non générées : {e}")
        LAST_ERRORS["seo_zones"] = str(e)[:300]
        zurls = []
    day = now.strftime("%Y-%m-%d")
    urls = [(f"{site}/", "hourly", "1.0"), (f"{site}/spots/", "daily", "0.8")] + [(u, "hourly", "0.9") for u in zurls] + [(f"{site}/{c['slug']}/", "monthly", "0.5") for c in pages.ALL] + [(u, "hourly", "0.7") for u in burls] + [(f"{site}/spots/{s['slug']}/", "hourly", "0.7") for s in spots]
    sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "".join(
        f"<url><loc>{u}</loc><lastmod>{day}</lastmod><changefreq>{f}</changefreq><priority>{p}</priority></url>\n" for u, f, p in urls) + "</urlset>\n"
    (root / "sitemap.xml").write_text(sm, encoding="utf-8")
    (root / "robots.txt").write_text(ROBOTS.format(site=site), encoding="utf-8")
    (root / "llms.txt").write_text(llms_txt(site, spots), encoding="utf-8")
    return len(spots) + 1 + len(pages.ALL) + len(burls) + len(zurls)


# Robots : tout le monde est autorisé. Les moteurs de recherche des IA sont nommés explicitement (pour être cités dans
# leurs réponses) ; les robots qui collectent pour entraîner les IA restent autorisés par la règle générale (choix à revoir
# avec l'utilisateur : il suffit d'ajouter un groupe « Disallow: / » pour GPTBot, ClaudeBot, Google-Extended, CCBot).
ROBOTS = """User-agent: *
Allow: /

# Moteurs de recherche des IA (réponses avec citations)
User-agent: OAI-SearchBot
User-agent: ChatGPT-User
User-agent: Claude-SearchBot
User-agent: Claude-User
User-agent: PerplexityBot
User-agent: Perplexity-User
Allow: /

Sitemap: {site}/sitemap.xml
"""


def llms_txt(site, spots):
    """llms.txt : un résumé du site et ses pages principales, pour les assistants IA (format llmstxt.org)."""
    from . import zones as _z
    regions = "\n".join(f"- [Météo surf {z['name']}]({site}/{z['slug']}/)" for z in _z.ZONES)
    return f"""# {BRAND}

> Prévisions surf gratuites pour {len(spots)} spots de la côte atlantique, de la Bretagne au Portugal : houle (hauteur, période,
> direction), vent, marée et coefficient lorsque disponibles. Les hauteurs prévues combinent plusieurs modèles ; les dernières mesures disponibles des bouées permettent de les confronter aux observations.
> Données actualisées régulièrement selon les sources. La hauteur affichée est celle de la houle au large, pas la taille des vagues au bord.

## Pages principales
- [Carte de la côte et prévisions]({site}/)
- [Tous les spots, par région]({site}/spots/)
- [Bouées de houle en direct]({site}/bouees/)
- [Comment {BRAND} calcule ses prévisions]({site}/comment-ca-marche/)
- [À propos]({site}/a-propos/)
- [Comprendre la houle : guides]({site}/guide/)
- [Lire une bouée houlographe]({site}/guide/lire-une-bouee/)
- [Hauteur, période et direction]({site}/guide/comprendre-la-houle/)
- [Modèles de houle]({site}/guide/modeles-meteo-surf/)

## Régions
{regions}

## Données
- Prévisions : Open-Meteo (Météo-France, DWD, ECMWF, NOAA), modèle côtier Ifremer MARC
- Mesures : bouées Météo-France, Cerema (CANDHIS), Puertos del Estado, Euskalmet (via Copernicus Marine)
- Les prévisions sont des estimations : à confirmer sur place.
"""
