# Étude : passer la carte de l'appli à MapLibre (development build)

29/11/2026, à la demande du porteur. **Étude seulement : aucune migration lancée.** Rien n'est fusionné avant ses tests iPhone et la revue de René.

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
