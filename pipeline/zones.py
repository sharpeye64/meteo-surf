"""Pages par zone : « Météo surf Landes », « Météo surf Gironde », « Météo surf Pays basque ».

Visent les recherches larges. Tout vient des données déjà calculées : prévisions du jour et de la semaine des spots de la zone,
bouées proches, caractéristiques des spots (pipeline/spots.json). Rien n'est inventé.
"""
import html
import statistics
from datetime import datetime

from . import timefmt
from .seo import BRAND, forecast_time, fr, hav, page, sector, slugify, spot_timestamp
from .seotext import fit, fit_desc

ZONES = [
    {"key": "Gironde", "slug": "meteo-surf-gironde", "name": "Gironde", "in": "en Gironde"},
    {"key": "Landes", "slug": "meteo-surf-landes", "name": "Landes", "in": "dans les Landes"},
    {"key": "Pays Basque", "slug": "meteo-surf-pays-basque", "name": "Pays basque", "in": "au Pays basque"},
    {"key": "Charentes", "slug": "meteo-surf-charentes", "name": "Charentes", "in": "en Charentes"},
    {"key": "Vendée", "slug": "meteo-surf-vendee", "name": "Vendée", "in": "en Vendée"},
    {"key": "Bretagne Sud", "slug": "meteo-surf-bretagne-sud", "name": "Bretagne Sud", "in": "en Bretagne Sud"},
    {"key": "Bretagne Nord", "slug": "meteo-surf-bretagne-nord", "name": "Bretagne Nord", "in": "en Bretagne Nord"},
    {"key": "Espagne Nord", "slug": "meteo-surf-espagne-nord", "name": "Espagne du Nord", "in": "dans le nord de l'Espagne"},
    {"key": "Galice", "slug": "meteo-surf-galice", "name": "Galice", "in": "en Galice"},
    {"key": "Portugal Nord", "slug": "meteo-surf-portugal-nord", "name": "Portugal Nord", "in": "dans le nord du Portugal"},
    {"key": "Portugal Centre", "slug": "meteo-surf-portugal-centre", "name": "Portugal Centre", "in": "au centre du Portugal"},
    {"key": "Portugal Sud", "slug": "meteo-surf-portugal-sud", "name": "Portugal Sud", "in": "dans le sud du Portugal"},
]

EXTRA_CSS = """
table.z{width:100%;border-collapse:collapse;font-size:15px}
table.z thead th{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);text-align:left;padding:8px 10px;font-weight:700}
table.z td,table.z tbody th{padding:10px;border-top:1px solid var(--edge);vertical-align:top;text-align:left}
table.z tbody th h3{margin:0;font-size:15px}
table.z td small{display:block;color:var(--muted);font-size:12px}
table.z a{color:var(--text);font-weight:600;text-decoration:none}table.z a:hover{text-decoration:underline}
.zw{overflow-x:auto;background:var(--card);border-radius:18px;padding:6px 8px}
.zk{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin:18px 0 6px}
.zk div{background:var(--card);border-radius:14px;padding:12px 14px}.zk b{display:block;font-size:24px;font-weight:800;letter-spacing:-.02em}
.zk span{font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:var(--muted);font-weight:700}
"""


def _med(v):
    v = [x for x in v if x is not None]
    return statistics.median(v) if v else None


# Secteurs vérifiés lorsqu’un nom de spot sert aussi de « commune » dans le catalogue.
SECTORS = {
    "Portugal Centre": {"Peniche et Baleal": {"supertubos", "baleal", "molhe-leste"}},
    "Portugal Sud": {"Secteur d’Ericeira": {"ribeira-d-ilhas", "coxos", "sao-lourenco"}},
}
FEATURED = {
    "Pays Basque": ("Anglet", "Biarritz"),
    "Landes": ("Hossegor",),
    "Portugal Centre": ("Peniche et Baleal",),
    "Portugal Sud": ("Secteur d’Ericeira",),
}
CROSS_LINKS = {
    "Pays Basque": ("Côte basque française.", "meteo-surf-espagne-nord", "Spots du nord de l’Espagne"),
    "Bretagne Sud": ("Cette page couvre le secteur sud.", "meteo-surf-bretagne-nord", "Spots de Bretagne Nord"),
    "Bretagne Nord": ("Cette page couvre le secteur nord.", "meteo-surf-bretagne-sud", "Spots de Bretagne Sud"),
}
esc = html.escape


