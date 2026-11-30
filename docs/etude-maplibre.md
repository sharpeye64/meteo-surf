# Étude : passer la carte de l'appli à MapLibre (development build)

29/11/2026, à la demande du porteur. **Étude seulement : aucune migration lancée.** Rien n'est fusionné avant ses tests iPhone et la revue de René.

## État au 30/11 : prêt pour le development build (commit `1724fb4`)
- **Installé** : `@maplibre/maplibre-react-native` 11.5 (avec son plugin Expo) et `expo-dev-client`. Le fichier `app/eas.json` décrit le profil « development ».
- **Code** :
  - `src/mapStyle.ts` : le style du prototype ;
  - `src/HoulalahMap.tsx` : la carte. Les spots sont dessinés par la carte, avec des collisions natives par priorité. Les bouées sont de vraies vues, accessibles à VoiceOver, et leurs étiquettes passent en premier dans les collisions ;
  - `MapScreen` choisit le moteur **à l'exécution** : MapLibre dans une version installée, Apple Plans dans Expo Go.
- **Vérifié ici** : `tsc`, plugins natifs reconnus, paquet iOS complet compilé.
- **Pas vérifiable ici** : le rendu natif, la fluidité, VoiceOver. Il faut une version installée sur l'iPhone.
- **Reste à faire après le premier essai sur iPhone** :
  - régler les tailles et couleurs des repères au vrai rendu ;
  - ajouter une liste VoiceOver des spots visibles ;
  - préparer EMODnet pour le Gouf de Capbreton ;
  - passer au PMTiles auto-hébergé avant les stores.

## Revue de René du 30/11 : parité avant tout
- **Un seul placement pour les deux moteurs.** `MapScreen` calcule regroupements, pastilles, priorités et masquage sous les commandes (`src/density.ts`), puis rend les MÊMES repères (`SpotMark`, `ClusterMark`, `BuoyMark`) :
  - avec Apple Plans, via `react-native-maps` ;
  - avec MapLibre, via `HoulalahMap.Pin` (de vraies vues, accessibles à VoiceOver).

  Ce que ça règle :
  - les regroupements régionaux au zoom large ;
  - hauteur, période et direction ; vent et orientation ;
  - les zones réservées, que `contentInset` ne masquait pas ;
  - l'anticollision des bouées et la priorité réelle entre bouées et spots ;
  - les étiquettes de bouées, qu'on peut maintenant toucher.

  `symbol-sort-key` et la couche d'étiquettes sont supprimés. Seuls les spots réduits à un point sont dessinés par la carte (calque `dots`).
- **Cibles de toucher.** Le filet de secours (`tapMap`) ouvre le repère le plus proche : rayon de 24 px pour un spot (48 pt de diamètre), 30 px pour une bouée.
  - Il est différé de 80 ms : si le repère lui-même a reçu le toucher, il s'efface.
  - Il ignore les repères masqués, pour les deux moteurs.
- **Position de l'utilisateur** : `NativeUserLocation` après « Me localiser ».
- **Vue satellite** : l'arbitrage est explicite. Il n'y a pas de source satellite libre pour MapLibre, donc le bouton satellite repasse sur Apple Plans (vue hybride), avec les mêmes repères. Rien n'est retiré.
- **Isolation** : MapLibre n'est chargé ni sur le web ni dans Expo Go (`Platform.OS` et `executionEnvironment`), et un test le vérifie. Une version installée sans le module natif n'est pas prévue : le development build l'embarque toujours.
- **Fiche bouée** : le trait pâle est dit pour ce qu'il est : « même prévision, heures passées (pas une archive) ». L'info-bulle donne la source, le lieu et l'heure de récupération de la prévision.

