# Audit et stratégie SEO/GEO des régions et destinations

L’audit ci-dessous documente le lot régional initial. Après sa validation, la PR #33 ajoute les [trois destinations pilotes et leur suivi dédié](seo-destinations-pilotes.md).

## Périmètre et état vérifié

Relevé du HTML public des douze URL /meteo-surf-…/ du sitemap, le 1er décembre 2026. Aucune page ville n’est présente dans le sitemap. Les index des spots et des bouées, les fiches et les guides sont les autres destinations utiles, déjà couverts par les audits précédents. Cet audit réutilise la [stratégie des spots](strategie-seo-spots.md) et le [suivi des bouées](suivi-seo-bouees-j7-j14-j28.md) sans refaire leur inventaire.

Les douze URL répondent HTTP 200, ont un H1 chacune, déclarent leur propre canonique et sont en index/follow sans X-Robots-Tag restrictif observé. Chacune expose deux tableaux sans JavaScript, des liens vers les onze autres zones, et des objets Organization, CollectionPage et BreadcrumbList. Les noms de spots du catalogue sont bien présents sur l’instantané. Aucun lien vers un guide de contenu n’est présent dans le corps régional, en dehors du lien générique du pied de page. Les 20 liens vers les relevés de bouées sont répartis sur dix régions. Le HTML initial pèse entre 13,8 et 16,9 Ko. Ce contrôle technique n’établit ni l’indexation effective ni les positions.

| Région | Spots | Liens bouées avant | Intention et lacune constatée |
|---|---:|---:|---|
| Gironde | 7 | 1 | Prévision départementale couverte. Comparaison non regroupée et date d’édition ambiguë. |
| Landes | 25 | 4 | Prévision départementale couverte. Comparaison Hossegor noyée dans le tableau. |
| Pays basque | 26 | 4 | Côte française couverte. Anglet et Biarritz dispersés, et périmètre transfrontalier ambigu. |
| Charentes | 16 | 0 | Conditions régionales couvertes. Le lien vers une observation n’est pas garanti. |
| Vendée | 13 | 0 | Conditions régionales couvertes. Le lien vers une observation n’est pas garanti. |
| Bretagne Sud | 26 | 2 | Couverture sud seulement. Pas de vue comparant les deux secteurs de Bretagne. |
| Bretagne Nord | 28 | 2 | Couverture nord seulement. Même lacune sur « surf Bretagne » sans secteur. |
| Espagne du Nord | 26 | 2 | Vue du catalogue nord-espagnol, sans véritable synthèse par pays ni localisation espagnole. |
| Galice | 12 | 2 | Vue régionale générique, à distinguer de l’Espagne du Nord par son périmètre. |
| Portugal Nord | 8 | 1 | Comparaison au nord, sans synthèse à l’échelle du pays. |
| Portugal Centre | 10 | 1 | Peniche et ses plages ne formaient pas un groupe lisible. |
| Portugal Sud | 17 | 1 | Ericeira et ses spots voisins ne formaient pas un groupe lisible. Le libellé est un secteur du catalogue. |

L’ancien « Aujourd’hui » agrège la première ligne de chaque spot sans recaler la date. Un spot dont la première ligne est demain peut donc entrer dans le calcul du jour. Le « Mis à jour » correspond à l’heure du rendu en France, même au Portugal. Les relevés des bouées sont présentés avec leur hauteur et distance, sans date visible ni période. Les métadonnées promettent des marées, y compris dans les zones ibériques, alors que le comparatif régional n’en affiche pas. Le profil de zone emploie parfois une direction de houle générique que le tableau ne démontre pas.