def _groups(zs, zone_key):
    override = {slug: label for label, slugs in SECTORS.get(zone_key, {}).items() for slug in slugs}
    groups = {}
    for spot in zs:
        label = override.get(spot["slug"]) or spot["commune"] or spot["name"]
        groups.setdefault(label, []).append(spot)
    return groups


def _spot_table(groups, rows, orientation=False):
    sections = []
    ordered = []
    columns = 5 if orientation else 4
    for label, group in groups.items():
        anchor = f"secteur-{slugify(label)}"
        trs = [f'<tr><th scope="rowgroup" colspan="{columns}"><h3 id="{anchor}">{esc(label)}</h3></th></tr>']
        for s in group:
            link = f'<th scope="row"><a href="../spots/{s["slug"]}/">{esc(s["name"])}</a></th>'
            row = rows.get(s["slug"])
            if row:
                values = (f'<td>{fr(row["hs"])} m</td><td>{fr(row["tp"], 0)} s {sector(row["dir"]) or ""}</td>'
                          f'<td>{fr(row["wind"], 0)} km/h {sector(row["wdir"]) or ""}</td>')
            else:
                values = '<td colspan="3">Prévision indisponible pour cette date</td>'
            facing = f'<td>{esc(sector(s.get("ori")) or "—")}</td>' if orientation else ""
            trs.append(f'<tr>{link}{values}{facing}</tr>')
            ordered.append(s)
        sections.append(f'<tbody aria-labelledby="{anchor}">{"".join(trs)}</tbody>')
    table = ('<div class="zw"><table class="z"><thead><tr><th scope="col">Spot</th><th scope="col">Houle</th>'
             '<th scope="col">Période et direction</th><th scope="col">Vent</th>'
             + ('<th scope="col">Orientation indicative</th>' if orientation else "") + "</tr></thead>"
             + "".join(sections) + "</table></div>")
    return table, ordered


def _week_table(zs, day):
    by_day = {}
    for spot in zs:
        for row in spot.get("rows") or []:
            if row["date"] >= day and row["hs"] is not None:
                by_day.setdefault(row["date"], []).append(row)
    trs = []
    for date, daily in sorted(by_day.items()):
        h = [r["hs"] for r in daily]
        d = datetime.fromisoformat(date)
        period = _med([r["tp"] for r in daily])
        wind = _med([r["wind"] for r in daily])
        trs.append(f'<tr><th scope="row"><time datetime="{date}">{d:%d/%m/%Y}</time></th><td>{len(h)}</td>'
                   f'<td>{fr(_med(h))} m</td><td>{fr(min(h))} à {fr(max(h))} m</td>'
                   f'<td>{fr(period, 0)} s</td><td>{fr(wind, 0)} km/h</td></tr>')
    if not trs:
        return '<p>Aucune synthèse de prévisions disponible pour cette période.</p>'
    return ('<div class="zw"><table class="z"><thead><tr><th scope="col">Jour</th><th scope="col">Spots</th>'
            '<th scope="col">Houle médiane</th><th scope="col">Entre spots</th><th scope="col">Période</th>'
            '<th scope="col">Vent</th></tr></thead><tbody>' + "".join(trs) + "</tbody></table></div>")