### Dépendances distantes de la carte MapLibre (bêta)
| Élément | Source | Attribution | Si elle ne répond pas |
|---|---|---|---|
| Fond vectoriel | `tiles.openfreemap.org/planet` (OpenStreetMap) | © OpenStreetMap · OpenFreeMap | bandeau « Fond de carte indisponible », repères toujours là |
| Polices des libellés | `tiles.openfreemap.org/fonts` | (même service) | libellés de villes absents |
| Relief | `s3.amazonaws.com/elevation-tiles-prod` (tuiles Mapzen, AWS Open Data) | Relief : Mapzen terrain tiles | pas d'ombrage, le reste s'affiche |
| Profondeurs | Natural Earth, **embarqué dans l'appli** | Profondeurs : Natural Earth | toujours disponible |

- **Cache** : seulement le cache automatique de MapLibre (tuiles déjà vues).
- **Aucune promesse hors connexion, aucune garantie de service** : OpenFreeMap est un service bénévole, et les tuiles Mapzen sont des données ouvertes sans engagement.
- **PMTiles auto-hébergé** : à prouver en natif (lecture `pmtiles://` par MapLibre iOS) avant de l'annoncer.

**Ordre de travail** :
1. le development build ;
2. les tests natifs sur l'iPhone ;
3. la parité, confirmée sur l'appareil ;
4. seulement ensuite l'hébergement des tuiles et la bathymétrie EMODnet.

### Construire la version installée (à faire par le porteur, une fois)
1. Créer le compte Apple développeur (99 $ par an) et un compte Expo (gratuit).
2. Dans `app/` : `npx eas-cli@latest login`.
3. Enregistrer l'iPhone : `npx eas-cli@latest device:create`. Il donne un lien à ouvrir sur l'iPhone.
4. Construire : `npx eas-cli@latest build --profile development --platform ios`. La construction se fait dans le cloud d'Expo, sans Mac. Installer ensuite le lien reçu sur l'iPhone.
5. Pour chaque essai : `npx expo start --dev-client`, puis ouvrir l'appli **Houlalah** installée (pas Expo Go). Le code se recharge comme avec Expo Go.

Expo Go continue de fonctionner comme avant, avec Apple Plans.

## Mise à jour du 29/11 (soir) : choix d'une solution et prototype

Le porteur est prêt à sortir d'Expo Go si la carte monte vraiment en gamme. J'ai donc construit un **prototype qui tourne** : [prototype-carte/index.html](prototype-carte/index.html). Pour l'ouvrir : `python -m http.server 8090 --directory docs/prototype-carte`. Captures : `captures/maplibre/`.
- **Moteur** : MapLibre GL JS. C'est le même moteur que `@maplibre/maplibre-react-native`, qui lit le **même style JSON** : ce qu'on voit dans le prototype est ce que l'appli afficherait.
- **Données** :
  - fond OpenFreeMap (OpenStreetMap) ;
  - profondeurs Natural Earth, découpées sur la côte atlantique : 6 niveaux, environ 100 Ko en tout, livrables dans l'appli ;
  - relief à partir de tuiles d'altitude ouvertes ;
  - spots et bouées réels de houlalah.fr.
- **Rendu** :
  - de jour : terre sable et nacre, océan en nuances de bleu selon la profondeur (plateau, talus, plaine abyssale) ;
  - de nuit : bleu profond et ardoise, un vrai style et pas une carte assombrie ;
  - ni routes, ni points d'intérêt, ni frontières maritimes ;
  - bouées dorées prioritaires, pictogramme toujours visible ;
  - valeurs des spots dont les collisions sont gérées par la carte elle-même.
- **Limite constatée** : Natural Earth ne dessine pas le Gouf de Capbreton, trop fin pour cette résolution. Il faut EMODnet (voir plus bas).

### Fournisseurs de tuiles comparés
| Solution | Coût récurrent | Licence | Maîtrise du style | Risque |
|---|---|---|---|---|
| **OpenFreeMap** (hébergé) | aucun, sans clé | données OSM (ODbL), schéma OpenMapTiles | totale (style JSON) | service bénévole, sans garantie de disponibilité |
| **PMTiles auto-hébergé** (extrait côte atlantique, schéma Protomaps ou OpenMapTiles) | hébergement de fichiers (palier gratuit, ou quelques euros par mois) | ODbL | totale | un fichier à régénérer périodiquement ; un peu d'outillage |
| MapTiler, Stadia | gratuit limité, puis abonnement | ODbL + conditions du fournisseur | élevée | clé et coût selon l'usage |
| Mapbox | facturation à l'usage | SDK propriétaire | élevée | on quitte MapLibre, coût variable |

