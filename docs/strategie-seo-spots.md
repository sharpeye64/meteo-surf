# Stratégie SEO/GEO et architecture des 214 fiches spots

## Une destination par intention

| Niveau de recherche | Exemples à mesurer | Page qui répond | Contenu et limites |
|---|---|---|---|
| Ville ou station balnéaire | météo surf Anglet, surf Hossegor, surf Peniche | Page de la ville si elle compare réellement plusieurs plages, sinon la région existante vers les spots nommés. Une fiche unique reste pertinente si la requête désigne usuellement un spot, comme Lacanau-Océan. | Comparer les fiches par plages ou secteurs vérifiés. Éviter les pages ville qui recopient une fiche ou une région. |
| Zone de surf | surf Gironde, houle Côte basque, previsión surf Bizkaia, ondulação costa de Peniche | Page de zone existante si son périmètre correspond. | Expliquer quels secteurs et stations elle couvre. Le titre d’une zone doit rester distinct des noms de plages et des mesures ponctuelles. |
| Spot individuel | météo surf Les Cavaliers, prévisions La Gravière, previsión Mundaka, previsão Supertubos | /spots/<slug>/ | Nom exact, commune si utile, créneaux datés, conditions prévues au point de prévision, marées indicatives si disponibles et observation distincte. |
| Observation au large | bouée Anglet 06402, houle mesurée Cap Ferret | /bouees/<slug>/ | Horodatage, variables et provenance du relevé. La fiche spot peut y renvoyer en contexte. |
| Explication | différence houle et vagues, lire la période ou les marées d’un spot | Guide ou méthode existants | Expliquer une notion, avec des exemples vérifiés si disponibles. Le spot conserve un lien contextuel vers le guide. |

