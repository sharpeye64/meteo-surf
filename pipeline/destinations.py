"""Trois destinations locales, à partir des comparatifs et des sources existants."""
from typing import NamedTuple

from . import bouees, config, zones
from .seo import BRAND, page
from .zones import esc


class City(NamedTuple):
    name: str
    slug: str
    region: str
    title: str
    description: str
    heading: str
    context: str
    sources: tuple[tuple[str, str], ...]
    coastal_station: str | None


CITIES = (
    City("Anglet", "meteo-surf-anglet", "Pays Basque",
         "Météo surf Anglet : comparer les plages et la houle",
         "Comparez houle, période et vent de La Barre au VVF à Anglet. Prévisions datées, marées indicatives et relevé de la bouée d’Anglet.",
         "De la digue de la Barre à la Chambre d’Amour",
         "La digue de la Barre borde la plage des Cavaliers au nord. À l’autre bout du comparatif, le VVF correspond à la Petite Chambre d’Amour. "
         "Comparez la direction prévue de la houle et du vent avec l’orientation indicative de chaque plage. Le relevé de la bouée renseigne la mer au large d’Anglet.",
         (("Carte officielle des Cavaliers", "https://carte.anglet.fr/poi/17580/details"),
          ("Plages d’Anglet", "https://www.anglet-tourisme.com/plages/")), "06402"),
    City("Biarritz", "meteo-surf-biarritz", "Pays Basque",
         "Météo surf Biarritz : Grande Plage et Côte des Basques",
         "Comparez la Grande Plage, la Côte des Basques, Marbella et la Milady. Houle et vent prévus, marées indicatives et relevé au large.",
         "Grande Plage et Côte des Basques à marée haute",
         "La Grande Plage et la Côte des Basques sont deux plages distinctes. Sur la Côte des Basques, la Ville indique que la baignade est suspendue "
         "à marée haute, faute d’accès. Les horaires indicatifs ci-dessous reprennent les ports de référence des fiches, qui peuvent différer entre plages. "
         "Une même hauteur prévue au large ne donne donc pas la même information sur l’accès au rivage.",
         (("Ville de Biarritz", "https://www.biarritz.fr/cadre-de-vie-bizi-ingurunea/plages/cote-des-basques"),), "06402"),
    City("Hossegor", "meteo-surf-hossegor", "Landes",
         "Météo surf Hossegor : La Gravière, La Nord et La Sud",
         "Comparez les spots océaniques d’Hossegor, de La Gravière à La Sud. Houle et vent prévus, marées indicatives et observation au large.",
         "Les plages océaniques de Soorts-Hossegor",
         "Le comparatif couvre les plages de l’océan, distinctes de celles du lac. Les spots suivis regardent globalement vers l’ouest selon le catalogue. "
         "Deux plages peuvent partager une prévision au large : des valeurs identiques ne résument pas la forme des vagues au bord. "
         "La bouée de référence est éloignée du rivage et son relevé ne donne pas la hauteur du déferlement à La Gravière.",
         (("Office de tourisme d’Hossegor", "https://www.hossegor.fr/mon-sejour/les-incontournables/les-plages"),), None),
)


def city_spots(city, spots):
    return [s for s in spots if s["region"] == city.region and s["commune"] == city.name]


def _observations(city, spots, payload):
    station_ids = {city.coastal_station} if city.coastal_station else {config.ref_buoy(s) for s in spots}
    items = []
    for b in bouees.collect(payload):
        if b["id"] not in station_ids or b["name"] in config.BUOY_ONLY:
            continue
        source = None
        note = ""
        if b.get("far"):
            source = (payload.get("gascogne") or {}).get("source") or "Source non précisée"
            note = " · référence au large"
        if item := zones.station_item(b, note, source=source):
            items.append(item)
    content = (f'<ul class="near">{"".join(items)}</ul>' if items else
               '<p>Aucun relevé de la bouée de référence disponible dans cette édition.</p>')
    return ('<h2>Dernières observations en mer</h2>'
            '<p class="muted">Mesures au point de la bouée. Vérifiez la date du relevé. '
            '<a href="../guide/lire-une-bouee/">Comprendre les mesures au large</a>.</p>' + content)


