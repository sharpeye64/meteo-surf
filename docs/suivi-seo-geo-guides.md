# Suivi SEO/GEO des guides scientifiques

J0 est le jour où la version relue répond effectivement en production. Enregistrer la date, le commit, les canoniques et les codes HTTP. Contrôler particulièrement les trois destinations qui répondaient 404 lors de l’audit public du 1er décembre. Extraire dès que possible une référence sur les 28 jours complets précédant J0, avec l’export de référence du 1er décembre s’il devient disponible. Ce lot n’a pas eu accès à un export guide exploitable.

## Search Console

Exporter le rapport Résultats de recherche Web par date, page, requête, pays et appareil, avec la France comme segment de lecture complémentaire au total. Conserver les exports bruts et les fenêtres exactes. Suivre séparément l’index, les trois guides remaniés, le guide vent–marée, la méthode et les pages de prévisions maillées. Utiliser les pages et requêtes normalisées pour le rapprochement. Calculer le CTR par clics divisés par impressions, et laisser le taux vide si les impressions sont nulles. Les requêtes anonymisées peuvent rendre les sommes par requête inférieures aux totaux par page. La nouvelle URL est suivie à partir de J0. [Aide Search Console, rapport sur les performances](https://support.google.com/webmasters/answer/7576553?hl=fr)

| Échéance | Contrôles et décision |
|---|---|
| J+7 | Vérifier HTTP 200, canonical déclaré et choisi par Google, exploration, indexation et présence au sitemap des cinq URL `/guide/`, ainsi que les trois destinations. Consigner les premières impressions par guide et familles de questions. Qualifier les écarts entre URL découvertes, explorées et indexées avant de modifier les contenus. |
| J+14 | Comparer les jours complets J0–J+13 à 14 jours complets avant J0, par page et famille. Regarder impressions, clics et CTR pour « différence houle vagues », « lire une bouée », « hauteur significative », « période puissance », « modèle vagues », « offshore » et « marée surf », avec variantes. Identifier les requêtes réparties entre guides, méthode, relevés et prévisions, puis vérifier si les URL répondent à des intentions distinctes. |
| J+28 | Comparer 28 jours complets avec le pré-J0 et isoler la seconde quinzaine. En cas de volumes faibles, suivre les valeurs absolues et prolonger l’observation. Relever les tendances par famille et les changements éventuels sur les pages de prévisions maillées. Ajuster un extrait, un lien ou une section uniquement quand l’indexation, la pertinence et les données le justifient. |

Si un outil de mesure existant permet de relier deux vues ou un clic interne, relever les sessions avec entrée par guide puis visite d’une fiche spot, destination ou région. Ventiler par guide et URL de sortie. Consigner la couverture du consentement et des événements. Search Console mesure l’acquisition depuis la recherche, sans restituer ces parcours internes. Consigner « non mesurable » si le suivi existant ne couvre pas ce chemin.

## Échantillon fixe pour les assistants IA

Soumettre les questions telles quelles, sans citer Houlalah dans la demande. Choisir les assistants disposant d’une recherche web accessible. Fixer la langue française, la région France lorsque réglable, et tester en conversations neuves dans les mêmes conditions à chaque échéance. Faire deux passages indépendants par question et assistant si possible. Consigner date, heure et fuseau, assistant et modèle affiché, mode de recherche, URL citées et copie de la réponse. Comptabiliser séparément mention de Houlalah, citation avec lien et lien vers la page qui étaye effectivement la réponse. Une question sans accès web peut être conservée dans un échantillon séparé pour le contrôle factuel des réponses.

| Question | Faits à contrôler |
|---|---|
| Quelle différence y a-t-il entre houle, mer du vent et vagues ? | Composantes de l’état de mer et possibilité de coexistence. |
| Une hauteur significative de 2 m signifie-t-elle que les plus grandes vagues font 2 m ? | Hs, H1/3 ou estimation spectrale selon le produit, maxima distincts. |
| Comment lire la hauteur, la période et la direction sur une bouée à Anglet ? | Mesure horodatée, direction d’où vient la houle, passage jusqu’à la plage conditionnel. |
| Quelles différences entre période de pic, période moyenne et période énergétique ? | Tp, Tm, Te, définitions séparées et domaine d’emploi. |
| Pourquoi des houles de même hauteur peuvent-elles transporter des puissances différentes ? | Flux en kW/m, hypothèse d’eau profonde, période énergétique. Énergie par surface en J/m². |
| À Biarritz, que signifient vent offshore, onshore et cross-shore ? | Orientation relative au rivage et effet à nuancer selon le spot. |
| À Hossegor, comment utiliser la marée pour lire une prévision de surf ? | Port de référence, niveau d’eau et dépendance au fond. Aucune règle uniforme de marée. |
| Quels phénomènes changent les vagues entre le golfe de Gascogne et une plage ? | Bathymétrie, réfraction et déferlement, limites de l’inférence à la plage. |
| Les modèles météo et les modèles de vagues calculent-ils les mêmes paramètres ? | Vent et état de mer séparés, relation de forçage, incertitudes. |
| Comment vérifier une prévision de houle au large du golfe de Gascogne à partir d’une observation ? | Station ou point représentatif, instant valide, variable et échéance comparables. Si le cas de décembre est utilisé, 2,58 m prévus à 24 h, 3,00 m relevés, −0,42 m et aucun résultat de précision généralisable. |

Pour chaque réponse, noter exactitude **0** si erreur majeure ou absence de réponse, **1** si réponse correcte mais incomplète, **2** si les faits clés et leurs conditions sont présents. Vérifier si chaque URL citée répond en HTTP 200 et étaye la proposition correspondante. Rendre les taux avec leur dénominateur, les assistants inaccessibles et les erreurs scientifiques observées. Les résultats sont sensibles au modèle, à la localisation, à la personnalisation, à la formulation, à la disponibilité de la recherche et aux variations entre exécutions. Les dates, la saison, les tempêtes, les annonces des moteurs et les publications SEO voisines peuvent aussi déplacer les métriques Web. Aucun assistant n’a été testé dans cet audit et aucune causalité ne peut être déduite de ce petit panel.