Les résultats observés illustrent les frontières d’intention. Conditions Surf couvre plusieurs plages dans un résultat Anglet. BestSwell cible Mundaka, un service de marées cible le même lieu sous un autre angle, et WeWave agrège plusieurs spots de Peniche. Ils ne constituent ni un relevé de positions Google ni un indicateur de volume. [Anglet](https://conditionssurf.fr/spots/anglet) · [Mundaka](https://bestswell.com/es/surf-forecast/spain/northern-spain/mundaka) · [Marées à Mundaka](https://tideplanet.com/es/espana/vizcaya/mundaka/) · [Peniche](https://wewave.surf/pt/regions/peniche)

## Maillage : utiliser les routes existantes

Les 214 spots ont déjà des liens contextuels vers un guide et au moins un voisin, ainsi qu’un lien vers leur région. 169 ont un lien vers une bouée. Sur l’extraction HTML du 1er décembre, Lacanau reçoit quatre liens provenant d’autres fiches spots, Mundaka six et Supertubos six. Ces chiffres excluent les pages d’index, régions, guides et bouées. La proximité actuelle favorise l’exploration mais ne suffit pas à expliquer les différences entre destinations.

- **Région → spots → région.** Réutiliser les index existants. Sur une page régionale, regrouper si utile les spots par commune ou secteur sous des intitulés vérifiés, avec des liens HTML vers chaque fiche. Commencer par Anglet, Hossegor ou Peniche quand l’export établit une demande de comparaison. Avant toute page ville, tester si le regroupement dans la région couvre l’intention.
- **Spot ↔ spot.** Làida et Mundaka se lient déjà, comme Supertubos et Baleal. Favoriser des ancres précises, avec le nom du spot et éventuellement le secteur distinctif. Lister les destinations comparables à partir du contexte et de la capacité à présenter une différence documentée. La distance est un point de départ.
- **Spot ↔ bouée.** Dans le bloc d’observation, garder l’ancre « nom de station », la source et la distance. Vérifier la réciprocité avec les liens rendus par la fiche bouée. Lacanau → Cap Ferret, Mundaka → Bilbao (côte) et Supertubos → Nazaré (large) donnent trois cas d’inspection. Un lien inverse doit être justifié par les règles de pertinence déjà en place, dont les restrictions des bouées abritées. Éviter une suggestion d’observation à partir des seules coordonnées.
- **Guides ↔ fiches.** Garder les liens existants sur les termes à expliquer. Ajouter au besoin un exemple stable dans un guide, comme une observation mise en regard d’un créneau prévu, avec la bonne URL et la limite géographique. Éviter des blocs de liens identiques sur chaque fiche.

## Cannibalisation : vérifier la requête, puis l’entité

L’instantané antérieur compte 35 groupes de séries marines identiques, soit 90 fiches. Une série commune peut être justifiée par la maille ou le calcul. La requête « météo surf Anglet » est une intention différente de « météo surf Les Cavaliers », même lorsque plusieurs plages héritent de la même prévision. Supertubos, Baleal et Molhe Leste doivent garder leurs entités et leurs canoniques tant que leurs fiches représentent des lieux distincts.

1. Exporter Search Console par page, requête, pays et appareil. Grouper les requêtes ville/zone, plage nommée, mesure et marée. Chercher plusieurs URL qui alternent ou se partagent la même requête sur plusieurs semaines, en tenant compte des faibles volumes. Vérifier l’indexation et la canonique retenue par Google. Les URL en concurrence peuvent être une région, un spot proche ou une route paramétrée.
2. Examiner l’entité, le H1, la commune, le contexte et les liens entrants avant de modifier les canoniques. Si l’intention est réellement commune à plusieurs plages, renforcer la destination ville ou région et les liens vers les fiches précises. Une canonique commune se justifie pour deux URL réellement équivalentes. Conserver des canoniques propres aux spots distincts.
3. Prioriser trois tests : La Gravière contre les autres plages d’Hossegor, Les Cavaliers contre les autres fiches Anglet, et les requêtes Peniche/Supertubos/Baleal. Contrôler ensuite les groupes entre communes et sur plusieurs pays. Réévaluer à J+14 et J+28. [Google Search Central, signaux de canonicalisation](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls)

## Longue traîne à qualifier

| Famille | Exemples de requêtes à contrôler | Prérequis |
|---|---|---|
| Toponyme ou alias officiel | météo surf Lacanau-Océan, surf Medão Peniche, oleaje Mundaka Urdaibai | Source municipale ou organisme local. Enrichir la page existante. |
| Conditions datées et tranche horaire | houle Supertubos demain matin, période Lacanau mardi après-midi, viento Sopela mañana | Des créneaux datés existent. Les agréger sur une tranche seulement si les données suffisent, sans extrapolation. |
| Marée et lieu | marées surf Lacanau-Océan, marea Mundaka hoy, maré Supertubos amanhã | Préciser le port et le caractère indicatif là où le calcul existe. Aucun horaire ibérique sans une source adaptée. |
| Mesure et prévision | bouée Cap Ferret pour Lacanau, Nazaré bouée hauteur mesurée et prévision Peniche | Date, provenance, distinction du point de mesure et du point prévu. Un écart site/bouée ne valide pas le modèle. |
| Comparaison de spots ou lecture des conditions | vent offshore Les Cavaliers ou La Barre, houle Mundaka ou Laida | Orientation et contexte local vérifiés. Une région ou un guide est plus adapté à une comparaison véritable qu’une page par paire de mots-clés. |

Ces hypothèses demandent des impressions ou des résultats vérifiés avant de justifier un nouveau contenu. Le type de fond, la morphologie ou les limites du point de prévision sont de meilleurs candidats éditoriaux qu’un paragraphe générique.

## Espagne et Portugal : séquencer la localisation

1. Mesurer d’abord les couples pays/langue et l’intention. Pour l’Espagne, échantillonner le Pays basque et la Cantabrie, par exemple Mundaka, Sopela et Somo. Pour le Portugal, commencer par Peniche/Supertubos et Baleal, puis qualifier Ericeira et Carcavelos. Les variantes « previsión de surf », « oleaje », « viento », « mareas » et « previsão de surf », « ondulação », « vento », « marés » doivent être revues par des locuteurs. Garder les noms officiels et leurs accents.
2. Si le besoin est établi, ouvrir de vraies versions localisées sous /es/… et /pt/… avec le même identifiant stable de spot, des canoniques propres et des liens explicites entre versions. Ajouter des hreflang mutuels fr, es-ES et pt-PT seulement pour des versions équivalentes en ligne et indexables. Inclure chaque version elle-même. Employer x-default seulement pour une vraie destination de repli. Conserver l’URL française actuelle, une langue dominante par page et une navigation sans redirection forcée.
3. Localiser aussi unités, dates, fuseaux, provenance, libellés de disponibilité et guides essentiels. Refaire le contrôle de maillage en langue cible. Préserver les absences de marées et les précautions scientifiques. Aucune traduction et aucune annotation hreflang ne sont ajoutées dans cette PR. [Google Search Central, versions localisées](https://developers.google.com/search/docs/specialty/international/localized-versions) · [Sites multirégionaux](https://developers.google.com/search/docs/specialty/international/managing-multi-regional-sites)

## Architecture commune et règles temporelles

Le rendu technique dépend d’une liste de déploiement, séparée des données éditoriales facultatives. La liste active les trois pilotes dans cette PR. Un spot sans contenu local peut bénéficier exactement du même résumé, des métadonnées et du lien méthode. L’enregistrement éditorial contient le nom affiché, la commune, la région administrative, un fait vérifié, l’organisme et l’URL source. Les routes et la sélection météo ne dépendent pas de cette fiche éditoriale.

- **Titre et description.** Conserver « Météo surf » dans le titre lorsqu’il tient, avec le nom exact, puis une précision météo si elle reste visible dans la limite du projet. Raccourcir d’abord le suffixe. Garder « Prévisions surf » dans le H1 et la description. Mentionner les marées seulement si présentes. Éviter les titres « aujourd’hui », les chiffres périssables et les répétitions de synonymes. Suivre séparément les requêtes « météo surf » et « prévisions surf » après publication.
- **Horodatage.** Séparer heure d’édition du fichier, date locale au rendu et période prévue. À chaque génération HTML, sélectionner le jour local et le suivant dans les lignes déjà calculées. Afficher les dates absolues dans le HTML, y compris si une synthèse manque, ainsi que l’heure d’édition avec décalage quand elle est connue. Le lendemain est un jour civil local et pas un décalage de 24 h. Une page déjà servie ou en cache garde ses dates et son édition. Elle ne s’actualise qu’au prochain rendu, et ne rebaptise pas une date passée « aujourd’hui ».
- **Contrats HTML.** Préserver les tableaux, l’observation distincte, les canoniques, le sitemap et le lien interactif existants. Un H1, des H2 descriptifs, des dates lisibles sans JavaScript et aucune donnée structurée artificielle. Les champs Place ne changent que si le repère éditorial est sourcé.

| Généralisation technique possible après revue | Éditorial ou données supplémentaires |
|---|---|
| Résumé daté si ligne disponible, cas d’absence explicite, titre naturel avec repli, métadonnées cohérentes avec les marées, lien méthode, validation des URL et du rendu HTML. | Alias, morphologie, orientation, données de marées, pages ville, liens non déduits de la distance seule, pages localisées. Exiger une source, une intention observée ou un manque mesuré selon le cas. |
| Étendre par lots et comparer titrages, canoniques, dates, tableaux et pages à contenu local absent. | Revue des termes locaux par langue et contrôle de la pertinence des associations ville/spot/bouée. |

Le retard a été testé à l’instant où Paris et Madrid sont déjà au lendemain et Lisbonne encore la veille, le week-end du passage à l’heure d’été. Les tests simulent aussi une édition ancienne qui couvre une seule des dates demandées, puis une édition sans ligne disponible. Un essai local du gabarit activé sur les 214 fiches confirme des titres uniques, des métadonnées dans les limites du projet, et des canoniques et tableaux conservés. Le suivi Search Console reste nécessaire pour estimer l’effet des changements.
