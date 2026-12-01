# Suivi Search Console des 214 fiches spots

## Référence avant publication

J0 est le jour de la mise en ligne autorisée de la PR #32. Consigner le commit, l’heure de Paris et le premier sitemap vérifié. L’inventaire HTTP du 1er décembre 2026 donne la référence technique. L’export Search Console d’origine par fiche et requête n’était pas accessible, donc les chiffres communiqués pour les bouées ne servent pas de référence de trafic des spots.

Avant J0, exporter les 28 derniers jours complets disponibles et la période précédente de 28 jours. Utiliser le type de recherche Web et la même propriété Search Console. Conserver des exports Pages et Requêtes et, si possible, les couples page–requête pour les cohortes. Utiliser les dates exposées par Search Console, en conservant la même convention de jours pour toutes les comparaisons. Ne pas traiter les journées partielles comme des journées sans impressions. Documenter les jours manquants si l’export ne peut être repris qu’après J0.

## Cohortes et indicateurs

- Filtrer le périmètre des fiches avec `^https://houlalah\.fr/spots/[^/]+/$`. Conserver une liste fixe des 214 canoniques et une liste des dix fiches avec repères locaux. Les 204 autres fiches reçoivent aussi le gabarit et ne forment pas un groupe témoin.
- Segmenter d’abord le total, puis France, Espagne et Portugal, et les appareils séparément. Qualifier les requêtes observées par intention : météo/prévisions, ville/zone, plage nommée, houle/période, date/créneau, marées. Examiner « météo surf » et « prévisions surf » séparément. Les données de requêtes anonymisées peuvent manquer.
- Exposer clics, impressions et CTR comme clics/impressions. Pour une agrégation par lignes, pondérer la position par les impressions. Présenter les volumes avec les taux, et préciser les données absentes. Une variation sur une poignée d’impressions reste descriptive.
- Pour chaque point, comparer des jours complets avec une fenêtre de même durée et de mêmes jours de semaine avant J0 ou, si impossible, signaler le décalage. Noter les événements de houle, vacances, autres mises en ligne et anomalies de fraîcheur. Une hausse observée ne permet pas à elle seule d’attribuer un effet à la PR.

| Point | Mesures et contrôles | Action |
|---|---|---|
| J+7 | Contrôler HTTP 200, canoniques, sitemap, robots, HTML et interliens sur les 214. Inspecter les dix prioritaires et quelques fiches sans repère éditorial dans Search Console. Noter la canonique retenue, l’état d’indexation et la dernière exploration. Vérifier la date d’édition, la collecte et les dates de prévision sur un spot par fuseau. | Corriger les erreurs techniques confirmées. Traiter les premières impressions comme un signal préliminaire. |
| J+14 | Comparer clics et impressions des deux cohortes, par pays et par intention. Examiner les requêtes partagées entre pages régionales et spots voisins qui alternent sur plusieurs jours. Pour une fiche à impressions suffisantes et CTR faible, observer le titre effectivement affiché. | Proposer un ajustement ciblé si un problème d’intention ou de présentation est vérifié. Prioriser les anomalies répétées. |
| J+28 | Comparer 28 jours complets aux 28 jours de référence. Présenter les totaux, les dix priorités, les 204 autres, la couverture d’indexation et les variations par famille de requêtes. Rejouer l’échantillon GEO de la stratégie et noter la date de prévision, l’URL citée et la distinction entre mesure et modèle. | Décider au vu de la tendance et des limites de mesure. Qualifier la demande par pays avant toute localisation. |

## Garde-fous au déploiement

Le contrôle local sur le même instantané public a confirmé 214 titres uniques, 214 canoniques et 214 ensembles de tableaux inchangés, dont 139 fiches avec tableau de marées. Les 169 blocs d’observation disponibles sur cet instantané restent distincts de la prévision. Les destinations internes vérifiées figurent dans le sitemap ou correspondent à la racine interactive canonique du site. La réciprocité des voisins n’est pas obligatoire : chaque fiche propose ses voisins selon la règle géographique existante.

Les dix repères éditoriaux concernent Lacanau-Océan, La Gravière, la Côte des Basques, Les Cavaliers, La Torche, Mundaka, Supertubos, Carcavelos, Ribeira d’Ilhas et Somo. Les sources visibles sont des collectivités, des offices de tourisme ou des organismes publics. Leur contexte décrit une plage, une embouchure ou un secteur utile à l’identification de la fiche. Aucune valeur météo n’en est déduite.

La date de collecte affichée est la collecte la plus ancienne utilisée dans l’édition lorsque le champ est disponible. La date de génération du fichier est affichée séparément. Une page en cache conserve ses dates absolues jusqu’au prochain rendu.