def station_item(b, note="", source=None):
    from . import bouees

    reading = b["L"]
    try:
        t = timefmt.parse(reading.get("time"))
    except (TypeError, ValueError):
        return ""
    tz = b.get("tz") or timefmt.place_tz(b["lat"], b["lon"])
    source = esc(source or bouees.station(b)["source"])
    period = f" · {fr(reading['tp'])} s" if reading.get("tp") is not None else (
        f" · {fr(reading['tm'])} s (période moyenne)" if reading.get("tm") is not None else " · période indisponible")
    return (f'<li><a href="../bouees/{b["slug"]}/">Bouée {esc(b["name"])}<small>'
            f'{fr(reading["hs"])} m à la bouée{period} · {forecast_time(t, tz)} '
            f'({esc(timefmt.tz_label(tz))}) · {source}{esc(note)}</small></a></li>')


def _observations(zs, payload):
    from . import bouees

    n = len(zs)
    ctr = {key: sum(s[key] for s in zs) / n for key in ("lat", "lon")}
    nearby = sorted(((hav(ctr, b), b) for b in bouees.collect(payload) if not b.get("far")), key=lambda pair: pair[0])
    items = []
    for km, b in nearby:
        if km > 90 or len(items) == 4:
            break
        if item := station_item(b, f" · {round(km)} km du centre des spots suivis"):
            items.append(item)
    if not items:
        return ""
    return ('<h2>Derniers relevés de bouées à proximité</h2>'
            '<p class="muted">Mesures au point de la bouée, distinctes des vagues au bord. '
            '<a href="../guide/lire-une-bouee/">Lire un relevé de bouée</a>.</p>'
            f'<ul class="near">{"".join(items)}</ul>')


def edition_and_date(spots, payload, now):
    tz = timefmt.spot_tz(spots[0])
    instant = now if now.tzinfo else now.replace(tzinfo=timefmt.zone(timefmt.PARIS))
    today = instant.astimezone(timefmt.zone(tz)).date()
    meta = payload.get("meta") or {}
    issued = spot_timestamp(meta, "generated")
    collected = spot_timestamp(meta, "forecast_fetched")
    label = esc(timefmt.tz_label(tz))
    edition = (f'Données de prévision générées le {forecast_time(issued, tz)} ({label}).'
               if issued else 'Date de génération des données de prévision indisponible.')
    if collected:
        edition += f' Collecte la plus ancienne utilisée : {forecast_time(collected, tz)} ({label}).'
    return today, edition, timefmt.fmt(issued, tz) if issued else None


def rows_for_date(spots, day):
    return {s["slug"]: row for s in spots for row in s.get("rows") or []
            if row["date"] == day and row["hs"] is not None}


