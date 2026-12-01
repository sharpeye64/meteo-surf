# Audit SEO/GEO des fiches spots — 1er décembre 2026

## Périmètre et méthode

Audit des 214 URL de détail /spots/<slug>/ du sitemap de production. Une requête HTTP et une analyse du HTML initial ont relevé le statut final, les directives robots, les métadonnées, les titres, le balisage, les dates et les liens. Le relevé par URL figure dans le livrable Codex « inventaire-html-spots.json ». L’export Search Console d’origine par URL et requête n’était pas accessible. Les résultats du 1er décembre communiqués pour les bouées ne sont pas un indicateur de trafic des spots.

## État vérifié

| Contrôle | Résultat et interprétation |
|---|---|
| Exploration et URL | 214/214 HTTP 200, canoniques absolues vers elles-mêmes, robots index/follow et aucun X-Robots-Tag restrictif observé. robots.txt autorise l’exploration et indique le sitemap. Les routes interactives /?spot=… ont déjà une canonique injectée par JavaScript selon D20. L’indexation effective et la canonique retenue par Google nécessitent une inspection Search Console. |
| Métadonnées et structure | 214 titles, descriptions et H1 uniques. Les titles réutilisent « Météo surf », le spot ou sa commune et les variables disponibles. H2 présents pour la semaine et l’aperçu intrajournalier. L’aperçu initial affiche des pas de trois heures sur un seul jour, malgré le libellé « Heure par heure ». Le lendemain était dans le tableau hebdomadaire, sans synthèse autonome. |
| HTML sans JavaScript | Les 214 pages servent une synthèse, la semaine, un aperçu intrajournalier et un temps de génération. 139 ont aussi le tableau de marées, 75 n’en ont pas. Les observations sont distinctes et horodatées quand elles existent. Le rendu interactif complète ce HTML. |
| Données structurées | 214 Organization, WebPage et BreadcrumbList, avec Place imbriqué dans WebPage. Le Place correspond à la fiche, et reste préférable à un LocalBusiness ou à une FAQ artificielle. Certains champs région et commune reprennent le classement interne (par exemple « Portugal Centre » et « Supertubos » comme commune). Corriger uniquement sur source vérifiée. |
| Maillage | 214/214 lient au moins un autre spot, la région et un guide de contenu. 169/214 lient une bouée. Toutes les destinations internes de ces quatre catégories sont dans le sitemap. L’absence de lien bouée peut être justifiée par la distance, la donnée disponible ou une contrainte scientifique. |
| Poids et réponse | HTML initial de 12,8 à 15,4 Ko, médiane 14,6 Ko. Sur ce lot et depuis un seul environnement, premier octet médian 181 ms et p95 228 ms. Polices et comptage externes. Le HTML principal reste exploitable sans leur chargement. Aucune mesure Core Web Vitals de terrain ou statistique Googlebot. |
| Duplication | Les méta et H1 sont uniques, les contenus sont fortement structurés par gabarit. Sur l’instantané du 1er décembre à 16 h 06 Paris, 35 groupes, 90 fiches, ont exactement les mêmes instants, hauteurs, périodes et directions dans la série marine publiée. Exemple : La Gravière et trois spots voisins. Ce contrôle de sortie diffère des 21 groupes recensés historiquement par point de modèle. Il n’établit ni identité des fiches, ni cannibalisation. |
| Référencement local | Le profil et les coordonnées sont déjà présents, mais les profils génériques d’Espagne et du Portugal sont plus courts. Des toponymes naturels et sourcés peuvent préciser la commune, le secteur côtier et le nom usuel. Vérifier si plusieurs URL reçoivent les mêmes requêtes ville/spot avant d’envisager une modification de canonique. |

