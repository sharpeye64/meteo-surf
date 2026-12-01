# Audit SEO/GEO des bouées et pilote Anglet — 1er décembre 2026

## Ce qui a été vérifié

Les 22 fiches du sitemap ont répondu HTTP 200. Toutes ont une canonique vers elles-mêmes, une directive index/follow et aucun X-Robots-Tag restrictif observé. L’index /bouees/ les relie en HTML. robots.txt autorise l’exploration, et llms.txt renvoie vers l’index. L’indexation effective, le classement Google et les citations par les assistants restent à mesurer.

Les 22 réponses contiennent un titre, une description, un H1, des H2, l’instant du dernier relevé avec décalage, le résumé des mesures, le guide de lecture et la méthode. Toutes déclarent Organization, WebPage, BreadcrumbList et Dataset. Le texte et les tableaux sont dans la réponse HTML. JavaScript gère l’âge affiché et la carte, chargée à l’approche du viewport. Le HTML pèse 30 à 82 Ko avant compression, hors carte, polices et images. Aucun chiffre de terrain Core Web Vitals n’a été collecté.

Sources : [sitemap](https://houlalah.fr/sitemap.xml), [robots.txt](https://houlalah.fr/robots.txt), [index](https://houlalah.fr/bouees/), [llms.txt](https://houlalah.fr/llms.txt).

## Priorités

| Priorité | Constat et conséquence | Action |
|---|---|---|
| P1 | Le générateur peut annoncer « en direct » jusqu’à 6 h après le relevé lorsque la pastille suit un seuil plus strict. Une description avec une valeur météo peut aussi rester affichée après son actualité. | Anglet utilise un titre stable avec le code station et une description centrée sur le relevé daté. L’avertissement visible suit les états historiques de fraîcheur. |
| P1 | Les spots sont situés après historique et statistiques. Le format « x m » ressemble à une observation de la bouée. | Anglet donne accès directement à la section prévisions et identifie chaque valeur comme prévue. Les liens, distances et valeurs viennent de la sélection existante. |
| P1 | Les 22 tableaux extensibles répètent les lignes sans répéter les en-têtes. Les dates de ligne sont du texte. | Anglet ajoute des en-têtes à la seconde table et des éléments time avec les instants complets. |
| P2 | Dataset retire les décalages de la couverture, énumère des variables indépendamment des valeurs présentes et peut apparaître avec zéro ligne. dateModified reflète la régénération. | Anglet déclare le tableau disponible, ses bornes exactes, ses variables effectivement présentes et le lien station. Sans historique, le balisage Dataset est omis. Les autres schémas sont conservés. [Guide Google Dataset](https://developers.google.com/search/docs/appearance/structured-data/dataset) |
| P2 | « 48 h » peut être compris comme les 48 heures précédant la consultation, alors que certaines séries se terminent bien avant. Les variations de durée et les trous sont surtout lisibles dans les lignes. | Lot futur : afficher la plage réelle près du graphique et du tableau et distinguer graphique de mesures et comparaison modèle. Vérifier les cas sans historique, avec interruption et avec chevauchement de changement d’heure. |
| P2 | Faro n’avait aucun lien spot au passage. La liaison ne dépend pas que de la distance : présence d’une prévision à l’heure, rayon et contraintes de bouée abritée entrent en jeu. | Vérifier les métadonnées et le parcours de Faro. Évaluer les liens réciproques depuis quelques spots réellement associés, après revue de la PR #19. |
| P3 | Les éléments interactifs de la carte et les tableaux larges demandent un contrôle clavier et lecteur d’écran plus poussé. Les polices et la carte restent des dépendances externes. | Mesurer LCP, INP et CLS en production, mesurer la carte isolément, tester l’alternative HTML et les tableaux sur un vrai téléphone. |

La provenance CANDHIS des sept prioritaires est liée depuis chaque fiche. La [source d’Anglet](https://candhis.cerema.fr/_public_/campagne.php?Y2FtcD0wNjQwMg==) a répondu 200. Pour les autres réseaux, la source est citée dans le texte sans lien station dans la majorité des cas. Vérifier un lien officiel pérenne par réseau avant de l’ajouter. Les règles de recherche générative de Google privilégient le contenu utile et le SEO technique existant. [Guide Google](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

## Intention et concurrence

Les intentions prioritaires sont le dernier relevé de houle, sa période et sa direction, l’historique, le code CANDHIS et les conditions du spot. Les synonymes bouée, houlographe, mesure de houle et relevé trouvent leur place dans le titre, le résumé et les sections existantes. Les noms usuels et codes officiels sont à vérifier auprès des sources avant d’ajouter des variantes. Les données Search Console sont celles communiquées par le porteur, sans export par URL et requête.

| Requête explorée | Résultats observés |
|---|---|
| Bouée Anglet | [La Bouée](https://www.labouee.app/fr/bouees/spots/anglet) propose un parcours par spot avec comparaison de bouées. [Allosurf](https://www.allosurf.net/meteo/live/anglet-bouee-fr-06402.html) identifie directement la station. |
| Bouée Cap Ferret | [La Bouée](https://labouee.app/fr/buoy/cap-ferret) associe nom et code. [Barrelsurfing](https://barrelsurfing.com/bouee-cap-ferret/) cible aussi la température de l’eau. |
| Les Pierres Noires | [Allosurf](https://www.allosurf.net/meteo/live/les-pierres-noires-bouee-fr-02911.html) et [Surf Report](https://www.surf-report.com/bouees/les-pierres-noires-02911-houle-temps-reel.html) ciblent station, code et houle. |
| Bouée Belle-Île | [La Bouée](https://www.labouee.app/fr/buoy/belle-ile) et [Mon Bosco](https://monbosco.fr/securite/bouees/candhis-05602-belle-ile) proposent des fiches dédiées, avec angle houle ou état de mer. |
| Bouée Saint-Jean-de-Luz | [La Bouée](https://www.labouee.app/fr/buoy/saint-jean-de-luz) cible la station par son code. |
| Plateau du Four et Île de Batz | [Index Allosurf](https://www.allosurf.net/meteo/live/bouees-ancrees.html) référence les deux. [Quiver](https://www.quiversurf.app/buoys/fr) liste le Plateau du Four et affiche explicitement l’état de fraîcheur. |

Recherche web ponctuelle, sans position chiffrée, personnalisation Google ni mesure d’audience concurrentielle. Les écarts de libellé et de code rencontrés dans les annuaires ne constituent pas une preuve d’erreur dans Houlalah.

## Extension après validation

1. Soumettre Anglet à René. Vérifier le HTML sans JavaScript, l’accès clavier aux raccourcis et à l’historique, et la distinction entre la mesure et la prévision.
2. Après publication autorisée du pilote, relever impressions, clics et CTR dans Search Console pour l’URL et ses groupes de requêtes. Suivre sur une fenêtre d’au moins 28 jours et documenter les variations de fraîcheur et de demande. Utiliser les six autres prioritaires comme points de comparaison, avec prudence.
3. Extraire les options de présentation du pilote en paramètres communs, puis valider les six autres prioritaires. Contrôler notamment le cas abrité de Saint-Jean-de-Luz, les trous du Plateau du Four et les interruptions de Belle-Île.
4. Étendre par réseau, avec des relevés frais, anciens, manquants et des heures de Lisbonne. Pour chaque lot, vérifier canoniques, sitemap, présence de temps avec décalage et adéquation entre Dataset et les lignes publiées.
5. Pour le suivi GEO, conserver le protocole de [GEO.md](GEO.md). Mesurer les citations de la page et la qualité des réponses sur la date, la source et la différence bouée/spot.


## Inventaire de production

Les sept premières lignes sont prioritaires. « Alerte » signifie que le HTML affichait un avertissement de relevé ancien lors du passage. Les lignes incluent les relevés des deux tables, avec le même relevé compté une seule fois.

| Fiche | Relevé ISO avec décalage | Lignes | Spots | Alerte | HTML (Ko) |
|---|---|---:|---:|---|---:|
| [cap-ferret](https://houlalah.fr/bouees/cap-ferret/) | 2026-12-01T13:30+01:00 | 49 | 8 | — | 59.2 |
| [anglet](https://houlalah.fr/bouees/anglet/) | 2026-12-01T13:30+01:00 | 49 | 8 | — | 58.1 |
| [saint-jean-de-luz](https://houlalah.fr/bouees/saint-jean-de-luz/) | 2026-12-01T13:30+01:00 | 49 | 1 | — | 57.2 |
| [plateau-du-four](https://houlalah.fr/bouees/plateau-du-four/) | 2026-11-30T17:00+01:00 | 28 | 8 | oui | 44.6 |
| [les-pierres-noires](https://houlalah.fr/bouees/les-pierres-noires/) | 2026-12-01T13:30+01:00 | 49 | 8 | — | 59.3 |
| [ile-de-batz](https://houlalah.fr/bouees/ile-de-batz/) | 2026-12-01T13:30+01:00 | 49 | 8 | — | 58.6 |
| [belle-ile](https://houlalah.fr/bouees/belle-ile/) | 2026-11-30T08:00+01:00 | 49 | 8 | oui | 58.0 |
| [bilbao-vizcaya](https://houlalah.fr/bouees/bilbao-vizcaya/) | 2026-12-01T11:00+01:00 | 49 | 8 | — | 59.6 |
| [donostia](https://houlalah.fr/bouees/donostia/) | 2026-12-01T12:00+01:00 | 49 | 8 | — | 59.6 |
| [bilbao-cote](https://houlalah.fr/bouees/bilbao-cote/) | 2026-12-01T11:00+01:00 | 49 | 8 | — | 58.8 |
| [pasaia-cote](https://houlalah.fr/bouees/pasaia-cote/) | 2026-12-01T11:00+01:00 | 49 | 8 | — | 58.8 |
| [gijon](https://houlalah.fr/bouees/gijon/) | 2026-12-01T11:00+01:00 | 45 | 3 | — | 55.2 |
| [cabo-penas](https://houlalah.fr/bouees/cabo-penas/) | 2026-12-01T12:00+01:00 | 49 | 3 | — | 57.7 |
| [estaca-de-bares](https://houlalah.fr/bouees/estaca-de-bares/) | 2026-12-01T12:00+01:00 | 48 | 1 | — | 57.1 |
| [a-coruna](https://houlalah.fr/bouees/a-coruna/) | 2026-12-01T11:00+01:00 | 49 | 6 | — | 58.4 |
| [cabo-vilano-sisargas](https://houlalah.fr/bouees/cabo-vilano-sisargas/) | 2026-12-01T12:00+01:00 | 49 | 4 | — | 58.4 |
| [leixoes](https://houlalah.fr/bouees/leixoes/) | 2026-12-01T07:56+00:00 | 94 | 6 | — | 82.3 |
| [nazare-large](https://houlalah.fr/bouees/nazare-large/) | 2026-12-01T11:00+00:00 | 49 | 6 | — | 58.9 |
| [sines](https://houlalah.fr/bouees/sines/) | 2026-12-01T09:26+00:00 | 97 | 3 | — | 82.5 |
| [faro](https://houlalah.fr/bouees/faro/) | 2026-12-01T09:26+00:00 | 95 | 0 | — | 78.4 |
| [cabo-silleiro](https://houlalah.fr/bouees/cabo-silleiro/) | 2026-11-21T12:00+01:00 | 0 | 5 | oui | 30.1 |
| [gascogne](https://houlalah.fr/bouees/gascogne/) | 2026-12-01T13:00+01:00 | 47 | 8 | — | 38.3 |

### Métadonnées vérifiées sur les sept fiches prioritaires

- **cap-ferret** — title « Bouée houlographe Cap Ferret : houle en direct | Houlalah », H1 « Bouée houlographe du Cap Ferret ». Description « Houle mesurée par la bouée houlographe Cap Ferret : 2,3 m, période 12 s, direction ONO, eau 15,7 °C. Historique et spots voisins. ».
- **anglet** — title « Bouée houlographe Anglet : houle en direct | Houlalah », H1 « Bouée houlographe d'Anglet ». Description « Houle mesurée par la bouée houlographe Anglet : 2,1 m, période 12 s, direction ONO, eau 14,1 °C. Historique et spots voisins. ».
- **saint-jean-de-luz** — title « Bouée houlographe Saint-Jean-de-Luz : houle en direct », H1 « Bouée houlographe de Saint-Jean-de-Luz ». Description « Houle mesurée par la bouée houlographe Saint-Jean-de-Luz : 1,8 m, période 12 s, direction NO, eau 14,9 °C. Historique et spots voisins. ».
- **plateau-du-four** — title « Bouée houlographe Plateau du Four : dernières mesures », H1 « Bouée houlographe du Plateau du Four ». Description « Dernières mesures de la bouée houlographe Plateau du Four, le 30/11 à 17 h : 1,2 m, période 6 s. Historique et bouées voisines à jour. ».
- **les-pierres-noires** — title « Bouée houlographe Les Pierres Noires : houle en direct », H1 « Bouée houlographe des Pierres Noires ». Description « Houle mesurée par la bouée houlographe Les Pierres Noires : 3,3 m, période 10 s, direction O, eau 13,3 °C. Historique et spots voisins. ».
- **ile-de-batz** — title « Bouée houlographe Île de Batz : houle en direct | Houlalah », H1 « Bouée houlographe de l'Île de Batz ». Description « Houle mesurée par la bouée houlographe Île de Batz : 1,6 m, période 10 s, direction ONO, eau 13,1 °C. Historique et spots voisins. ».
- **belle-ile** — title « Bouée houlographe Belle-Île : dernières mesures | Houlalah », H1 « Bouée houlographe de Belle-Île ». Description « Dernières mesures de la bouée houlographe Belle-Île, le 30/11 à 8 h : 2,0 m, période 9 s, direction ONO, eau 13,6 °C. Historique et bouées voisines à jour. ».

## Vérifications du pilote

Les rendus ont été comparés sur un même instantané de production. Les 21 autres fiches sont identiques octet pour octet. Anglet a été vérifiée avec un relevé de 0, 1, 3 et 49 heures et sans historique. Le pilote ne modifie que le rendu statique de la fiche.

Chromium, 1440 × 1000 et émulation iPhone (390 px) : carte chargée, aucun débordement horizontal de la page, raccourcis opérationnels et deuxième tableau ouvrable au clavier. Sur un seul passage HTTP hors navigateur, le premier octet d’Anglet est arrivé en 98 ms et la réponse HTML pesait 58,1 Ko. Ce point de mesure ne permet pas de déduire les performances mobiles en production.
## Relecture du pilote Anglet — deuxième passage

- Le titre reprend le nom usuel, le code CANDHIS et les trois usages. Le H1 conserve le terme « houlographe ». Le suffixe de marque faisait dépasser la limite de longueur contrôlée par le projet. La marque reste dans les métadonnées du site.
- La plage indique les bornes des agrégats horaires réellement affichés. L’axe suit les instants absolus, y compris au changement d’heure. Chaque série laisse une coupure lorsqu’une heure ou une valeur manque. Les points isolés restent visibles. L’agrégation ne permet pas de détecter un relevé de 30 minutes manquant dans une heure représentée.
- La liste des spots indique l’heure de validité et la génération du fichier. Passée l’heure de validité, le créneau est signalé comme passé et les liens restent disponibles. La date de génération du fichier ne prouve pas l’âge de chaque modèle sous-jacent. La carte ne répète plus les hauteurs de ce créneau.
- La pastille et l’avertissement du dernier relevé suivent les seuils CANDHIS à l’ouverture puis pendant la consultation, au retour de veille et au retour sur l’onglet. La mesure affichée reste celle du document reçu.
- Le graphique identifie la comparaison disponible et sa limite géographique. Pour démontrer la qualité des prévisions, commencer par comparer des prévisions **archivées avant le relevé**, au point de la bouée, à échéance et instant comparables. Attendre une couverture suffisante et publier le nombre de paires, l’échéance et l’erreur absolue avant d’en tirer une conclusion. La comparaison au spot voisin reste contextuelle.

Pour favoriser le retour, privilégier la date du relevé et le lien direct vers le spot dans le haut de page. Évaluer ensuite un raccourci discret vers la bouée depuis la fiche spot choisie, puis un favori conservé localement si les visites répétées le justifient. Mesurer les retours sur la fiche et les accès aux prévisions avant d’ajouter des fonctions.
## Généralisation aux 22 fiches après validation d’Anglet

| Modification | Intérêt SEO/GEO |
|---|---|
| Titres et descriptions stables, nom et code officiel CANDHIS lorsqu’il est disponible | Couvre les recherches par station et par identifiant. Le résumé du résultat reste exact quand le relevé vieillit. |
| Plage historique, unités, décalages et provenance présents dans le HTML | Permet aux moteurs et aux assistants de citer une observation datée et de distinguer mesure, historique et lacune. Les agrégats CANDHIS restent horaires. La série native des stations Copernicus à pas de 30 minutes est conservée. |
| Liens statiques vers spots, guides et bouées alternatives datées | Relie les intentions « relevé », « comprendre » et « prévision spot » et offre un chemin lorsque le dernier relevé est ancien. Les associations existantes des bouées abritées restent prioritaires. |
| Dataset limité aux variables effectivement affichées, dates ISO complètes, source et licence existantes | Évite d’annoncer un historique absent ou des variables absentes. Une fiche sans série conserve sa page canonique et son dernier relevé disponible. |
| Neutralisation des valeurs de la carte au terme du créneau | Empêche que le rendu interprété comme actuel mélange un relevé de bouée et une prévision expirée. Les liens sont toujours utilisables. Il s’agit d’une correction de la présentation des données. |

Aucun changement des routes, du sitemap, des calculs de prévisions, des sources ou de la sélection géographique. Voir le [protocole Search Console et l’analyse des opportunités](suivi-seo-bouees-j7-j14-j28.md) pour le suivi et les idées produit séparées.
