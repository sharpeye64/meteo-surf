# Application iOS : audit et vision (chantier #8)

_27/11/2026, Claude Code, branche `appli-experience` (repère `avant-appli-experience`), à partir de `main` qui contient la PR #22. Rien n'est développé dans l'interface : ce document et les maquettes servent à valider la direction avant toute modification majeure._

**Maquettes iPhone 15 Pro** : canevas « Houlalah iOS — vision » (lien donné au porteur). Sept écrans, en clair et en sombre, tous construits avec les **valeurs réelles** de la génération du 27/11 à 19 h 47.

## 1. Audit de l'existant

L'appli fonctionne et ses règles métier sont justes depuis la PR #22. Les problèmes sont surtout de **navigation**, d'**usage quotidien** et de **performance de la carte**.

### Navigation (le plus pénalisant)
| # | Constat | Effet pour le surfeur |
|---|---|---|
| N1 | Pile d'écrans maison, sans transition native ni **retour par glissement** (geste iOS) | l'appli « ne fait pas iPhone » ; retour seulement par le bouton ‹ |
| N2 | Ouvrir un spot depuis la carte **démonte la carte** ; au retour, elle repart sur toute la côte | on perd sa zone à chaque spot consulté : la carte ne sert pas à comparer |
| N3 | Changer d'onglet vide la pile et recrée l'écran (la carte se recharge) | lenteur, perte de contexte |
| N4 | Aucun **lien profond** (le schéma `houlalah://` est déclaré mais pas géré) | bloque les futurs widgets, alertes et partages, qui doivent ouvrir un spot précis |
| N5 | Quatre onglets qui se recouvrent (« Spots » contient déjà les favoris, « Favoris » les répète) | hésitation, aucun écran n'est le réflexe |

### Carte
| # | Constat | Effet |
|---|---|---|
| C1 | L'étiquette dit « Houle à 21 h » (heure actuelle), mais les valeurs sont celles de l'heure de **génération** de l'index | décalage silencieux quand l'index a quelques heures (hors connexion, robot en retard) |
| C2 | Pas de choix du moment (demain matin…) ni de la donnée (période, vent) : seulement la houle « maintenant » | la carte n'aide pas à décider pour demain |
| C3 | 236 repères dessinés en vues React ; leur clé change avec le zoom (remontage) ; les bouées animées redessinent leur image en continu (`tracksViewChanges`) | saccades au zoom, batterie |
| C4 | Pas de géolocalisation ni de mémoire de la dernière zone | il faut chercher sa côte à chaque ouverture |
| C5 | Satellite par défaut | joli mais peu lisible pour lire des pastilles colorées |

### Usage quotidien, réseau, finition
| # | Constat | Effet |
|---|---|---|
| U1 | Les fiches des favoris ne sont pas préchargées | sur la côte sans réseau, un favori jamais ouvert n'a rien à montrer |
| U2 | Le rafraîchissement à la minute redessine **tout** l'arbre, carte comprise | travail inutile toutes les minutes |
| U3 | « Réduire les animations » (iOS) n'est pas respecté (pastilles qui clignotent, ondes) | accessibilité |
| U4 | Palette de l'appli : l'ancienne « Nuit », pas Premium Ocean (sable `#F3EFE6`, nuit `#0B1B26`, or des mesures) | l'appli ne ressemble pas encore au site |
| U5 | Aucun retour haptique ; pas de partage ; pas de préférences | — |
| U6 | Données légères : index 65 Ko (12 Ko compressés), fiche 2,5 Ko, bouée 1,3 Ko | **pas un problème** : on peut précharger sans crainte |

Déjà réglé par la PR #22 (pas à refaire) : fraîcheur selon la cadence, bouée de référence, vent, copie hors connexion protégée, reprise réseau des fiches, écran sans bouée.

## 2. Vision

**Une appli que le surfeur ouvre trois fois par jour, qui répond en trois secondes, et qui montre toujours d'où vient chaque chiffre.**

Ce n'est pas le site en petit. Le site sert à **explorer** (une grande frise, sept jours, les modèles). L'appli sert à **décider vite**, là où l'on est : au réveil, avant de prendre la voiture, sur le parking.

**Les arbitrages proposés :**
1. **La carte est l'accueil.** Elle est l'identité de Houlalah et le seul écran qui répond d'un coup d'œil à « où est-ce que ça marche autour de moi ? ».
2. **Rien ne quitte la carte sans raison.** Spots et bouées s'ouvrent dans un **panneau natif** qui glisse par-dessus (iOS : trois crans). La carte garde sa zone, son zoom et son moment.
3. **Le temps est un réglage de la carte**, pas un écran : « Maintenant · Demain 7 h · Demain 12 h · Dim. 7 h » en pastilles, plus une réglette pour l'heure exacte. La donnée affichée (houle, période, vent) est un sélecteur à trois positions.
4. **La mesure est en or, toujours à côté de la prévision.** Elle ne vaut que pour maintenant : sur un moment futur, la bouée passe en retrait avec la mention « une mesure ne vaut que pour le moment présent ».
5. **Pas de note, pas de classement.** La comparaison met les données côte à côte ; le surfeur décide (D2, D3).
6. **Trois onglets au lieu de quatre** : Carte, Ma côte, Bouées. « Spots » disparaît (la recherche est sur la carte), « Favoris » devient « Ma côte ».

**Ce que je challenge :**
- Le satellite par défaut : un fond **plan « sable et mer »** rend les pastilles plus lisibles. Le satellite reste à un toucher.
- La liste de toute la côte par régions, sur l'accueil : elle double la carte. Elle reste accessible par la recherche.
- Les quatre carrés de la fiche spot (houle, vent, eau, soleil) : le soleil et l'eau passent sous la frise. En haut, il ne reste que trois colonnes, houle, vent et marée, comme sur le site.
- La « mini-frise » de l'accueil : elle est remplacée par « Demain 7 h » sur chaque favori. C'est la question qu'on se pose le soir.

## 3. Architecture de navigation recommandée

```
Onglets (3) : Carte · Ma côte · Bouées
  Carte (accueil)
    ├─ recherche flottante (spot, bouée, ville) + me localiser
    ├─ sélecteur Houle | Période | Vent  ·  moment (pastilles + réglette)
    └─ panneau natif à trois crans (petit / moyen / grand)
         ├─ « Autour de vous » (spots proches + bouée de référence)
         ├─ fiche d'un spot  ─┐  ouverts DANS le panneau,
         └─ fiche d'une bouée ┘  la carte reste derrière
  Ma côte : favoris (maintenant + demain 7 h), « Comparer demain matin », bouées de ma côte, préférences
  Bouées : liste par zone + mesuré / prévu
Liens profonds : houlalah://spot/<slug>, houlalah://bouee/<slug>  (widgets, alertes, partage)
```