Sources : [sitemap de production](https://houlalah.fr/sitemap.xml), [Pays basque](https://houlalah.fr/meteo-surf-pays-basque/), [Landes](https://houlalah.fr/meteo-surf-landes/), [Portugal Centre](https://houlalah.fr/meteo-surf-portugal-centre/). L’inventaire par URL est joint dans les livrables Codex.

## Concurrence et différenciation

Recherche web exploratoire sur les requêtes demandées et leurs variantes locales. L’export Search Console d’origine par URL et requête n’était pas accessible. Les résultats ci-dessous montrent des destinations et formats observés. Ils ne constituent ni un relevé de positions Google ni une mesure de trafic.

| Intention | Concurrent observé | Ce que Houlalah peut mieux expliciter |
|---|---|---|
| Anglet | Conditions Surf emploie une destination Anglet avec Les Cavaliers et la Chambre d’Amour. Swelly situe Anglet dans son répertoire Pays basque. [Conditions Surf](https://conditionssurf.fr/spots/anglet) · [Swelly](https://www.swelly-surf.com/surf-report/pays-basque/anglet) | Comparer les neuf spots du catalogue à une même date, et identifier le relevé voisin par sa source et son instant. |
| Biarritz | Surfline a une page guide de destination. Duckrew cible aussi la plage individuelle. [Guide Surfline](https://www.surfline.com/travel/france/nouvelle-aquitaine/pyr-n-es-atlantiques/biarritz-surfing-and-beaches/3032797) · [Duckrew Grande Plage](https://duckrew.com/conditions/biarritz-grande-plage) | Rendre le catalogue de quatre spots directement comparable, en laissant les détails locaux aux fiches. |
| Hossegor | Swelly a une page de commune et des fiches de plages. Surfline sépare aussi la carte de Soorts-Hossegor du guide de La Gravière. [Swelly](https://www.swelly-surf.com/surf-report/landes/soorts-hossegor) · [Surfline](https://www.surfline.com/surf-reports-forecasts-cams/france/nouvelle-aquitaine/landes/soorts-hossegor/2974235) | Offrir la comparaison des cinq spots via la région et vérifier les intentions communes avant de créer une autre route. |
| Landes, Gironde, Pays basque | Duckrew emploie un niveau zone menant aux spots. Surfline présente des cartes départementales et Yosurf une liste régionale. [Duckrew Landes](https://duckrew.com/conditions/zone/landes) · [Duckrew Gironde](https://duckrew.com/conditions/zone/gironde) · [Yosurf Pays basque](https://yosurf.app/fr/region/pays-basque) | Les regroupements HTML et le nombre de spots renseignés rendent la synthèse exploitable même si certains manquent. |
| Bretagne | Prévision Surf propose un découpage sud et Surfline une carte du Finistère. [Prévision Surf](https://www.prevision.surf/fr/bretagne-sud/) · [Surfline Finistère](https://www.surfline.com/surf-reports-forecasts-cams/france/brittany/finist-re/3018471) | Expliquer les périmètres et relier les deux pages existantes. |
| Peniche | friend.surf et WeWave agrègent plusieurs spots dans une page destination, dont Baleal et Supertubos. [friend.surf](https://friend.surf/pt/spots/peniche/) · [WeWave](https://wewave.surf/pt/regions/peniche) | Comparer les spots vérifiés du catalogue en heure de Lisbonne. La fiche reste francophone. |
| Ericeira | Frontside distingue une synthèse locale par journée et ses fiches spots. [Frontside](https://frontside.live/pt/surf/ericeira/today) · [Ribeira d’Ilhas](https://frontside.live/spots/ribeira-dilhas) | Rendre les spots de la réserve présents dans le catalogue trouvables depuis la région, sans revendiquer une couverture exhaustive. |

La différenciation retenue est une comparaison datée de plusieurs spots, avec couverture explicite, source d’édition et observations horodatées dans un bloc distinct. Les chiffres similaires entre spots restent visibles. Leur similitude ne justifie pas une modification des données ou des canoniques.

## Architecture cible et matrice des opportunités

- **Région** : destination de comparaison à une date commune. Regroupe les spots par commune ou secteur, explique son périmètre et renvoie vers l’analyse de détail.
- **Ville** : envisagée seulement si plusieurs spots distincts et une demande récurrente sont confirmés, et si un contenu utile propre à la destination ne tient pas correctement dans le regroupement régional. Une ancre facilite la navigation, sans constituer une URL indexable autonome.
- **Spot** : conditions d’un lieu nommé, marées indicatives si calculées et repères locaux vérifiés. **Bouée** : mesure datée au point de la station. **Guide** : interprétation des données. Les liens région → spot, région → bouée et région → guide sont HTML. Les liens existants des fiches vers les régions restent en place.

| Priorité | Hypothèse | Vérifié / incertitude | Décision |
|---|---|---|---|
| P1 | Météo surf Anglet | 9 spots, 2 séries marines distinctes sur l’instantané. Demande à mesurer. | Ancre Anglet au Pays basque. Candidat ville le plus fourni à réévaluer. |
| P1 | Surf Biarritz | 4 spots, 2 séries. Intention de découverte également présente. | Ancre Biarritz au Pays basque. Pas de page distincte sans valeur éditoriale supplémentaire. |
| P1 | Prévisions surf Hossegor | 5 spots, 2 séries. Le nom de la commune coexiste avec des requêtes plage. | Ancre Hossegor dans les Landes. Tester la répartition des requêtes. |
| P1 | Landes, Gironde et Pays basque | 3 routes et une couverture multi-spots existantes. Leurs positions sont inconnues. | Corriger portée, dates et observations sur les routes existantes. |
| P2 | Surf Bretagne | 54 spots sur deux pages. Aucune vue globale dédiée actuellement. | Liens croisés, examiner les requêtes non qualifiées avant d’envisager une vue Bretagne. |
| P2 | Surf Peniche | Trois fiches vérifiables dans la zone, besoins locaux en portugais à qualifier. | Groupe Peniche et Baleal. |
| P2 | Surf Ericeira | Trois spots du catalogue vérifiés dans la réserve. Couverture partielle. | Groupe Secteur d’Ericeira. |
| P3 | Autres communes et zones | Maillage et données disponibles, demande non mesurée. | Gabarit commun et conservation des routes, sans créations à grande échelle. |

La série marine distincte est comptée sur les instants, hauteurs, périodes et directions publiés du même instantané. Le chiffre ne mesure pas la qualité du surf ni la concurrence SEO. Pour décider d’une page ville, croiser les requêtes exactes avec les URL qui alternent en Search Console et analyser le manque documenté de la région. Éviter de donner aux deux routes le même titre et la même intention.

Sources géographiques : [plan des plages d’Anglet](https://carte.anglet.fr/poi/17580/details), [plages de Biarritz](https://www.biarritz.fr/cadre-de-vie-bizi-ingurunea/plages), [plages d’Hossegor](https://www.hossegor.fr/mon-sejour/les-incontournables/les-plages), [Baleal](https://www.visitportugal.com/pt-pt/content/praia-do-baleal-peniche), [Molhe Leste](https://rmsl.apambiente.pt/content/molhe-leste), [Medão–Supertubos](https://apambiente.pt/sites/default/files/_SNIAMB_A_APA/Comunicacao/Epoca_balnear/PerfisAB/ARH_TejoOeste/PerfisAguasBalneares/PENICHE/MedaoSupertubos_PTCF2K.pdf), [Réserve d’Ericeira, Mafra](https://www.cm-mafra.pt/pages/902).

## Implémentation et non-régression

Les douze pages conservent leurs URL canoniques et leurs styles généraux. Le tableau compare une même date locale, rend explicites les absences et garde un lien pour chaque spot. La synthèse des prochains jours annonce le nombre de points disponibles. Les heures de génération et de collecte s’affichent quand elles sont connues. Les bouées voisines restent des mesures distinctes datées, avec période et source. La mention des marées cesse dans les métadonnées régionales. CollectionPage et BreadcrumbList sont conservés et l’ItemList décrit l’ordre réellement affiché, sans promesse de résultat enrichi.

Sur un même instantané public, les douze canoniques, les 214 liens de détail, les destinations internes et les ancres de secteur ont été vérifiés. Le rendu HTML sans JavaScript passe en largeur 1 440 et 390 px, y compris le raccourci Anglet. Les tests hors ligne vérifient les douze sorties et le cas d’un spot portugais dont seule la ligne du lendemain est disponible.

## Suivi Search Console

- **Avant J0** : exporter Pages et Requêtes de type Web sur deux fenêtres de 28 jours complets. Fixer la liste des douze canoniques, sauvegarder les variantes ville/zone/spot, et segmenter France/Espagne/Portugal ainsi que mobile. J0 est la mise en ligne autorisée, à consigner avec le commit.
- **J+7** : contrôler sitemap, HTTP, canoniques retenues, HTML, ancres et dates. Inspecter Pays basque, Landes, Gironde et les deux régions portugaises ayant un secteur ajouté. Relever les exclusions et la dernière exploration.
- **J+14** : comparer impressions, clics et CTR des requêtes ville/zone à une fenêtre antérieure de même durée et de mêmes jours de semaine. Relever les paires région/spot qui alternent pour Anglet, Biarritz et Hossegor. Les ancres ne sont pas un périmètre de suivi distinct dans Search Console.
- **J+28** : comparer aux 28 jours de référence. Distinguer clics, impressions et CTR et documenter les faibles volumes, retards de données, événements de houle, vacances et autres mises en ligne. Rejouer les requêtes GEO de façon constante et relever URL citée, date et confusion éventuelle entre mesure et prévision.