Sources : [sitemap](https://houlalah.fr/sitemap.xml), [robots.txt](https://houlalah.fr/robots.txt), [index des spots](https://houlalah.fr/spots/), [instantané de prévisions public](https://houlalah.fr/data/forecast.json).

## Intentions et concurrence observée

Recherche web exploratoire du 1er décembre, à partir de requêtes françaises et de variantes espagnoles et portugaises. Les URLs ci-dessous ont été remontées ou vérifiées. La présence dans ces résultats ne permet pas de déduire une position Google, un volume ou un CTR. Surfline refusait l’ouverture détaillée de la fiche Lacanau dans l’environnement de vérification. La comparaison repose alors sur les URL et extraits accessibles.

| Intention | État Houlalah | Résultats concurrents et implication |
|---|---|---|
| Surf + spot | H1, région, profil et voisins. Les lieux ambigus et les variantes locales méritent un repère vérifié. | Les pages spot et leurs index géographiques occupent l’intention hybride découverte/prévision. [Surfline Peniche](https://www.surfline.com/surf-reports-forecasts-cams/portugal/leiria/peniche-municipality/peniche/2264923) |
| Météo surf + spot | Title déjà ciblé. Pas besoin de créer une autre route. | Surf Report associe météo, prévisions et houle dans une fiche dédiée. [Surf Report Lacanau](https://www.surf-report.com/meteo-surf/lacanau-s1043.html) |
| Prévisions surf + spot | H1, semaine, tableau et CTA vers la version interactive. | Surfline est visible sur Lacanau et Supertubos, Surf-Forecast a un accès 48 h et une page détaillée sur Mundaka. [Surfline Lacanau](https://www.surfline.com/surf-report/lacanau/5842041f4e65fad6a7708c8d) · [Surf-Forecast Mundaka](https://www.surf-forecast.com/breaks/Mundaka/forecasts/latest) |
| Houle + spot | Hauteur, période et direction sont mesurables ou prévues selon les sections. | Allosurf associe directement la bouée Cap Ferret à certains spots de Lacanau. Houlalah a déjà une observation datée et sourcée, à conserver. [Allosurf Lacanau](https://www.allosurf.net/meteo/surf/lacanau-ocean-l-alexandre-bouee-cap-ferret-fr-03302-576.html) |
| Vagues + spot | « Hauteur significative » est précis. Expliquer le lien avec les vagues au large, sans assimiler cette valeur au déferlement. | Windguru propose des grilles par spot, dont Lacanau et Supertubos. [Windguru Lacanau](https://www.windguru.net/48561) · [Windguru Supertubos](https://www.windguru.cz/55936) |
| Aujourd’hui et demain | Aujourd’hui est explicite et demain était implicite dans la semaine. Sortir les deux dates locales du même calcul facilite l’extraction. | Une page en portugais cible explicitement la journée suivante. La date reste un meilleur repère dans un extrait mis en cache. [Surf Booking Supertubos](https://www.surfbooking.eu/surf/zone-peniche/sp-pen-supertubos/amanha?lang=pt) |
| Marées + spot | 139 tableaux et un port de référence, 75 lacunes. Les horaires disponibles sont calculés et indicatifs. | Des pages dédiées existent pour les deux pilotes ibériques. Pas de promesse de marée dans leurs métadonnées pilotes. [Surf-Forecast Mundaka](https://www.surf-forecast.com/breaks/Mundaka/tides/latest) · [Surfline Supertubos](https://www.surfline.com/tide-charts/supertubos/5842041f4e65fad6a7708bc3) |

Différenciation réaliste : mettre en regard une prévision statique lisible et une observation au large datée avec sa source et sa distance. Publier les limites et la méthode. La présence d’une observation ne prouve pas la justesse locale du modèle. La couverture native espagnole et portugaise est une lacune distincte, car toutes les fiches restent francophones.

## Matrice des dix priorités

Appréciations qualitatives, sans volumes. Potentiel estimé à partir de l’intention observée et de la capacité à fournir une réponse. Concurrence « forte » signale des services spécialisés observés ou la présence de plusieurs acteurs comparables sur le marché. Confiance moyenne si le HTML et des résultats propres au spot ont été vérifiés, faible lorsque l’opportunité doit être validée par les impressions ou des recherches locales complémentaires. Effort estimé pour le SEO éditorial, hors production de nouvelles données.

| Priorité | Spot | Potentiel estimé | Concurrence | Pertinence existante | Effort | Différenciation | Confiance |
|---:|---|---|---|---|---|---|---|
| 1 | Lacanau | Fort | Forte | Forte | Faible | Toponyme littoral, observation Cap Ferret, marées indicatives | Moyenne |
| 2 | La Gravière, Hossegor | Fort | Forte | Forte | Moyen | Clarifier spot/ville et série partagée sans dupliquer les fiches | Faible |
| 3 | La Côte des Basques, Biarritz | Fort | Forte | Forte | Moyen | Entité locale et distinction des plages de la commune | Faible |
| 4 | Les Cavaliers, Anglet | Fort | Forte | Forte | Moyen | Maillage vers Anglet et distinction des spots partageant la houle | Faible |
| 5 | La Torche | Fort | Forte | Forte | Faible | Repères côtiers vérifiés, marée et contexte de la houle | Faible |
| 6 | Mundaka | Fort | Forte | Moyenne | Moyen | Contexte de l’embouchure et mesures séparées, lacune marées | Moyenne |
| 7 | Supertubos, Peniche | Fort | Forte | Moyenne | Moyen | Alias Medão, commune Peniche, date locale et bouée régionale | Moyenne |
| 8 | Carcavelos | Moyen | À confirmer | Moyenne | Moyen | Prévisions en heure de Lisbonne et source locale à qualifier | Faible |
| 9 | Ribeira d’Ilhas | Moyen | À confirmer | Moyenne | Moyen | Entité propre et contrôle du chevauchement avec Coxos et São Lourenço | Faible |
| 10 | Somo | Moyen | À confirmer | Moyenne | Moyen | Distinction géographique locale et demande espagnole à confirmer | Faible |

Lacanau, Mundaka et Supertubos testent trois marchés, dont un cas avec marées calculées, une embouchure et un spot dont la commune diffère du nom usuel. Cette diversité guide le choix des pilotes, indépendamment de l’ordre provisoire.

## Comparaison des pilotes

La [stratégie et l’architecture communes](strategie-seo-spots.md) détaillent la relecture. Le titre conserve « Météo surf », le H1 conserve « Prévisions surf » et la synthèse distingue ses dates locales de l’édition des données.

| Pilote | Avant | Après |
|---|---|---|
| Lacanau | Météo surf Lacanau, localisation Gironde et synthèse d’un jour. | Météo surf Lacanau-Océan, distinction du lac et du bourg avec un lien municipal, deux synthèses datées quand disponibles et tableau de marées conservé. |
| Mundaka | Météo surf Mundaka, Espagne Nord, profil générique. | Météo surf Mundaka et contexte de l’embouchure de la ria de Gernika sourcé. Dates locales et aucune promesse de marée. |
| Supertubos | Météo surf Supertubos, commune structurée au nom du spot. | Météo surf Supertubos (Peniche), alias officiel de Medão et Peniche dans le contenu et dans l’adresse Place. Dates à l’heure de Lisbonne et aucune promesse de marée. |

Les trois pilotes réutilisent le calcul des médianes de 7 h à 20 h. Un jour manquant est signalé, sans interpolation. Le libellé « Prévisions par créneau » reflète le pas de trois heures de l’aperçu statique. L’observation de référence, les tableaux de prévisions et les URL sont inchangés. Le lien contextuel vers la méthode explicite les sources et l’interprétation du relevé. [Ville de Lacanau](https://www.lacanau.fr/lacanau/3-poles-3-ambiances/) · [Tourisme Euskadi](https://tourism.euskadi.eus/webtur00-content/en/contenidos/informacion/playas_euskadi/en_playas/mundaka-ficha2.html) · [Agence portugaise de l’environnement](https://apambiente.pt/sites/default/files/_SNIAMB_A_APA/Comunicacao/Epoca_balnear/PerfisAB/ARH_TejoOeste/PerfisAguasBalneares/PENICHE/MedaoSupertubos_PTCF2K.pdf)

Sur le même instantané public, les 211 autres fiches spots sont identiques octet pour octet. Les trois pilotes conservent leurs tableaux et leurs blocs d’observation à l’identique. Chromium a vérifié les six rendus avant/après sans JavaScript en 1 440 px et 390 px, sans débordement horizontal du document.

## Industrialisation après revue

1. Exporter Search Console par page, requête, pays et appareil. Fixer la fenêtre de référence et vérifier les canoniques retenues, notamment pour les groupes à série partagée. Comparer les requêtes ville/spot et les couples d’URL qui se recouvrent.
2. Valider les trois pilotes avec le même instantané avant et après. Après publication autorisée, vérifier indexation à J+7, groupes de requêtes et CTR à J+14, tendance à J+28. Suivre en parallèle les citations GEO avec le protocole existant.
3. Étendre le résumé daté et les métadonnées par lots. Renseigner un contexte local seulement si la source étaye un fait utile. Séparer le traitement des spots homonymes et les liens région/spot pertinents. Conserver les chiffres partagés et maintenir une route par entité réelle.
4. Évaluer des parcours espagnols et portugais complets lorsque les impressions par pays le justifient. Des traductions revues, des URL stables et des hreflang réciproques feraient l’objet d’un lot distinct.

## Opportunités produit séparées

Marées ibériques ou amélioration des ports de référence, changement de modèle, nouvelles webcams et refonte du parcours interactif relèvent de travaux distincts. La cohérence du port de Boucau utilisé par le pilote Lacanau est à examiner comme sujet scientifique séparé. Le pilote conserve la mention du port de référence du calcul existant.
