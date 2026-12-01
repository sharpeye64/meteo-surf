# Expérimentation SEO/GEO des destinations Anglet, Biarritz et Hossegor

Les trois URL ont été ajoutées à la PR #33 après validation du chantier régional et demande explicite d’expérimenter, sans volumes de recherche vérifiés. La décision initiale de tester uniquement des regroupements régionaux figure dans l’audit d’origine. Ce lot conserve ces regroupements et ajoute exactement trois destinations.

| Destination | Valeur propre et limites | Source |
|---|---|---|
| Anglet | Neuf plages mises en regard, de la digue de la Barre à la Petite Chambre d’Amour, anciennement VVF. L’orientation indicative aide à lire la direction prévue de la houle et du vent. La mesure d’Anglet reste une observation au large datée. | [Carte d’Anglet, Les Cavaliers](https://carte.anglet.fr/poi/17580/details) · [Plages d’Anglet](https://www.anglet-tourisme.com/plages/) |
| Biarritz | Quatre plages. La Ville explique la suspension de la baignade à marée haute à la Côte des Basques, faute d’accès. Les horaires indicatifs sont regroupés par port de référence et par horaires réellement identiques. Deux groupes sont visibles sur l’instantané testé. L’observation provient de la bouée d’Anglet. | [Ville de Biarritz](https://www.biarritz.fr/cadre-de-vie-bizi-ingurunea/plages/cote-des-basques) |
| Hossegor | Cinq spots des plages océaniques, avec distinction du lac. Les orientations sont celles du catalogue. La bouée Gascogne suit la référence existante du sud des Landes et reste une mesure au large. Une hauteur prévue commune ne décrit pas le déferlement de chaque plage. | [Office de tourisme d’Hossegor](https://www.hossegor.fr/mon-sejour/les-incontournables/les-plages) · [Règles métier](regles-communes.md) |

La comparaison utilise une date civile en heure de Paris et les valeurs existantes de 7 h à 20 h. Elle affiche le nombre de spots renseignés, les absences, l’édition et la collecte si disponibles. Un relevé peut être ancien, ce que permet de vérifier son horodatage. L’orientation indicative ne remplace ni les valeurs du modèle ni une observation au bord. Les marées indiquent le port associé aux données de chaque fiche, jamais une mesure en direct. Les observations respectent la restriction des bouées abritées. Les trois pages sont rendues en HTML sans JavaScript, avec CollectionPage, Place, ItemList et fil d’Ariane régional. Le vérificateur de publication attend les trois URL et leurs canoniques dans le sitemap.

## Maillage et cannibalisation

| Intention | Destination préférée | Mise en œuvre |
|---|---|---|
| Comparer les plages d’une ville | /meteo-surf-anglet/, /meteo-surf-biarritz/ ou /meteo-surf-hossegor/ | Titles locaux, plusieurs plages, marées par port, repère local vérifié et observation au large. Liens vers les spots, la région et les guides. |
| Comparer plusieurs communes dans une région | /meteo-surf-pays-basque/ ou /meteo-surf-landes/ | Titres de zone, tableau des communes, synthèse des prochains jours à l’échelle régionale. Une entrée explicite mène à chaque comparatif de ville concerné. |
| Chercher une plage nommée | Route /spots/<slug>/ existante | Prévision et contexte propres au spot. Chaque ville renvoie à ces fiches, sans les remplacer. |
| Chercher un relevé de station ou une explication | Routes /bouees/ et /guide/ existantes | Liens contextuels à partir de la mesure et de la définition de la houle. |

Les canoniques propres aux villes et régions restent cohérentes avec ces intentions. Aucun changement de canonique ou de métadonnée des fiches de détail. Les requêtes « Anglet » ou « Hossegor » sans autre qualificatif peuvent encore hésiter entre ville et plage. Les groupes régionaux restent utiles pour la comparaison d’une zone. Des données météo partagées n’indiquent pas une duplication de l’entité ou de l’intention. Avant toute modification de canonique, contrôler les pages effectivement sélectionnées et l’équivalence réelle de leurs contenus.

## Suivi Search Console spécifique

J0 est la mise en ligne autorisée, à consigner avec le commit. Avant J0, exporter 28 jours complets en type Web, sur la même propriété. Les trois nouvelles URL n’ont pas d’historique propre. Conserver comme référence les requêtes des trois villes sur les pages régionales et spots existants. La PR change aussi les pages régionales, donc leur évolution ne constitue pas un groupe témoin. Aucun volume de recherche vérifié n’est supposé.

- **Cohortes** : ville générique, ville + plage nommée, région seule et observation de bouée. Classer d’abord les requêtes contenant un spot précis, même si elles contiennent la ville. Garder les URL de destination, de région et de spots comme dimensions différentes dans les exports. Présenter France et mobile séparément lorsque le volume le permet.
- **J+7** : inspecter les trois URL dans Search Console. Vérifier la dernière exploration, la canonique retenue, l’état d’indexation, le sitemap et le maillage régional réciproque. Vérifier une édition datée, une marée et une observation pour chaque ville.
- **J+14** : mesurer impressions, clics et CTR des requêtes ville sans nom de plage. Examiner les couples requête–URL qui alternent avec la région ou un spot, et vérifier les titres réellement présentés. Surveiller le maintien des requêtes de plages sur leurs fiches.
- **J+28** : comparer les 28 jours complets postérieurs avec la référence agrégée des requêtes ville. Examiner si les nouvelles URL gagnent des requêtes de comparaison cohérentes et si les pages régionales ou spots conservent leurs intentions distinctes. Présenter séparément les faibles volumes, les jours manquants, les anomalies de données et les événements de houle. Relever aussi l’URL citée, la date et la distinction entre prévision et observation sur un échantillon GEO fixe.

Réévaluer chaque pilote sur ces signaux. Une nouvelle ville suppose des observations suffisantes et une comparaison que les pages existantes ne couvrent pas. Ce lot ne contient aucun mécanisme de création automatique de destinations depuis les communes du catalogue.
