# Audit des prévisions au point des bouées

**Résultat du 2 décembre 2026.** Les trois archives permettent de mesurer des écarts de hauteur significative Hs à des bouées. Les anciens formats donnent jusqu’à 23 dates UTC par échéance dans les comparaisons communes à Gascogne. L’archive v2 couvre moins de cinq jours et permet un premier test apparié du mélange et de la correction, dont l’effet varie selon le point et l’échéance. Cet échantillon ne mesure pas la qualité au déferlement ni celle des prévisions affichées à chaque spot.

Les données sont figées au commit [`7e9e7184e87cb3979105a1ae3e1824c141c3a4f5` de history](https://github.com/sharpeye64/meteo-surf/tree/7e9e7184e87cb3979105a1ae3e1824c141c3a4f5), horodaté le 2 décembre à **09:12:59 UTC**. L’[extrait généré](forecast-accuracy-summary.json) fournit les empreintes des dix fichiers Git, l’inventaire par station et les résultats retenus dans les tableaux. Le script produit le JSON complet à la demande. Toutes les dates ci-dessous sont en UTC, sauf mention.

[Exploitation hebdomadaire](forecast-observatory.md) · [Protocole prospectif J+30/J+60/J+90](forecast-observatory-protocol.md) · [Diagnostic des 303 heures manquantes d’Anglet](forecast-anglet-gaps.md)

## Profondeur et qualité

| Archive | Premier → dernier passage nominal | Lignes / passages distincts | Ce qu’on peut comparer |
|---|---|---:|---|
| `runs/` | 8 nov. 10 h → 2 déc. 9 h | 339 / 175 | Hs à Gascogne, quatre modèles fournis par Open-Meteo stockés séparément. 164 doublons d’heure, dont 36 lignes différentes du premier passage conservé. Aucun mélange historique mesuré à partir de ces seules lignes. |
| `coast_runs/` | 9 nov. 11 h → 2 déc. 9 h | 299 / 162 | Hs best match par bouée et par échéance. 137 doublons d’heure, dont 17 lignes différentes du premier passage. Hs, période et direction sont présents dans 2 767 séries chacune, au sens station × passage, avant filtre de comparabilité des variables. |
| `buoy_runs/` v2 | 27 nov. 18 h → 2 déc. 9 h | 34 / 34 | 22 points, quatre modèles fournis par Open-Meteo, repli best match, MARC selon le point, mélange brut et corrigé. Une même version de mélange sur tous les passages. Quatre créneaux manquent parmi les 38 attendus à pas de trois heures entre ces deux bornes. |
| `obs/` et `coast_obs/` | 6 nov. 1 h → 2 déc. 9 h pour l’ensemble | 9 807 valeurs Hs sur 22 stations | Observations horaires. Gascogne Hs seule dans ce jeu. Les autres stations ont de la période, direction, Hmax et température selon les fiches et les sources. Ces champs n’ont pas tous de prévision correspondante. |

L’inventaire ne relève aucune hauteur négative, nulle ou non finie, aucune paire archivée Hmax < Hs, ni conflit de clé physique entre fichiers. Il peut seulement contrôler les valeurs conservées. Les documents de source et les producteurs appliquent déjà des contrôles et les données CANDHIS temps réel peuvent être non validées. Une observation historique peut être réécrite à l’heure par la collecte suivante. Le nombre de mesures brutes retenues dans chaque heure, le drapeau de qualité par variable, la source exacte en cas de repli et l’heure de première disponibilité de ces mesures ne sont pas conservés dans le fichier final. [Sources du projet](DATA_SOURCES.md) · [Cerema CANDHIS](https://candhis.cerema.fr/doc/01_UtilisationFR.pdf)

| Station | Hs présentes / heures dans sa propre plage | Lecture |
|---|---:|---|
| Gascogne | 593 / 632 | 39 heures absentes. Aucune période utilisable archivée dans `obs/`. |
| Cap Ferret | 599 / 599 | Série régulière sur sa plage, avec une dernière heure potentiellement incomplète à la coupure. |
| Anglet | 296 / 599 | 303 heures absentes. Direction présente sur 260 heures. La couverture change selon la fenêtre choisie. |
| Bilbao-Vizcaya | 593 / 597 | Quatre heures internes absentes. |
| Leixões | 435 / 445 | Dix heures internes absentes. Clés historiques interprétées en heure de Paris comme celles des autres bouées. |
| Belle-Île et Cabo Silleiro | 396 / 396 et 185 / 185 | Séries continues sur leur plage propre, mais leurs derniers relevés précèdent la coupure de 50 h et 262 h environ. Cabo Silleiro n’a aucune paire de la v2 sur cette coupe. |

## Appariement et faisabilité

1. **Espace.** La jointure utilise l’identifiant exact, par exemple `06402` pour Anglet et `6200024` pour Bilbao-Vizcaya. Elle n’utilise ni la bouée voisine ni les coordonnées d’un spot. Les 22 couples latitude/longitude v2 sont stables et concordent avec le référentiel du code de `main`. Les fichiers d’observations et les anciennes prévisions n’archivent pas les coordonnées de chaque point ou mesure. L’association spatiale v1 s’appuie donc sur le producteur et l’identifiant historique. Le point demandé à Open-Meteo ne garantit pas la coordonnée ou la profondeur de la maille marine réellement servie. MARC conserve sa maille. Les 170 combinaisons station × passage MARC passent le contrôle indépendant de distance à la bouée, pour Cap Ferret (1,8 km), Anglet (0,5), Saint-Jean-de-Luz (0,9), Donostia (0,9) et Pasaia (0,5).
2. **Temps.** La cible est `issued + horizon`, avec des horizons nominaux fixes de 3, 6, 12, 24, 48, 72 et 96 h. En v2, la valeur est lue à `t0 + index × 1 h` en UTC. Les mêmes heures physiques sont rapprochées quelle que soit la zone affichée. Les heures naïves de l’archive historique sont interprétées en Europe/Paris, même au Portugal. Les heures ambiguës ou inexistantes et les traversées d’un changement d’heure sur l’axe v1 sont écartées. La coupure exclut aussi l’heure d’observation encore en cours. Les moyennes horaires du Cerema et de Gascogne, ou les clés tronquées à l’heure pour d’autres stations, ne deviennent pas des mesures instantanées précises. Aucun décalage d’une heure n’est sélectionné en fonction des scores. [Contrat horaire](heures.md)
3. **Antériorité.** L’audit garde la première ligne par passage, vérifie quand cette ligne exacte apparaît dans l’historique Git, puis exige une cible postérieure à ce commit. L’instant de commit est un témoin conservateur de l’enregistrement, pas l’horodatage indépendant du flux météo ou de la publication web. En v2, les données des modèles utilisées ont une collecte déclarée au plus tard au commit. L’enregistrement v2 est décalé de 10 à 59 minutes par rapport à l’heure nominale. Le best match n’a pas de cycle unique et MARC ne conserve pas de cycle natif. Un cycle natif est seulement inféré sur 8/34 passages MFWAM, 10/34 EWAM, 9/34 ECMWF et 16/34 GFS. Certains cycles ou objets en cache sont répétés. On peut mesurer par heure nominale du passage Houlalah. L’archive ne suffit pas à comparer équitablement les modèles sur l’ensemble de la fenêtre par échéance native de leur cycle. [Contrat de l’archive v2](archive-modeles.md) · [Métadonnées Open-Meteo](https://open-meteo.com/en/docs/model-updates)
4. **Variables.** Hs est la grandeur partagée, en mètres, avec les limites d’échantillonnage et de définition de la source. `coast_runs.tp` contient `wave_period` d’Open-Meteo. Le nom de la clé ne transforme pas cette période en Tp mesurée. La direction prévue est une direction moyenne de provenance, alors que l’archive des mesures peut contenir différents descripteurs de direction sous une même clé. Pour la période et la direction, le JSON compte les coïncidences numériques selon station et échéance, sans mesurer d’erreur. À +24 h à Anglet, elles sont 60 pour la période et 58 pour la direction. Des scores exigent des définitions, secteurs et conventions identiques, puis des différences circulaires pour la direction. Hmax et température sont observées par endroits sans série de prévision comparable dans cette archive. Vent, marée et hauteur au déferlement sortent de ce jeu d’appariement. [Définitions Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api)

## Résultats descriptifs pour Hs

Erreur signée = prévision moins mesure. MAE = moyenne des valeurs absolues, RMSE = racine de la moyenne des carrés, biais = moyenne signée. Les tableaux arrondissent au millimètre pour permettre la vérification arithmétique, sans revendiquer une précision instrumentale millimétrique. Le script indique le nombre de cibles distinctes et les dates UTC. Les métriques restent vides sous 12 paires ou trois dates, un seuil de présentation exploratoire. La **couverture** est le nombre de paires divisé par les cibles admissibles du groupe station × horizon, après fermeture de l’heure visée, antériorité et contrôle d’axe, en incluant les séries ou observations manquantes. Dans le format côtier v1, le dénominateur est conditionné à la présence de la station dans le passage, car l’archive historique n’enregistre pas systématiquement toutes les bouées. Le JSON donne aussi les nombres de prévisions disponibles et d’observations présentes. [METplus, définitions](https://dtcenter.org/book/export/html/1595)

### Modèles anciens et best match

À Gascogne à +24 h, les quatre modèles sont confrontés aux **mêmes 156 paires** sur **23 dates UTC**, soit **156/166 (94,0 %)**. Le même groupe commun compte 152/161 paires à +48 h et 39/153 à +72 h. À +96 h, aucun groupe à quatre ne subsiste. Les métriques individuelles restent disponibles si le seuil est franchi, mais leurs effectifs peuvent différer.

| Gascogne, +24 h · `runs/` | MAE (m) | RMSE (m) | Biais (m) |
|---|---:|---:|---:|
| MFWAM | 0,303 | 0,399 | +0,145 |
| EWAM | 0,316 | 0,422 | −0,095 |
| ECMWF | 0,317 | 0,395 | +0,196 |
| GFS | 0,305 | 0,400 | +0,059 |

| Best match, +24 h · `coast_runs/` | N / admissibles | Dates | MAE (m) | RMSE (m) | Biais (m) |
|---|---:|---:|---:|---:|---:|
| Cap Ferret | 139/139 | 22 | 0,339 | 0,418 | +0,309 |
| Anglet | 60/118 | 11 | 0,172 | 0,206 | +0,061 |
| Bilbao-Vizcaya | 151/151 | 22 | 0,324 | 0,438 | −0,236 |
| Leixões | 120/121 | 15 | 0,325 | 0,410 | −0,297 |

Les périodes et conditions échantillonnées diffèrent entre stations. La MAE plus petite à Anglet ne démontre pas une meilleure prévision dans des conditions identiques. Les modèles disponibles à Gascogne ont des erreurs et des biais qui diffèrent selon l’horizon et la métrique. Les résultats d’un mois ne constituent pas un classement général.

### Mélange v2 et correction

À Gascogne +24 h, le mélange brut et les quatre modèles fournis par Open-Meteo partagent 25/25 paires sur quatre dates. Le mélange donne MAE **0,240 m**, RMSE **0,311 m** et biais **−0,140 m**. La MAE des modèles individuels va de **0,220 à 0,263 m** sur ces mêmes paires. À Anglet +24 h, GFS n’a aucune valeur exploitable. Le mélange brut (0,182 m de MAE) et le best match (0,181 m) restent comparables sur leurs 25 paires communes. La v2 ne donne que quatre cibles +96 h arrivées à maturité dans l’ensemble et au plus quatre paires par station. Aucun score n’y est calculé. Le JSON distingue échantillon propre, intersection des quatre modèles fournis par Open-Meteo et comparaisons deux à deux sur paires communes.

La correction est évaluée sur les seules paires communes où son facteur diffère de 1. Le brut et le corrigé proviennent du même calcul archivé au point de la bouée. Une vérification au centimètre tient compte de l’arrondi séparé des séries. L’archive déclare un ratio appliqué dans 34 passages. Le test conservateur exige que l’heure de la mesure de Gascogne utilisée soit fermée avant le commit et que cette mesure soit antérieure à la cible. Il écarte ainsi 396 combinaisons station × passage × horizon où l’antériorité de l’heure complète n’est pas prouvée. Il ne prouve pas une fuite dans ces cas. À +24 h, aucune correction active ne subsiste sur cette coupe.

| Correction active · `buoy_runs/` | N / admissibles | Dates | MAE brut → corrigé (m) | RMSE brut → corrigé (m) | Biais brut → corrigé (m) |
|---|---:|---:|---:|---:|---:|
| Anglet, +6 h | 24/31 | 5 | 0,192 → 0,155 | 0,214 → 0,179 | +0,064 → +0,035 |
| Gascogne, +6 h | 24/31 | 5 | 0,202 → 0,187 | 0,255 → 0,249 | −0,085 → −0,126 |
| Gascogne, +12 h | 21/29 | 5 | 0,186 → 0,199 | 0,224 → 0,240 | −0,039 → −0,080 |
| Bilbao-Vizcaya, +6 h | 24/31 | 5 | 0,239 → 0,229 | 0,308 → 0,293 | −0,159 → −0,194 |
| Leixões, +6 h | 23/31 | 5 | 0,331 → 0,365 | 0,379 → 0,428 | −0,313 → −0,358 |

À Gascogne, on évalue sur des observations ultérieures de la station qui alimente elle-même le ratio. C’est une vérification temporelle prospective sur cette série, pas un test sur une station indépendante. Les stations distantes permettent d’interroger le transfert du ratio, sans établir l’indépendance entre les épisodes.

## Limites, fuite et suivi continu

- **Dépendance.** Des prévisions successives peuvent réutiliser le même cycle ou la même entrée de cache. Les bouées d’une zone voient souvent la même houle. N est un nombre de paires, pas un nombre d’expériences indépendantes. Cette coupe de v2 ne justifie ni intervalle par paires supposées indépendantes ni test de supériorité. La courte période, les pannes, les stations peu représentatives et les valeurs manquantes peuvent sélectionner les cas faciles. Aucun intervalle d’incertitude n’est fourni sur cette coupe.
- **Fuite temporelle et spatiale.** Une validation rétrospective doit geler les prévisions disponibles, les données qui auraient été connues à l’émission et les réglages. Ne pas reconstituer le ratio avec les mesures consolidées a posteriori, ni chercher le meilleur fuseau, décalage, poids ou sous-ensemble après avoir vu les scores. La provenance du ratio complet et de sa propre prévision de référence manque. Une mesure passée peut aussi avoir été assimilée par un modèle amont. Pour une évolution ultérieure, séparer validation et réglages par blocs de dates et événements, et réserver des stations lorsque le but est un transfert spatial.
- **Suivi reproductible.** Chaque semaine, épingler le commit de la branche `history`, lancer le script hors ligne et conserver JSON, commit du code, empreintes et période de vérification. Examiner les trous, les doublons, les heures incomplètes, la provenance et la couverture par station avant d’examiner les métriques. Les rapports mensuels peuvent utiliser une fenêtre commune fixée avant de regarder les résultats. Après au moins 30 jours de v2, refaire le point sur le nombre de dates et d’épisodes effectivement indépendants avant toute communication comparative. Pour une évaluation plus robuste, préenregistrer bouées, échéances et métriques, étendre à plusieurs régimes et saisons, puis estimer l’incertitude des différences de score par blocs temporels ou épisodes entiers. Comparer au best match et, quand les dates de disponibilité sont conservées, à la persistance de la dernière mesure réellement connue. Aucune tâche planifiée n’a été modifiée.
- **Métadonnées à conserver dans un futur chantier.** Temps de première disponibilité et de révision des observations, fenêtre de mesure, provenance et drapeaux QC par variable, position effective et profondeur des mailles, couple modèle/cycle confirmé si disponible, fenêtre utilisée dans le ratio et version des produits. Pour vérifier ce que voient les surfeurs, conserver séparément des instantanés de prévision publiée à des spots témoins et une observation locale de la grandeur réellement visée.
- **Contenus SEO/GEO possibles après revue.** Une fiche expliquant l’appariement Hs à Gascogne avec une paire traçable, un relevé de couverture à Anglet explicitant ses interruptions, puis une note de méthode sur les écarts selon horizon et station. Le cas ponctuel du 1er décembre de 2,58 m prévus et 3,00 m relevés à Gascogne, période absente, illustre le calcul d’un écart. La variation de la correction entre stations peut nourrir une étude ultérieure si elle se confirme sur des épisodes indépendants. Toute citation doit donner station, dates, n, couverture, horizon et portée au point de mesure. [Prévision archivée](https://github.com/sharpeye64/meteo-surf/blob/7e9e7184e87cb3979105a1ae3e1824c141c3a4f5/runs/2026-11.jsonl#L323) · [Observations](https://github.com/sharpeye64/meteo-surf/blob/7e9e7184e87cb3979105a1ae3e1824c141c3a4f5/obs/2026-12.json)

## Reproduction et tests

Depuis la branche de revue, avec Python 3.11+ et une base IANA de fuseaux (par exemple `tzdata` sous Windows), dans un clone Git complet. La commande d’analyse ne fait aucun appel réseau, ne lit aucun secret et ne modifie aucun fichier d’archive.

```sh
git fetch origin history
git worktree add --detach ../history-audit 7e9e7184e87cb3979105a1ae3e1824c141c3a4f5
python -m tools.forecast_accuracy ../history-audit --output report.json --summary summary.json
python -m unittest tests.test_forecast_accuracy
python -m tests.test_archive
python -m tests.test_offline
```

Le JSON complet contient tous les points et horizons, et l’extrait généré doit correspondre au fichier versionné. Lorsqu’un sous-groupe commun est absent, aucune prévision conjointe n’est disponible. Un sous-groupe présent avec métriques nulles n’a pas franchi le seuil. Les six tests propres à l’audit couvrent UTC et changements d’heure, formules et seuil d’échantillon, paires communes et coupure, déplacement de maille et correction, disponibilité temporelle, et preuve de première apparition en présence de doublons. Les tests existants protègent la génération et le fonctionnement du producteur d’archive. [Script](../tools/forecast_accuracy.py) · [Tests](../tests/test_forecast_accuracy.py)
