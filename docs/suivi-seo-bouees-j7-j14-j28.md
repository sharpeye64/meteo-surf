# Suivi SEO/GEO des bouées — J+7, J+14 et J+28

## Référence communiquée le 1er décembre 2026

La référence Search Console communiquée compte 2 780 impressions, 13 clics, 736 requêtes et 50 requêtes en position moyenne 10 ou meilleure. Le CTR global indicatif est de 0,47 %. Les impressions ont accéléré depuis le 23 novembre. Le périmètre et les dates exactes de cet agrégat restent à confirmer par export. Garder les chiffres agrégés comme repères, sans les attribuer au seul répertoire des bouées.

| Fiche | Impressions | Position moyenne |
|---|---:|---:|
| Plateau du Four | 268 | 7,90 |
| Les Pierres Noires | 245 | 9,59 |
| Anglet | 184 | 8,59 |
| Cap Ferret | 108 | 10,00 |
| Belle-Île | 67 | 9,79 |
| Île de Batz | 57 | 7,23 |
| Saint-Jean-de-Luz | 40 | 7,90 |

## Protocole Search Console

- J0 est le jour de la mise en ligne autorisée, à consigner avec le commit et l'heure de Paris. Avant J0, exporter les rapports Pages et Requêtes de la référence du 1er décembre si disponibles, avec le type Web et leurs filtres d'origine. Fixer la liste des 22 canoniques et les sept URL prioritaires.
- Pour chaque point, exporter en type Web les données par page et par requête avec les mêmes filtres. Isoler l'ensemble site, les 22 fiches de détail avec le filtre `^https://houlalah\.fr/bouees/[^/]+/$`, et les sept URL exactes. Conserver une vue globale, puis les segments France et mobile séparément. Étiqueter les requêtes observées par intention : station ou code, dernier relevé, hauteur/période/direction, historique, spot voisin. Les requêtes anonymisées peuvent manquer dans les exports.
- Mesurer impressions, clics, CTR agrégé comme clics/impressions, position moyenne pondérée par les impressions si recalculée et nombre de requêtes observées dans le top 10. Comparer les jours complets J0 à J+6, J+13 et J+27 à des fenêtres précédentes de durée et de jours de semaine comparables. Attendre la disponibilité des journées dans Search Console et noter les dates effectives d'extraction. Documenter les jours de houle marquée, les interruptions et les autres déploiements pouvant modifier la demande. Les 22 fiches étant traitées ensemble, il n'y a pas de groupe de contrôle interne. Les pages de spots sont un contexte, pas un témoin causal.

| Point | Contrôle | Décision |
|---|---|---|
| J+7 | Contrôler HTTP 200, robots et canonique des 22. Inspecter les sept prioritaires dans Search Console et noter la canonique retenue par Google, la dernière exploration et les exclusions. Vérifier les liens spot/guide et le Dataset de quelques fiches avec et sans historique. | Corriger les écarts techniques ou les erreurs de provenance. Les premiers impressions et clics restent descriptifs. |
| J+14 | Comparer les requêtes et les variantes par page. Repérer celles qui ont des impressions en position 4–12 et peu de clics. Vérifier le résultat réellement présenté avant de proposer un changement de titre ou de description. | Prioriser les écarts concentrés sur un groupe d'intentions. Conserver le détail des petits volumes. |
| J+28 | Comparer les 28 jours complets au repère prépublication. Présenter les résultats des sept prioritaires, des 22 et du site, avec variations absolues et relatives. | Poursuivre les changements associés à une couverture plus pertinente et à une progression cohérente. Documenter les résultats mixtes. |

En parallèle, rejouer à J+14 et J+28 un échantillon fixe du protocole [GEO](GEO.md), sans personnalisation ni contexte, et noter mention, citation, URL citée, date du relevé et distinction entre bouée et spot. Consigner moteur, requête et date. Cette observation est distincte des métriques Search Console.

## Opportunités SEO/GEO à instruire

1. **Maillage par pertinence.** Allosurf associe explicitement certaines stations à leurs spots, et La Bouée propose un parcours par zone. Houlalah relie déjà l'observation de référence depuis ses fiches de spots. Vérifier la réciprocité et la couverture par région ou guide, surtout lorsqu'une station presque sans lien spot reste pertinente. Conserver la règle des bouées abritées. [Allosurf Anglet VVF](https://www.allosurf.net/meteo/surf/anglet-vvf-bouee-anglet-fr-06402-148.html) · [La Bouée Anglet](https://www.labouee.app/fr/bouees/spots/anglet)
2. **Intention historique.** Allosurf expose des diagrammes sur sept jours et La Bouée publie des records pluriannuels. Houlalah peut mieux couvrir l'intention « historique » avec les archives effectivement disponibles, leur plage et leur couverture, si les licences et la qualité le permettent. [Diagrammes Allosurf](https://www.allosurf.net/meteo/live/anglet-bouee-fr-06402.html) · [Records La Bouée](https://labouee.app/fr/buoy/anglet)
3. **Comparaison vérifiable.** Une série de prévisions émises avant les observations, au point de la bouée et à échéance explicite, pourrait devenir un contenu original citable. Publier le nombre de paires, la plage et les biais de couverture avant toute conclusion. La superposition actuelle est contextuelle.
4. **Variantes fondées sur les requêtes.** Exploiter les codes et les graphies observées pour les sept prioritaires, notamment les variantes accentuées et les recherches station/spot. Confirmer tout alias dans les sources officielles. Éviter les pages dupliquées et les textes injectés par variante.

## Pistes produit hors de cette PR

Favori local, rappels de nouvelle mesure et changements de parcours mobile restent des pistes produit. Leur priorité est à apprécier séparément de la performance organique.