- **Bathymétrie** :
  - Natural Earth (domaine public) suffit pour l'ambiance au large ;
  - **EMODnet Bathymetry** (CC-BY 4.0, environ 115 m) pour les détails côtiers (Gouf de Capbreton, canyons). À convertir une fois en isobathes vectorielles (PMTiles).
- **Relief** : tuiles d'altitude ouvertes (ombrage natif de MapLibre), avec les attributions de leurs sources.

### Recommandation
**MapLibre + style Houlalah**, en deux temps :
1. **Démarrer sur OpenFreeMap** : zéro coût, zéro clé, déjà utilisé par le site.
2. **Avant la publication sur les stores**, passer à un **PMTiles auto-hébergé** de la côte atlantique, pour la garantie de service, le hors-connexion et la maîtrise des mises à jour.

**Coûts récurrents** : 0 à quelques euros par mois d'hébergement, plus le compte Apple (99 $ par an, déjà prévu). Aucun abonnement de cartographie.

**Performances** : 214 spots et 22 bouées en couches de symboles, c'est peu pour MapLibre. Les collisions natives (avec un ordre de priorité) remplaceraient le placement maison sur la carte. Plus de recapture d'images par repère, donc plus de réserve de René. La fluidité reste à mesurer sur l'iPhone.

### Plan de migration, sans casser la version actuelle
1. Ajouter `@maplibre/maplibre-react-native` (plugin Expo) et un profil EAS « development ».
2. `MapScreen` choisit son moteur à l'exécution : **MapLibre dans la version installée, Apple Plans dans Expo Go** (détection par `expo-constants`). La version actuelle reste intacte et testable tant que la nouvelle n'est pas validée.
3. Le style JSON du prototype devient `app/src/mapStyle.ts`. Les règles de fraîcheur, de référence et de priorité restent dans `src/rules.ts`, et leurs tests ne changent pas.
4. **Accessibilité** : une liste VoiceOver des repères visibles (les symboles dessinés par la carte ne sont pas parcourables un à un).

**Prérequis côté porteur** : le compte Apple développeur et un compte Expo pour EAS. Je ne peux pas produire une version iOS installable depuis ce PC (Windows, sans compte Apple). Le code de la migration peut être préparé, mais il ne sera vérifiable que sur l'iPhone.

## Le constat
Aujourd'hui la carte est Apple Plans, via `react-native-maps` dans Expo Go. Ce fond ne se personnalise pas : ni la couleur de l'océan, ni le relief, ni les libellés. L'ambiance Ocean Glass passe donc par trois moyens :
- un voile posé par-dessus la carte ;
- le mode sombre d'Apple ;
- la lueur du couchant (V2).

C'est la limite visuelle restante de l'appli.

## Ce que MapLibre apporterait
- **Un fond à nous.** Les couleurs Ocean Glass pour l'océan, le sable et la terre. Des libellés discrets et aucun point d'intérêt parasite. Une palette de jour, une de crépuscule et une de nuit, de la même famille que les ambiances.
- **La bathymétrie**, qui est un vrai différenciant pour des surfeurs :
  - le plateau continental, les isobathes (lignes de même profondeur) ;
  - le **Gouf de Capbreton**, le canyon sous-marin qui fait Hossegor ;
  - les fonds devant Nazaré.
  - Données ouvertes : EMODnet Bathymetry (Europe, environ 115 m, CC-BY 4.0) et GEBCO (monde, environ 450 m).
  - Limite : le détail tout près du bord (bancs de sable) n'existe pas en données ouvertes, et le sable bouge.