**Technique** : passer à **Expo Router**, recommandé par Expo et attendu par `app/AGENTS.md`. Il apporte :
- la pile native : retour par glissement, transitions iOS ;
- les panneaux natifs à crans (`presentation: 'formSheet'`) ;
- les liens profonds automatiques ;
- les onglets.

La pile maison actuelle ne fait rien de tout cela. La migration ne touche que la navigation : les écrans, les règles (`rules.ts`), le cache et les données restent. Tout fonctionne dans **Expo Go**, vérifié dans la documentation du SDK 58 : `react-native-screens`, `gesture-handler`, `reanimated`, haptique, localisation, `netinfo`, effet « Liquid Glass » d'iOS 26.

## 4. Les écrans (maquettes)

| Maquette | Ce qu'elle montre | Choix |
|---|---|---|
| **1 · Carte, le réflexe du matin** | votre position, pastilles de houle, bouée Cap Ferret en direct, panneau « Autour de vous » | trois réponses sans toucher l'écran : la houle autour de soi, le vent (offshore / onshore en couleur), la mesure réelle |
| **1b · Carte, mode sombre** | « Période » et « Demain 7 h » choisis ; la bouée passe en retrait | le moment et la donnée sont des réglages de la carte ; la mesure n'est pas présentée comme une prévision |
| **2 · Un spot sans quitter la carte** | panneau au grand cran sur Lacanau : houle, vent, marée ; frise 6 h – 12 h ; bouée de référence | le spot choisi reste visible en haut ; la frise reprend les couleurs du site |
| **3 · Demain matin : comparer** | quatre favoris, 6 h → 12 h, houle et période heure par heure, vent | aucun classement ; la marée commune est en tête |
| **4 · La bouée confirme-t-elle ?** | mesuré (or) contre prévu (pointillés) sur 48 h, record, moyenne | la vérification, notre différence (D4), en un seul graphique |
| **5 · Ma côte** | favoris : maintenant et demain 7 h ; bouées de ma côte | cet écran préfigure les widgets (mêmes blocs) |
| **6 · Réseau faible** | données reçues il y a 2 h 23, prévision de 22 h, aucune pastille verte | honnêteté : on dit l'âge, on ne prétend jamais au direct |

## 5. Les parcours

| Situation | Parcours |
|---|---|
| **Je me réveille** | j'ouvre l'appli : la carte est centrée sur ma dernière zone (ou ma position), en « Maintenant ». Le panneau « Autour de vous » donne mes 2 ou 3 spots et la bouée de référence. Zéro toucher. |
| **Je compare avant de prendre la voiture** | Ma côte → « Comparer demain matin » (ou le moment choisi), ou bien la carte en « Vent » pour voir où c'est offshore. |
| **J'anticipe demain matin** | carte → « Demain 7 h » : toutes les pastilles basculent. Toucher un spot ouvre sa fiche au même moment. |
| **La bouée confirme-t-elle ?** | depuis un spot : « Bouée de référence » → mesuré contre prévu sur 48 h, à la bouée et pas sur le spot. |
| **Mauvaise connexion sur la côte** | tout reste lisible depuis le cache, avec un bandeau « reçu il y a… ». Les fiches des favoris sont préchargées (U1). Aucune pastille verte n'est montrée sans mesure fraîche. Mise à jour automatique au retour du réseau. |

## 6. Gestes, haptique, mouvement

- **Panneau** : glisser entre les crans ; toucher la carte le réduit ; un retour haptique léger à chaque cran.
- **Moment** : réglette horaire avec un petit cran haptique à chaque heure. Les pastilles changent de valeur en fondu, sans tout redessiner.
- **Favori** : appui long sur un repère de la carte pour l'ajouter à Ma côte (haptique de confirmation).
- **Mouvement** : seules restent les animations déjà autorisées (pastille verte, halo des bouées en direct). Tout s'arrête avec « Réduire les animations ».
- **Une main** : les commandes fréquentes sont en bas (panneau, moment, onglets) ; la recherche en haut s'ouvre aussi en tirant le panneau.
- **Barre d'onglets en bulle** (demande du porteur, 28/11/2026) : une pilule flottante en verre dépoli, posée au-dessus du contenu à 24 px du bas. L'onglet actif est marqué par une bulle dorée qui glisse d'un onglet à l'autre. En sombre : verre nuit. Sur iOS 26, elle utilisera l'effet « Liquid Glass » natif (`expo-glass-effect`, inclus dans Expo Go), avec un repli en verre dépoli.

## 7. Données nécessaires