def _zone_pages(zone, spots, payload, now, site):
    zs = sorted((s for s in spots if s["region"] == zone["key"]), key=lambda s: -s["lat"])
    if not zs:
        return None
    n = len(zs)
    name, where = zone["name"], zone["in"]
    today, edition, modified = edition_and_date(zs, payload, now)
    day = today.isoformat()
    groups = _groups(zs, zone["key"])
    daily = rows_for_date(zs, day)
    h = [r["hs"] for r in daily.values()]
    lead = f'Houlalah suit {n} spots {esc(where)}.'
    if h:
        lead += (f' Pour le {today:%d/%m/%Y}, la hauteur significative médiane prévue par spot '
                 f'va de {fr(min(h))} à {fr(max(h))} m sur les {len(h)} spots renseignés.')
    else:
        lead += f' Aucune synthèse de houle disponible pour le {today:%d/%m/%Y}.'
    links = [f'<a href="#secteur-{slugify(g)}">{esc(g)}</a>'
             for g in FEATURED.get(zone["key"], ()) if g in groups]
    shortcuts = ('<nav aria-label="Secteurs de surf"><p>' + ' · '.join(links) + '</p></nav>') if links else ""
    from . import destinations

    for city in destinations.CITIES:
        if city.region == zone["key"] and destinations.city_spots(city, zs):
            shortcuts += f'<p class="muted"><a href="../{city.slug}/">Comparer les spots de surf à {esc(city.name)}</a></p>'
    if cross := CROSS_LINKS.get(zone["key"]):
        note, route, text = cross
        shortcuts += f'<p class="muted">{esc(note)} <a href="../{route}/">{esc(text)}</a>.</p>'
    table_now, ordered = _spot_table(groups, daily)
    table_wk = _week_table(zs, day)
    observations = _observations(zs, payload)
    ol = "".join(f'<li><a href="../{z["slug"]}/">Météo surf {esc(z["name"])}<small>'
                 f'{sum(s["region"] == z["key"] for s in spots)} spots</small></a></li>'
                 for z in ZONES if z["slug"] != zone["slug"] and any(s["region"] == z["key"] for s in spots))
    title = fit(f"Météo surf {name} : {n} spots, houle et vent", f"Météo surf {name} : houle et vent")
    desc = fit_desc(f"Comparez la houle, la période et le vent prévus {where} sur {n} spots. Prévisions datées et plages classées par commune ou secteur.")
    canonical = f"{site}/{zone['slug']}/"
    body = f"""<p class="crumb"><a href="../">{BRAND}</a> › <b>Météo surf {esc(name)}</b></p>
<h1>Météo surf {esc(name)}</h1>
<p class="lead">{lead}</p>
<p class="muted">{edition}</p>
<p><a class="cta" href="../">Ouvrir la carte et les prévisions heure par heure</a></p>
<h2>Prévisions du <time datetime="{day}">{today:%d/%m/%Y}</time> par commune et secteur</h2>
{shortcuts}{table_now}
<p class="muted">Valeurs de 7 h à 20 h en heure locale. Hauteur significative prévue au large.
<a href="../guide/comprendre-la-houle/">Comprendre la hauteur, la période et la direction</a> ·
<a href="../comment-ca-marche/">Sources et méthode de prévision</a>.</p>
<h2>Prévisions des prochains jours {esc(where)}</h2>{table_wk}
{observations}
<h2>Autres zones</h2><ul class="near">{ol}<li><a href="../spots/">Tous les spots</a></li></ul>"""
    collection = {"@context": "https://schema.org", "@type": "CollectionPage", "name": title,
                  "description": desc, "url": canonical, "inLanguage": "fr",
                  "isPartOf": {"@type": "WebSite", "name": BRAND, "url": site + "/"},
                  "mainEntity": {"@type": "ItemList", "numberOfItems": n,
                                 "itemListElement": [{"@type": "ListItem", "position": i,
                                                      "url": f"{site}/spots/{s['slug']}/", "name": s["name"]}
                                                     for i, s in enumerate(ordered, 1)]}}
    if modified:
        collection["dateModified"] = modified
    crumbs = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": BRAND, "item": site + "/"},
        {"@type": "ListItem", "position": 2, "name": f"Météo surf {name}", "item": canonical}]}
    return page(site, title, desc, canonical, body, [collection, crumbs], base="../",
                extra_css=EXTRA_CSS, top=("Tous les spots", "spots/"))


def generate(spots, payload, root, site, now=None):
    """Écrit root/<slug>/index.html pour chaque zone. Retourne la liste des adresses créées."""
    import shutil
    from .seo import paris_now
    from . import destinations
    now = now or paris_now()
    urls = []
    rendered = [(z["slug"], _zone_pages(z, spots, payload, now, site)) for z in ZONES]
    rendered.extend((city.slug, destinations.render(city, spots, payload, now, site))
                    for city in destinations.CITIES)
    for slug, html_ in rendered:
        if not html_:
            continue
        d = root / slug
        if d.exists():
            shutil.rmtree(d)
        d.mkdir(parents=True)
        (d / "index.html").write_text(html_, encoding="utf-8")
        urls.append(f"{site}/{slug}/")
    return urls