- **Le relief de la terre** par ombrage (hillshade), par exemple sur les Pyrénées et la côte basque, à partir de tuiles d'altitude ouvertes.
- **Des repères dessinés par la carte elle-même** (couches de symboles) plutôt que des vues React Native :
  - **performances** : des centaines de repères sans recapture d'images, ce qui fait disparaître la réserve de René sur `tracksViewChanges` ;
  - **collisions gérées nativement**, avec une priorité par repère : bouée, puis favori, puis spot. Ça remplacerait une partie de `src/density.ts`.
- **Cohérence avec le site** : l'accueil du site utilise déjà MapLibre avec OpenFreeMap. On pourrait partager le même style de carte.

## Contraintes
- **Development build obligatoire.** `@maplibre/maplibre-react-native` contient du code natif : il ne tourne pas dans Expo Go. Il faut une vraie version installée sur l'iPhone, produite par EAS ou en local.
  - Prérequis : le compte Apple développeur, déjà prévu pour les alertes et les widgets.
  - La version exacte compatible avec le SDK 58 reste à vérifier au moment du choix.
- **Les tests changent.** Plus d'Expo Go pour la carte : chaque essai sur iPhone passe par la version installée. Expo Go reste possible pour les autres écrans, avec une carte de repli.
- **Réécriture de la carte** (`MapScreen.tsx`) : passer des `Marker` aux sources et couches de symboles. Les règles (fraîcheur, référence, densité) restent dans `src/rules.ts` et `src/density.ts`, testées comme aujourd'hui.
- **Accessibilité.** VoiceOver ne sait pas parcourir un à un les symboles dessinés par la carte. Il faudra une alternative : des éléments accessibles pour les repères visibles, ou une liste des spots et bouées à l'écran. **Condition non négociable.**
- **Hébergement des tuiles.**
  - Fond : OpenFreeMap, gratuit et sans clé, déjà utilisé par le site.
  - Bathymétrie et relief : à préparer une fois (conversion en PMTiles, un fichier unique) et à héberger, par exemple sur Cloudflare.
  - Attribution des données obligatoire : OpenStreetMap, EMODnet, GEBCO.

## Coûts
- **Compte Apple développeur** : 99 $ par an, déjà prévu.
- **EAS Build** : palier gratuit limité, payant au-delà. Les builds locaux sont possibles mais demandent un Mac pour iOS.
- **Tuiles** : fond gratuit. Bathymétrie et relief : quelques centaines de Mo au plus pour la côte atlantique, sur un hébergement à palier gratuit. Pas de clé payante obligatoire.
- **Temps de développement**, par ordre de grandeur :
  - prototype de fond et bathymétrie sur une zone (côte basque et Landes) : 2 à 3 jours ;
  - repères en couches avec collisions et accessibilité : 3 à 5 jours ;
  - ambiances jour, crépuscule et nuit, puis réglages sur iPhone : 2 jours.
  - À affiner après le prototype.

## Risques
- **Lisibilité** : une carte trop chargée (relief, isobathes) concurrence les repères. Il faut garder les données lisibles d'abord, avec des isobathes très discrètes.
- **Performances réelles** : MapLibre est rapide, mais à mesurer sur iPhone (pincements, crépuscule), comme demandé par René.
- **Hors connexion** : le cache des tuiles se règle à part. Aujourd'hui, Apple Plans a son propre cache.
- **Dépendance tierce** : `maplibre-react-native` est maintenu par la communauté, avec des montées de version natives à suivre à chaque SDK Expo.
- **Android** : à vérifier si l'appli y va.
- **Données de profondeur** : leur résolution ne permet **pas** de montrer les bancs, et il ne faut jamais le laisser croire. Afficher la source et la date.

## Recommandation
Faire d'abord un **prototype isolé**, sans toucher à l'appli actuelle, sur une branche à part, une fois le compte Apple ouvert :
- un development build avec une carte MapLibre limitée à la côte basque et aux Landes ;
- le fond Ocean Glass et le Gouf de Capbreton en isobathes ;
- les bouées en couche de symboles.

Le porteur et René jugent sur iPhone le rendu, la fluidité et VoiceOver, puis on décide de la migration complète.