def _tides(spots, day):
    groups = {}
    for spot in spots:
        tide = spot.get("tides") or {}
        for row in tide.get("rows") or []:
            if row["date"] != day or not (row["pm"] or row["bm"]):
                continue
            key = (tide.get("port") or "port de référence non précisé", tuple(row["pm"]), tuple(row["bm"]))
            groups.setdefault(key, []).append(spot["name"])
    items = []
    for (port, high, low), names in groups.items():
        items.append(f'<li>{esc(", ".join(names))} · {esc(port)}. '
                     f'Pleine mer {esc(" · ".join(high) or "—")} · basse mer {esc(" · ".join(low) or "—")}.</li>')
    if not items:
        return '<h2>Marées indicatives</h2><p>Aucun horaire disponible pour la date du comparatif.</p>'
    return ('<h2>Marées indicatives pour la date du comparatif</h2>'
            '<p class="muted">Horaires calculés en heure locale à partir du port de référence indiqué.</p>'
            f'<ul>{"".join(items)}</ul>')


def render(city, spots, payload, now, site):
    local = sorted(city_spots(city, spots), key=lambda s: -s["lat"])
    if not local:
        return None
    region = next(z for z in zones.ZONES if city.region == z["key"])
    date, edition, modified = zones.edition_and_date(local, payload, now)
    day = date.isoformat()
    rows = zones.rows_for_date(local, day)
    table, ordered = zones._spot_table({city.name: local}, rows, orientation=True)
    canonical = f"{site}/{city.slug}/"
    sources = " · ".join(f'<a href="{esc(url)}">{esc(name)}</a>' for name, url in city.sources)
    body = f"""<p class="crumb"><a href="../">{BRAND}</a> › <a href="../{region['slug']}/">{esc(region['name'])}</a> › {esc(city.name)}</p>
<h1>Météo surf à {esc(city.name)}</h1>
<p class="lead">{len(local)} spots suivis à {esc(city.name)}, dont {len(rows)} avec une prévision pour le {date:%d/%m/%Y}.</p>
<p class="muted">{edition}</p>
<h2>Comparer les spots le <time datetime="{day}">{date:%d/%m/%Y}</time></h2>
{table}
<p class="muted">Prévisions de 7 h à 20 h en heure locale. Hauteur significative au large. L’orientation du catalogue décrit le rivage, pas la direction de la houle prévue.
<a href="../guide/comprendre-la-houle/">Lire la hauteur, la période et la direction</a>.</p>
<h2>{esc(city.heading)}</h2>
<p>{esc(city.context)}</p>
<p class="muted">{sources}</p>
{_tides(local, day)}
{_observations(city, local, payload)}
<p class="muted"><a href="../{region['slug']}/">Comparer les autres spots {esc(region['in'])}</a> ·
<a href="../guide/vent-maree-surf/">Lire le vent et la marée au bord</a> ·
<a href="../comment-ca-marche/">Sources et méthode de prévision</a>.</p>"""
    collection = {"@context": "https://schema.org", "@type": "CollectionPage", "name": city.title,
                  "description": city.description, "url": canonical, "inLanguage": "fr",
                  "about": {"@type": "Place", "name": city.name},
                  "mainEntity": {"@type": "ItemList", "numberOfItems": len(ordered),
                                 "itemListElement": [{"@type": "ListItem", "position": i,
                                                      "url": f"{site}/spots/{s['slug']}/", "name": s["name"]}
                                                     for i, s in enumerate(ordered, 1)]}}
    if modified:
        collection["dateModified"] = modified
    crumb = {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": 1, "name": BRAND, "item": site + "/"},
        {"@type": "ListItem", "position": 2, "name": region["name"], "item": f"{site}/{region['slug']}/"},
        {"@type": "ListItem", "position": 3, "name": city.name, "item": canonical}]}
    return page(site, city.title, city.description, canonical, body, [collection, crumb], base="../",
                extra_css=zones.EXTRA_CSS, top=("Tous les spots", "spots/"))