| Besoin | Source | Statut |
|---|---|---|
| Valeurs de tous les spots à un moment futur (carte « Demain 7 h ») | **index cartographique compact** du site (PR #21 de René, `home-index.json` : houle, période, direction, vent, direction du vent, heure par heure) | à réutiliser dès sa fusion, **sans toucher au robot ni au site**. En attendant : « Maintenant » seulement |
| Correction de C1 (heure réelle des valeurs) | `now.t` déjà présent dans l'index | côté appli seulement |
| Préchargement hors connexion | fichiers existants (`spots/`, `bouees/`) | côté appli seulement |

## 8. Plan de développement proposé (après validation)

1. **Socle** (aucun changement visuel) :
   - Expo Router : pile native, onglets, liens profonds ;
   - carte gardée en vie ;
   - repères stables et légers (C3) ;
   - mémoire de la dernière zone ;
   - préchargement des favoris ;
   - rafraîchissement ciblé (U2) ;
   - « Réduire les animations ».
2. **Carte d'accueil** : panneau à crans, « Autour de vous », sélecteur Houle / Période / Vent, géolocalisation, fond plan par défaut, correction C1.
3. **Fiches dans le panneau** : spot et bouée ; palette Premium Ocean en clair et en sombre.
4. **Ma côte** et « Comparer demain matin ».
5. **Moments futurs sur la carte**, dès que l'index compact est disponible.

Chaque étape est vérifiée sur iPhone avec Expo Go (`tester-sur-telephone.ps1`), et `npx tsc --noEmit` passe.

## 9. Anticiper sans développer

- **Widgets iOS** (`expo-widgets`, version installable requise) : les blocs de « Ma côte » sont les futurs widgets. Ils doivent être calculés par des fonctions pures, sans état d'écran (comme `rules.ts`).
- **Alertes de houle** : liens profonds `houlalah://spot/<slug>` ; préférences rangées sous une clé versionnée ; rien ne suppose une connexion permanente.
- **Préférences** : un seul objet versionné (fond de carte, donnée affichée, dernière zone, favoris).
- **Partage** : le bouton existe sur la fiche ; il partagera le lien public `houlalah.fr/spots/<slug>/`, qui a déjà son image.

## 10. Décisions à valider par le porteur

1. La **carte comme accueil**, et **trois onglets** (Carte, Ma côte, Bouées).
2. Le **panneau à crans** à la place des pages pleines pour les spots et les bouées.
3. Le **fond plan** par défaut (satellite à un toucher).
4. La **migration vers Expo Router** (socle technique, sans changement visuel).
5. La **palette Premium Ocean** dans l'appli, en clair et en sombre.
6. La **dépendance à l'index compact de René** pour les moments futurs sur la carte.

## 11. Itération 3 (28/11/2026) : carte, fiche spot, comparateur

Validé par le porteur :
- la carte en accueil ;
- trois onglets : Carte, Ma côte, Bouées ;
- la barre en pilule flottante ;
- le fond plan par défaut ;
- Premium Ocean en clair et en sombre ;
- Expo Router.

Les maquettes de cette itération sont dans le canevas « Houlalah iOS — itération 3 ». Elles reprennent les valeurs réelles de la génération du 28/11 à 10 h 36.

### Réponse aux deux revues de ChatGPT (PR #23)
| Point | Position | Ce qui change |
|---|---|---|
| Panneau permanent contraire à D13 | **D'accord.** | Carte seule. La fiche d'un spot ou d'une bouée est un panneau **à la demande**, ouvert par **un seul toucher** sur le repère. « Autour de vous » n'apparaît qu'après « Me localiser » et se referme (variante A′). |
| Or pour l'onglet actif | **D'accord**, l'or est réservé aux mesures. | Bulle active bleu nuit (crème en sombre). |
| D5 sur la carte | **D'accord pour la houle.** Les repères portent **toujours** hauteur, période et direction. **Nuance** : en mode Vent, le repère montre le vent et l'orientation ; ajouter la houle surchargerait la carte. La fiche, ouverte en un toucher, rend les trois ensemble. | Repères « ↗ 2,2 14 s ». |
| « Comparer demain matin » | **D'accord.** | « Comparer · dim. 7 h » ; moment libre (jour + heure). |
| Fuseaux dans la comparaison | **D'accord** : un instant absolu, l'heure locale affichée pour chaque spot. | Supertubos : « 6 h à Lisbonne ». Marée affichée par port, jamais supposée commune. |
| Géolocalisation | **D'accord** : demandée seulement au toucher de « Me localiser ». Sans autorisation ni favori : dernière zone, sinon toute la côte. | Aucun blocage au premier lancement. |
| Liste de tous les spots et régions | **D'accord**, sans quatrième onglet. | Recherche vide = « Parcourir par pays et région ». |
| Courbe prévu / mesuré de la bouée | **D'accord sur la provenance.** **Nuance** : la vraie comparaison « prévision faite avant la mesure » sera possible avec l'archive v2 (#1), après 30 jours. | Légende : « prévision actuelle au point le plus proche (spot Le Cap Ferret) ». |
| Expo Router et carte gardée en vie | **D'accord** : prototype technique sur iPhone **avant** de migrer les écrans. | Étape 1 du plan, avec critères de réussite. |
| Dépendance à la PR #21 | **D'accord, et on va plus loin** : le comparateur n'en a pas besoin. Il ne charge que 2 à 4 fiches (environ 10 Ko). Seuls les moments futurs sur la carte en dépendent. | Socle et comparateur sans #21 ; contrat proposé ci-dessous. |

### Les trois écrans
- **Carte** (A, recommandée) : la carte occupe tout l'écran. Les commandes sont en bas, dans la zone du pouce :
  - une barre « Houle · Période · Vent » et « Maint. sam. 10 h » ;
  - le bouton « Me localiser » à droite ;
  - la pilule d'onglets.

  Un toucher sur un repère ouvre sa fiche. Le moment (A″) s'ouvre dans la même barre : jours, réglette des heures avec la nuit grisée, lever et coucher du soleil. Sur un moment futur, la bouée passe en retrait.
- **Fiche spot** (B) : le panneau monte presque en haut et ne laisse voir que le repère choisi. La frise est agrandie :
  - colonnes de 46 px, cellule de houle de 50 px avec la flèche de direction ;
  - période, vent avec sa direction et un trait de couleur pour l'orientation (offshore, de côté, onshore, lisse), rafales ;
  - courbe de marée alignée sous les colonnes, heures de nuit grisées.

  Sous la frise, deux phrases **factuelles** tirées des données (houle, vent), sans conseil. Puis la bouée de référence, avec la date de sa mesure.
- **Comparateur** (C) : le moment est libre (jour + heure à une main) et les spots aussi, favoris ou non (« + Spot »).
  - Une section par donnée : houle et direction, période, vent et marée.
  - Pour la houle et la période, des barres à **la même échelle, partant de zéro** (les écarts ne sont pas grossis), et l'écart avec le premier spot.
  - Pas de classement.

### Contrat de données pour les moments futurs (à discuter avec ChatGPT, PR #21)
Proposition : un **seul** fichier compact, servi au site et à l'appli. La forme de `home-index.json` (v1) est complétée de ce dont l'appli a besoin :
```
{ "v": 2, "generated": "<ISO avec décalage>", "step_h": 1,
  "times": [["<t0 ISO avec décalage>", <n heures>], ...],      // axes partagés (instants exacts)
  "columns": ["H", "T", "D", "v", "wd"],                         // houle m, période s, direction °, vent km/h, direction du vent °
  "spots": [{ "slug", "name", "tz", "time": <indice d'axe>, "rows": [[H, T, D, v, wd] | null, ...] }] }
```
- Identifiant stable = `slug`, le même que `data/app` ; `null` = valeur absente.
- L'appli ne l'utilise que si `generated` est égal ou plus récent que celui de son index ; sinon, repli sur « Maintenant ».
- Écriture atomique ; version testée par les deux clients.

**Mesure à faire avant de décider** : le poids compressé de ce fichier, comparé aux fiches, sur une connexion lente. Si le site garde `home-index.json` v1, l'appli peut aussi lire ce v1 à travers un petit adaptateur côté appli. Les deux options n'imposent aucun changement au moteur de prévision.

### Tests prévus (en plus des tests de logique existants)
| Parcours | Vérification sur iPhone (Expo Go) |
|---|---|
| Réveil | ouverture sur la dernière zone ; un toucher sur un repère ouvre la fiche ; temps d'ouverture mesuré |
| Comparer | ajout d'un spot hors favoris ; changement d'heure ; Portugal à l'heure de Lisbonne |
| Demain matin | moment futur sur la carte (après le contrat) ; bouée en retrait |
| Vérifier par la bouée | courbe et légende de provenance ; fraîcheur selon la cadence |
| Réseau faible | mode avion : favoris lisibles, âge de réception ; retour du réseau |
| Accessibilité | VoiceOver (repères, frise), Dynamic Type, cibles ≥ 44 px, « Réduire les animations » |

## 12. Itération 4 (28/11/2026) : retours du test iPhone et revue technique de René

Commits `d881649` à `dd08f91` sur `appli-experience` (PR #23, brouillon). Rien n'est fusionné ni publié.

### P0 — Fraîcheur et fiabilité des données
- **Cause réelle des captures** (prévision de la veille à 19 h, aucune bouée en direct, « Aujourd'hui 27 ») : `app/tester-sur-telephone.ps1` servait les fichiers **générés sur le PC** (`web/data/app`, dernière génération le 27/11 à 19 h 47), pas ceux de houlalah.fr. La production, elle, était fraîche (générée à 11 h 47, bouées de 11 h 30). Le cache de l'appli n'est pas en cause : il passe toujours d'abord par le réseau.
  - Le script lit désormais **la production par défaut**. Avec `-Local`, il sert les fichiers du PC et affiche leur date.
  - L'option `--clear` est ajoutée, car l'adresse des données est fixée au moment de la compilation.
- **Défauts réels révélés, corrigés sans masquer le problème** :
  - La fiche appelait « Aujourd'hui » le **premier jour de la série**. Désormais, les jours partent de la vraie date à l'heure du spot, et « Aujourd'hui » / « Demain » sont calculés (`src/series.ts`).
  - **L'âge des données** (génération par le robot) s'affiche sur la carte, dans Ma côte et dans la fiche, et il est recalculé chaque minute (`Stamp.tsx`, `useDataAge`) :
    - « en retard » au-delà de 3 h ;
    - « ancienne » au-delà de 6 h ;
    - « hors connexion » quand c'est le cas.
  - La bouée de la fiche annonçait « Mesure de maintenant » pour une mesure vieille de 17 h. Elle dit désormais « Mesure en direct » ou « Dernière mesure ».
  - **Bouée de référence instable** : à âge égal, le choix dépendait de la milliseconde du calcul. Au même moment, la fiche affichait Anglet et Ma côte la Gascogne. `refBuoy` prend désormais une seule heure de référence ; à égalité, la plus proche l'emporte. **À vérifier sur le site** (`pickBuoy`, non modifié car hors périmètre).
- **Revue de René** :
  - valeur lue seulement à un **échantillon exact** (à 1 s près), sinon « heure indisponible » ;
  - jours **civils** de Paris dans le comparateur (passages à l'heure d'été et d'hiver) ;
  - pas de barre pour une valeur nulle ;
  - une comparaison vidée reste vide ;
  - graphe de la bouée : **mesuré en or, prévu en bleu nuit pointillé**, prévision coupée au cadre, provenance dite ;
  - couleurs des cartes de bouée centralisées (`buoySurface`, `measureOnBuoy`…).

### P0 — Carte
- **Trois niveaux de lecture** (`src/density.ts`, testé) :
  - **Loin** : un regroupement par région, avec le nom, le nombre de spots et la fourchette des valeurs avec l'unité. Un toucher zoome sur la région.
  - **Milieu** : des pastilles choisies pour ne pas se chevaucher (favoris d'abord, puis plus forte valeur) ; les autres spots restent des points touchables.
  - **Près** : des pastilles détaillées (nom et valeurs) ; à défaut de place, une pastille simple, puis un point.
- **Sans clignotement** :
  - le placement se calcule par palier de zoom, avec une marge de tolérance : déplacer la carte ne le recalcule pas ;
  - chaque repère garde une clé stable et ne bouge pas, seul son aspect change ;
  - les repères sont figés et ne se redessinent que pendant 0,7 s après un changement d'aspect.
- **Bouées** : leurs points sont réservés en premier et ne sont jamais cachés par un spot. Leur étiquette or ne s'affiche que s'il reste de la place, car les spots sont l'objet de l'écran.
- **Unités** partout (m, s, km/h).
- **Fond de carte (position défendue)** : plan épuré par défaut, où les pastilles sont plus lisibles ; satellite à un toucher. La clé mémorisée est renouvelée pour que tout le monde reparte sur le plan.
- **Barres du bas** : une seule rangée (Houle / Période / Vent et « Me localiser ») au lieu de deux étages ; la pilule d'onglets passe de 66 à 60 px.
- **Mesuré sur les vraies données** (iPhone de 393 px de large) :
  - côte entière : 12 regroupements, dont 3 réduits ;
  - Landes et Pays basque (niveau milieu) : 56 spots, dont 4 en pastille et 52 en point ;
  - Hossegor (niveau près) : 17 spots, dont 4 pastilles détaillées, 1 pastille simple et 12 points.
  - **Position défendue** : au niveau milieu, peu de pastilles mais lisibles, plutôt que beaucoup qui se chevauchent. Le détail vient en zoomant.

### P1 — Ma côte
- Tableau de bord : pour chaque favori, la prévision de l'heure, une **mini-frise des 48 h** et la dernière mesure de sa bouée avec son âge.
  - La mini-frise compte une colonne toutes les 3 h : barre de houle (de 0 à 3 m), filet d'orientation du vent, jours marqués.
- « + Ajouter un spot » ouvre la recherche en mode favori. « Comparer » est en haut de l'écran.
- **Aucune requête en plus** : une fiche reste partagée pendant 10 min entre le préchargement, Ma côte et le comparateur (`loadSheetShared`).
- **Non fait** : l'ordre personnalisable des favoris (remarque de René). Je le propose pour l'itération suivante.

### P1 — Fiche spot
- Sélecteur de jours plus compact, avec la légende « Houle la plus haute de 6 h à 21 h, en mètres ».
- Heures de nuit lisibles : bande discrète et lune, valeurs à plein contraste. Avant, la colonne était délavée à 42 %.
- La marée du lendemain est dite comme telle.
- Le panneau se déploie en plein écran (grand cran iOS).

### P2 — Bouées
- La fraîcheur se voit d'un coup d'œil :
  - en direct : feu vert, mention « en direct », pastille or ;
  - ancienne : pastille neutre, âge en couleur d'avertissement.
- Unités dans les pastilles.
- Fond sable conservé : il est de la famille de l'or, donc de la mesure.

### Tests
- `tests/heures_app.test.mjs`, dans 4 fuseaux : échantillon exact, valeurs avant et après la série, minutes décalées, 25/10 et 29/03, Paris et Lisbonne, jours civils, âge des données.
- `tests/regles_app.test.mjs` : niveaux de la carte, marge de tolérance, collisions, obstacles, repli, regroupements.
- Vérifications : `tsc`, `expo-doctor`, `tests.test_regles`, `tests.test_offline`.
- Aperçu web au format iPhone : Ma côte, fiche (jours, nuit, avertissement), bouées, comparateur.

### Limites
- **Non vérifié sur iPhone** :
  - le rendu de la carte : regroupements, absence de clignotement, fluidité avec 236 repères ;
  - le grand cran du panneau ;
  - VoiceOver.
- La carte ne s'affiche pas dans l'aperçu web : son placement n'a été vérifié que par le calcul.

## 13. Itération 5 (28/11/2026) : stabilité des panneaux et de la carte

Commits `b294478` à `be01e22`. Aucune nouvelle fonctionnalité, aucune refonte graphique (demande du porteur).

### P0 — Régression du défilement dans les panneaux
- **Ce que montrait l'iPhone** :
  - dans la fiche spot, le bloc Houle / Vent / Marée, le titre du spot et la légende des jours se chevauchaient pendant le défilement ;
  - dans la recherche, le titre « France » passait sur le champ de recherche, clavier ouvert.
- **Cause** : dans les trois panneaux `formSheet` (fiche spot, recherche, bouée), l'en-tête était posé **à côté de** la liste qui défile, et avant elle. Or la documentation Expo / react-native-screens demande que la `ScrollView` soit atteignable en suivant **le premier enfant à chaque niveau** de l'écran. Sinon, iOS ne relie pas le défilement au panneau.
  - Cette structure existait déjà dans l'itération 3.
  - Seul changement de mise en page des panneaux entre les deux versions : le cran maximal est passé de 0,94 à 1,0. C'est ce qui a révélé le défaut dans la fiche ; dans la recherche, c'est l'ouverture du clavier.
- **Correction structurelle**, sans marge ni décalage propre à un appareil :
  - une seule `ScrollView` par panneau, premier enfant de l'écran ;
  - l'en-tête est **dans** la liste, en en-tête collant (`stickyHeaderIndices`) et opaque : rien ne peut défiler par-dessus ;
  - `contentInsetAdjustmentBehavior="never"` : pas de décalage automatique d'iOS dans un panneau.
  - Pour la recherche : `automaticallyAdjustKeyboardInsets`, pour que les derniers résultats restent accessibles au-dessus du clavier, et fermeture du clavier quand on fait défiler.
  - Composant commun `Panel` dans `src/SpotSheet.tsx` ; même structure dans `Search.tsx` et `BuoyScreens.tsx`.
- **Gestes** :
  - la liste étant le premier enfant, iOS la relie au panneau : le panneau ne se déplace qu'une fois la liste remontée tout en haut ;
  - `directionalLockEnabled` : un glissement horizontal sur la frise ne fait pas défiler la page verticalement.

### P1 — Carte : anticollision de tous les éléments visibles
- **Vue de loin** : les regroupements par région **et** les bouées sont placés ensemble. Une bouée qui manquerait de place n'est pas dessinée à cette échelle et réapparaît en zoomant. Avant, des bouées recouvraient les regroupements des Landes, du Pays basque et du nord de l'Espagne.
- **Échelle de placement prudente** : le placement est calculé à l'échelle la plus dézoomée du palier. Avant, l'écran réel pouvait être jusqu'à 34 % plus serré que le palier, d'où les pastilles Vendée et Charentes qui se touchaient.
- Tailles réelles des pastilles de région, mesurées sur la capture iPhone.
- **Commandes flottantes** : une étiquette qui tomberait sous la recherche, le cartouche, la barre de données, le bouton « Me localiser » ou la pilule redevient un point (spot), une petite pastille (région) ou disparaît (étiquette de bouée). Ce calcul n'est refait qu'à la fin d'un déplacement, jamais pendant le geste.

### P1 — Ma côte
- Échelle discrète de la mini-frise : « 3 m » en haut (ou le maximum s'il est plus haut), la moitié au milieu, « 0 » en bas. Cette échelle est cachée à VoiceOver, qui lit déjà « houle la plus haute … ».

### Tests et limites
- Tests ajoutés dans `tests/regles_app.test.mjs` : projection à l'écran (Mercator), zones des commandes, bouée sous un regroupement.
- Également vérifiés : `tsc`, `expo-doctor`, aperçu web (défilement de la fiche et de la recherche avec leurs en-têtes collants).
- **À confirmer sur iPhone** :
  - le défilement et le glissement du panneau, en cran moyen et en plein écran ;
  - le clavier dans la recherche ;
  - l'absence de chevauchement sur la carte, notamment au pincement.

### Montrer la donnée plutôt que la raconter (décision du porteur, 28/11)
- **Fiche spot** :
  - le bloc « La journée en bref » est supprimé : il répétait la frise en texte. La fiche se lit maintenant ainsi : conditions de l'heure choisie, jours, frise horaire, marée, puis la bouée de référence ;
  - la légende des jours et le nom du port de marée sont passés derrière l'icône ⓘ, avec la mise en garde « hauteur au large, pas la taille au bord » ;
  - le pied de la carte bouée se réduit à l'âge, l'eau et une flèche.
- **Icône ⓘ** (`src/Info.tsx`) : elle déplie les mentions pédagogiques indispensables sous la rangée, à la demande. VoiceOver l'annonce comme « Explication » (dépliée ou non).
- **Ma côte** : la phrase sous la mini-frise est retirée. L'échelle et les barres suffisent, et VoiceOver lit toujours le maximum.
- **Bouées** :
  - le chapeau devient « 3 en direct sur 22 » ;
  - les pieds se réduisent à l'âge, l'eau et une flèche ;
  - la page d'une bouée garde « vague max » ; la description de la station, la mise en garde et la provenance de la courbe prévue sont passées derrière l'icône ⓘ ;
  - le titre du graphique devient « 48 heures ».
- **Comparateur** : les sous-titres et la phrase finale sont retirés ; l'icône ⓘ explique l'écart au premier spot et la marée.
- **Gardé volontairement** :
  - le cartouche « Prévision … · calculée il y a … » : c'est une donnée de fiabilité, pas un récit ;
  - « Données anciennes » quand c'est le cas ;
  - les unités ;
  - la légende des couleurs du vent (trois puces).

## 14. Ocean Glass, implémentation (28/11/2026)

La direction D est validée par le porteur. Elle est développée en cinq étapes, une par commit (`59a1f63` à `c4cda2a`), sur la PR #23. Rien n'est fusionné.

### Design system (`src/ocean.tsx`, `src/ambiance.ts`)
- **Couleurs** (`OG`) :
  - nacre et sable pour ce qui se lit ;
  - bleu océan et bleu abyssal pour la profondeur et les éléments forts ;
  - or **réservé aux mesures réelles**.
  - Les jetons de base de `theme.ts` sont alignés : fond sable, cartes nacre, encre abyssale.
- **Verre** (`Glass`) : flou natif (`expo-blur`), voile teinté, bord fin, reflet d'un pixel, ombre diffuse. Il se décline en trois matières : `float` (contrôles sur la carte), `abyss` (barre d'onglets, cartouche) et `card` (cartes, sans flou).
- **Ombres** (`SHADOW`) et **durées** (`MOTION`) communes.
- **Ambiances** : aube, jour, crépuscule et nuit.
  - Les heures de lever et de coucher sont calculées (formule de la NOAA, à ±3 min des heures publiées, testé). Les fiches utilisent les heures publiées du spot.
  - Les couleurs sont **interpolées dans le temps** entre des points clés : aucun saut d'une ambiance à l'autre.
  - Seuls le voile de la carte et les bandeaux changent. Le contenu reste nacré.
- **Accessibilité** :
  - « Réduire la transparence » : le verre devient opaque (iOS seulement ; le réglage est ignoré sur Android et dans l'aperçu web) ;
  - « Réduire les animations » : aucune pulsation et aucun glissement.

### Écrans
- **Carte** :
  - fond Apple Plans `mutedStandard`, qui passe en sombre la nuit et après le coucher du soleil ;
  - voile d'ambiance en haut ;
  - contrôles en verre nacré, cartouche abyssal avec le symbole de l'ambiance (jamais doré), barre d'onglets abyssale avec une bulle nacrée.
  - **La densité, les masques, les clés stables et le toucher ne changent pas.**
- **Ma côte** : bandeau d'ambiance et cartes nacrées. La mini-frise garde son code couleur et son échelle.
- **Fiche spot** :
  - bandeau d'ambiance sous l'en-tête collant, avec la structure `Panel` corrigée à l'itération 5 ;
  - conditions de l'heure en nacre ;
  - **frise inchangée dans ses couleurs** ;
  - carte de la bouée en abysses et or.
- **Bouées, recherche et comparateur** : sable et nacre, cartes de mesure en abysses et or, données inchangées.

### Positions défendues
- **Repères de la carte sans flou** : un repère de carte est une image, le flou n'y est pas possible. Ils sont en nacre presque opaque.
- **Pulsation des bouées** : un repère animé doit se redessiner sans arrêt. Seules les balises des bouées **en direct** le font, et jamais si iOS demande de réduire les animations.
- **Couleurs de la carte** : la mer et la terre ne sont pas modifiables dans Expo Go. L'ambiance passe par le voile et par le mode sombre. Une carte aux couleurs Houlalah demanderait MapLibre ou Google, donc une version compilée.
- **Pas encore utilisés** :
  - la lueur floue des courbes (Skia) : coût à mesurer, et la frise reste en cellules à la demande du porteur ;
  - le Liquid Glass natif d'iOS 26 (`expo-glass-effect`) : à évaluer sur une vraie version.
- **Transitions d'ambiance** : entre la nuit et l'aube (ou entre le crépuscule et la nuit), le mélange passe par des tons sombres et chauds. C'est voulu, cela ressemble à la lumière réelle.

### Tests et limites
- Tests ajoutés dans `tests/regles_app.test.mjs` : soleil, phases, transitions, carte sombre. Également vérifiés : `tsc`, `expo-doctor` (20/20), les règles communes et les heures.
- Aperçu web au format iPhone : Ma côte, fiche spot (avec défilement de l'en-tête collant), bouées, page bouée, comparateur.
- **À confirmer sur iPhone** :
  - la carte : voile, mode sombre du soir, balises, fluidité ;
  - le flou réel du verre ;
  - les réglages « Réduire la transparence » et « Réduire les animations » ;
  - les panneaux et le défilement (correction de l'itération 5, pas encore validée sur l'appareil).


## 15. Ocean Glass V2 (29/11/2026) : bouées de référence, revue de René, aperçus

Demande du porteur après son test sur iPhone avec René : garder la direction D, pousser la finition (bouées en signature, Ma côte en tableau de bord, plus de finesse). **Aperçus d'abord, finition graphique seulement après validation.** Rien n'est fusionné ni publié.

### P0 : bouée de référence (corrigé)
- **Cause** : `pickRef` prenait « la plus proche EN DIRECT à 60 km ». Anglet (CANDHIS) est en direct moins d'1 h, Donostia moins de 2 h : dès 1 h d'âge, Donostia passait devant. Reproduit sur les données de production du 29/11 à 17 h 42 : 52 spots sur 214 affichaient une autre bouée que leur référence (les 23 spots d'Anglet à Erromardie → Donostia, Hendaye et la côte guipuscoane, la Biscaye, les Asturies, la Galice).
- **Règle** : référence permanente (géographique), alternative dite en clair, remplacement seulement si la référence est indisponible (détail : [regles-communes.md](regles-communes.md) §4). Même règle sur le site (`buoyRef`) et dans l'appli (`pickRefAlt`) ; le robot ne garde que la référence des Landes, inchangée.
- **Après** : 0 bascule silencieuse ; 48 spots gardent leur référence avec une alternative dite ; 4 spots de Galice affichent une alternative car Cabo Silleiro est muette depuis le 21/11.
- **Affichage** : fiche spot (« ALTERNATIVE » ou « En direct aussi : Donostia… »), écran Bouées (référence / alternative en tête des voisines), Ma côte (« Alt. » ; l'alternative complète viendra avec la nouvelle carte de Ma côte, la pastille actuelle la tronquerait), site (« En direct aussi : … » sous la bouée).
- **Références auditées, non modifiées, à arbitrer** :
  - Landes sud (Saint-Girons à Tarnos) : Gascogne à 320–333 km (D9), alors qu'Anglet est à 9–51 km ;
  - Oléron (Le Douhet, Les Boulassiers, Les Huttes, Vert Bois, Grand Village) : Bilbao-Vizcaya à 285–295 km, quasi à égalité avec Gascogne ; aucune bouée côtière à moins de 130 km ;
  - Le Sillon (Saint-Malo) : Gascogne à 446 km ;
  - Royan, Pontaillac, Nauzan : Cap Ferret à 113 km.
- **Limite** : une bouée sans hauteur (`hs` absent) n'est pas proposée, donc ne peut pas être la référence (cas rare, commentaire dans `rules.ts`).

### Revue technique de René (PR #23, 28/11) : correctifs
1. **Balises animées** : plus aucune animation dans un repère de carte (`Beacon still`) ; `tracksViewChanges` n'est plus maintenu pour les bouées en direct. La pulsation reste dans les fiches. L'A/B de performance demandé n'a plus d'objet pour la carte.
2. **`tracksViewChanges` réactivé au déplacement** : chaque repère ne se recapture que si SON aspect change (`useTrack` : taille, valeurs, favori, mode) ; le changement de thème de carte recapture tout. Le masquage d'autres repères pendant un déplacement ne réveille plus toute la carte.
3. **Mémo `useAmbiance`** : le calcul utilise les mêmes coordonnées quantifiées (0,25°) que la clé du mémo.
4. **Jour solaire** : `sunTimes` prend la date solaire du lieu (UTC + longitude / 15 h) au lieu de la date UTC. Choisi plutôt qu'un fuseau IANA : indépendant de l'heure d'été, et le lever comme le coucher y tombent toujours. Test : Hossegor, Supertubos, Zurriola, de 23 h à 2 h et à midi (heure locale), les 31/12, 01/01, 29/03, 25/10 et 15/07 (l'ancien code échouait sur 15 de ces cas).
- Non testé automatiquement : le hook `useAmbiance` lui-même (pas de moteur de rendu React dans les tests).

### Aperçus haute fidélité (canevas « Ocean Glass V2 — aperçus »)
Six écrans iPhone 15 Pro sur données réelles du 29/11 (prévision de 17 h, bouées de 16 h) : carte de jour régionale et locale, carte au crépuscule, Ma côte (Le VVF, La Gravière, Lacanau), fiche Le VVF, Bouées. Propositions principales :
- **pictogramme de bouée** (coque, bande, mât, feu, ligne d'eau) en or sur abysse ; trois tailles selon la place (signature, compacte, pictogramme) ; halo statique pour « en direct », sans halo pour « récente », estompé pour « ancienne », contour gris pour « indisponible » ;
- **mer = mesures, terre = prévisions** : pastilles des spots côté terre ; priorité anticollision bouée > favori > spot ; rien sous les commandes ;
- crépuscule : lueur venue de l'ouest-sud-ouest (là où le soleil se couche sur l'océan) et quelques reflets statiques, au lieu d'un dégradé uniforme ;
- Ma côte : courbe 48 h sur échelle commune 0–3 m, nuits ombrées, flèches de vent colorées par catégorie, bouée de référence sur sa propre ligne (jamais posée sur la courbe) ; bandeau « océan au couchant » à la place du grand cercle ;
- fiche spot : la bouée de référence remonte juste sous les conditions ;
- Bouées : 24 h mesurées en courbe dorée, âge jamais tronqué (le sous-titre se coupe avant l'âge).
- **Expo Go** : tout ce qui est montré (react-native-svg, expo-linear-gradient, expo-blur ; Liquid Glass natif iOS 26 via `expo-glass-effect`, inclus dans Expo Go, repli en vue normale). **Development build + MapLibre** : fond de carte à nous (eau teintée, relief sous-marin), symboles et collisions natifs, lueur posée sur l'eau. Onglets natifs (`expo-router/native-tabs`) : compatibilité avec Expo Go non documentée, barre maison conservée.

### Tests
`tsc` ; `regles_app` (dont le cas réel du VVF, les références et alternatives, le jour solaire) ; `regles_site` ; `test_regles` (robot) ; `heures_app`, `heures_site` ; `test_offline` (pipeline complet). Site vérifié dans l'aperçu local avec le cas du VVF rejoué (« En direct aussi : Pasaia (côte)… »).


## 16. Ocean Glass V2 implémentée dans Expo Go (29/11/2026)

Aperçus validés par le porteur, avec ces ajustements : garder l'ambition du crépuscule, la priorité visuelle des bouées et leur distinction avec les prévisions ; ne pas réduire les commandes ; fiche spot avec une mesure réelle plus compacte ; historique des bouées seulement s'il repose sur des relevés réels ; Anglet référence permanente d'Anglet et de Biarritz (déjà vrai depuis §15).

### Ce qui change
- **Design system** (`src/ocean.tsx`) :
  - `BuoyGlyph` (pictogramme de bouée) et `BuoyBadge` : halo doré **statique** en direct, sans halo si récente, estompée si ancienne, contour gris si indisponible ; aucune animation, utilisable dans un repère de carte ;
  - `Band` : lumière organique (horizon, lueur basse, reflets statiques au couchant, lignes de houle) à la place du grand cercle ;
  - `SunGlow` : lueur du soleil bas sur la carte, à l'ouest-sud-ouest au crépuscule, à l'est à l'aube.
- **Carte** (`src/MapScreen.tsx`) :
  - bouées en pictogramme, étiquette « signature » (nom, hauteur · période) quand la place le permet, sinon pictogramme seul ;
  - **priorité anticollision** : l'étiquette d'une bouée passe avant les spots et les favoris (vue « loin » inchangée : les régions gardent la priorité pour rester lisibles) ;
  - un repère sous la recherche ou sous les commandes du bas est **masqué** (avant : il restait derrière le verre) ;
  - les petits regroupements gardent le **nom de la région** (avant : seulement la fourchette) ;
  - commandes inchangées : recherche et bouton de 48 pt, sélecteur et localisation de 44 pt (pas de réduction, demande du porteur).
- **Barre d'onglets** : le trait blanc au-dessus de l'onglet actif est supprimé (reflet de la bulle). Hauteur et zones de toucher inchangées.
- **Ma côte** : courbe de houle 48 h sur échelle commune 0–3 m, dégradé sous la courbe, nuits ombrées (lever et coucher publiés), repères toutes les 6 h, flèches de vent toutes les 3 h colorées selon l'orientation, bouée de référence sur sa propre ligne avec son âge (jamais tronqué) et l'alternative dite.
- **Fiche spot** : la mesure réelle devient **une ligne compacte** sous les conditions (bouée, hauteur · période · direction, âge) ; un toucher ouvre la fiche de la bouée. La frise reste au centre.
- **Bouées** : pictogrammes dans la liste ; **âge affiché en premier** (c'est la note qui se coupe) ; historique des 24 dernières heures dans la carte de référence, **uniquement les relevés réels**, ligne coupée si un trou dépasse 3 h ; Donostia, Bilbao-Vizcaya, etc. dites « au large » (avant : « à la côte » par erreur).

### Vérifié
- `tsc` ; règles communes (appli, site, robot) ; heures.
- Aperçu web au format iPhone sur les données de production : Ma côte (3 favoris), fiche Le VVF, Bouées. Deux défauts trouvés et corrigés pendant la vérification : courbes vides (mesure de largeur absente sur le web, remplacée par un repère fixe étiré) et nuits plus claires que le jour en mode sombre.
- **Non vérifiable hors iPhone** : la carte (repères, priorité, masquage, lueur), la fluidité, le défilement des panneaux, l'ouverture du clavier dans la recherche, VoiceOver.
- `expo lint` n'était pas configuré dans le projet : son installation automatique modifiait `package.json` ; changement annulé, pas de nouvelle dépendance.

### MapLibre
Étude de faisabilité (sans migration) : [etude-maplibre.md](etude-maplibre.md).


## 17. Qualité d'exécution après le test iPhone (29/11/2026, soir)

Ocean Glass est validée définitivement. Le porteur demande de corriger les régressions, d'étudier sérieusement MapLibre, d'harmoniser les écrans sur la fiche bouée et d'ajouter de la vie sans gadget. Quatre commits distincts sur la PR #23 ; rien n'est fusionné.

### Régressions (commit `37c7ae7`)
- **Épingles rouges natives** : un repère masqué était rendu par une vue vide (ou transparente) dans un `Marker`, et iOS affiche alors l'épingle par défaut. Un repère masqué n'est plus rendu du tout.
- **Bouées qui se chevauchent** : elles sont placées d'abord, entre elles, sans chevauchement : signature, puis pictogramme, puis petit pictogramme. En dernier recours, le petit pictogramme quand même : une bouée ne disparaît jamais.
- **Prévisions illisibles à certains zooms** : une pastille « valeur seule » (couleur + valeur, 60 px) passe avant le simple point.
- **Référence** : une mesure SANS HAUTEUR retirait la bouée des candidates. Le robot (`appdata.py`), le site et l'appli faisaient la même chose : la référence changeait alors en silence (Anglet transmet parfois sans hauteur). La bouée reste maintenant la référence, dite indisponible, et l'alternative est affichée et nommée.
- **Marées de Zarautz** (spots sans port) : la courbe venait du modèle, mais aucune heure n'était annoncée (« — »). Pleines et basses mers estimées sur la courbe du modèle (parabole sur 3 heures), marquées « ≈ » et sans hauteur (niveau moyen du modèle, pas le zéro des cartes).
- **Gascogne vérifiée** : relevé Météo-France de 17 h UTC publié 18 h heure de Paris, 41 min d'âge au contrôle, donc « en direct » (station horaire : en direct moins de 2 h). Pas d'erreur de fuseau. Ce qui peut dérouter : « en direct · il y a 2 h » pour une station horaire, à côté d'une bouée côtière « récente » après 1 h. C'est la règle commune des cadences, désormais dite en mots sur l'écran Bouées.
- **Défilement et panneaux** : structure vérifiée dans le code (liste en premier enfant, en-tête collant, clavier de la recherche avec `automaticallyAdjustKeyboardInsets`), sans changement. À confirmer sur iPhone.

### Carte : MapLibre (commit `bfb8fb5`)
Étude complète et prototype : [etude-maplibre.md](etude-maplibre.md), [prototype-carte/](prototype-carte/index.html). Recommandation : MapLibre + style Houlalah, OpenFreeMap d'abord, puis PMTiles auto-hébergé avant les stores. Coût récurrent de 0 à quelques euros par mois. La migration n'est pas lancée : elle demande le compte Apple développeur et un development build. La version Expo Go reste intacte.

### Harmonisation (commit `1c3d666`)
- Frise de la fiche spot : mêmes codes couleur en teinte adoucie, couleur pleine sur l'heure choisie, bordure fine.
- Ma côte : minuit en pointillé, graduations toutes les 6 h, « maint. » ; fondu du bandeau vers le fond.
- Bouées : statut en mots, coloré, plus aucun texte tronqué.
- Fiche bouée : courbe sur **48 h exactes** (24 h mesurées, 24 h prévues ; avant, du premier relevé à la fin de la prévision, jusqu'à 4 jours) ; source de la prévision dite (« prévu au spot La Grande Plage » ou « par le modèle à la bouée »).
- Verre de la navigation plus transparent, ombres plus diffuses, ombre de la bulle active adoucie.

### Micro-interactions (commit `cde0d25`)
- Apparition douce des courbes quand leurs données arrivent.
- Point « en direct » qui respire dans la mesure de la fiche spot, jamais dans un repère de carte.
- Tout est coupé par « Réduire les animations ».
- Proposé mais **pas fait**, à décider après les tests : animation de la sélection d'heure, transition partagée carte → fiche (demande une bibliothèque d'animations de navigation).

### Tests
`tsc` ; règles communes (appli, site, robot) avec les nouveaux cas (référence sans hauteur au VVF) ; heures (marées estimées) ; placement des bouées et des spots ; `test_offline`. Aperçu web au format iPhone, sur les données de production : fiche spot (clair et sombre), fiche bouée, Bouées, Ma côte. **La carte n'est vérifiable que sur iPhone.**


## 18. Test iPhone du 30/11 : recherche, finitions, passage à MapLibre

### P0 : panneaux empilés (commit `8f15fbc`)
- **Cause** : chaque appui faisait `router.push('/recherche')`, donc un nouvel écran à chaque fois. Un deuxième appui pendant l'apparition du panneau en empilait un second.
- **Correction à la racine** : recherche, fiches spot et bouée et comparateur sont déclarés **singuliers** dans la pile (`dangerouslySingular`, Expo Router 58). La pile réutilise l'écran déjà ouvert, quel que soit le bouton :
  - une seule recherche ;
  - une fiche par spot ou par bouée (spot → bouée → autre spot reste possible).
- **Vérifié dans l'aperçu web** :
  - 4 appuis enchaînés → 1 entrée. Contre-épreuve sans le correctif : 3 recherches empilées, et un retour laissait encore une recherche ;
  - recherche → fiche spot (double appui sur le résultat) → retour → carte ;
  - triple appui sur une carte de Ma côte → une seule fiche.
- **Test de non-régression** sur la déclaration des écrans.
- **À confirmer sur iPhone** : fermeture par geste, clavier, changement d'onglet pendant l'ouverture.
- Le délai de 600 ms existant sur les repères de la carte ne sert plus à empêcher l'empilement. Il évite seulement un double retour haptique.

### P1 : finitions (commit `4f3febd`)
- **Carte** : zones réservées avec une marge de 8 px (barre d'état, recherche, horodatage, sélecteur, onglets), plus « Autour de vous » et le bandeau hors connexion quand ils sont affichés. Pastille « valeur seule » avec son unité et une largeur par mode.
- **Fiche bouée** :
  - titre et fermeture sur une même ligne ;
  - statut dans les mêmes mots que l'écran Bouées ;
  - graphique séparé en **MESURÉ | PRÉVU**, la prévision des dernières 24 h en pâle pour comparer.
- **Statuts selon les sources** : mêmes seuils de cadence sur le site, l'appli et le robot (tests communs). CANDHIS : en direct moins d'1 h. Stations horaires (Météo-France, Copernicus) : moins de 2 h.
- **Ma côte et référence Anglet** : inchangées.

### P2 : cartographie (commit `1724fb4`)
MapLibre est prêt pour le development build. Expo Go ne change pas. État et marche à suivre : [etude-maplibre.md](etude-maplibre.md).

### Tests
`tsc` ; règles communes (appli, site, robot) ; heures ; paquet iOS complet. Aperçu web au format iPhone : recherche (ouvertures rapides), fiche spot, Ma côte, fiche bouée.
