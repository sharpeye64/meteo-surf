# Changelog

Évolutions significatives, de la plus récente à la plus ancienne. Le détail technique fin est dans `CLAUDE.md` et l'historique git. Tags `avant-…` = point de retour avant un chantier.

## 30/11/2026

- **Revue de René** (PR #23, non fusionnée) : carte MapLibre à parité avec Apple Plans (même placement, mêmes repères accessibles, position, satellite via Apple Plans), filet de toucher sans repère masqué, MapLibre jamais chargé sur le web ; courbe pâle de la fiche bouée dite « même prévision, heures passées » ; inventaire des dépendances distantes ([etude-maplibre.md](etude-maplibre.md)).
- **Appli** (PR #23, non fusionnée) :
  - une seule recherche à la fois (écrans singuliers dans la pile, cause racine de l'empilement) ;
  - repères tenus hors des zones réservées ;
  - fiche bouée : en-tête sur une ligne, statuts unifiés, graphique MESURÉ | PRÉVU.
- **Carte MapLibre prête pour le development build** : style Houlalah, spots dessinés par la carte, bouées accessibles. Expo Go garde Apple Plans. Voir [etude-maplibre.md](etude-maplibre.md) et [appli-experience.md](appli-experience.md), section 18.

## 29/11/2026

- **Bouée de référence** (site et appli, PR #23, non publiée) : la référence d'un spot est géographique et ne bascule plus en silence quand sa mesure vieillit (le VVF passait d'Anglet à Donostia). Une bouée plus fraîche est dite en clair (« En direct aussi : … ») ; l'alternative ne remplace la référence que si celle-ci est indisponible. Voir [regles-communes.md](regles-communes.md) §4 et [appli-experience.md](appli-experience.md), section 15.
- **Appli, revue de René** : repères de carte sans animation, recapture ciblée des repères, mémo d'ambiance cohérent, jour solaire du lieu pour le lever et le coucher.
- **Ocean Glass V2** : aperçus validés par le porteur puis implémentés dans Expo Go (pictogramme de bouée et priorité sur la carte, crépuscule, Ma côte avec courbes 48 h, mesure compacte sur la fiche spot, historique réel des bouées, petits défauts corrigés). Voir [appli-experience.md](appli-experience.md), section 16.
- **Étude MapLibre** (sans migration) : bénéfices, contraintes, coûts, risques. Voir [etude-maplibre.md](etude-maplibre.md).
- **Après le test iPhone (soir)** : épingles rouges supprimées, bouées sans chevauchement, valeurs de prévision lisibles à tous les zooms, référence conservée quand la mesure n'a pas de hauteur, marées estimées pour les spots sans port, frise affinée, courbe de la fiche bouée sur 48 h exactes, statuts des bouées en mots ; prototype MapLibre (jour, nuit, profondeurs). Voir [appli-experience.md](appli-experience.md), section 17.

## 28/11/2026

- **Appli iOS, direction Ocean Glass** (PR #23, non fusionnée) : design system partagé (`src/ocean.tsx`), ambiances aube, jour, crépuscule et nuit selon le soleil local, carte et contrôles en verre, Ma côte, fiche spot, bouées, recherche et comparateur harmonisés. Les codes couleur de la frise et l'anticollision sont inchangés. Voir [appli-experience.md](appli-experience.md), section 14.
- **Appli iOS, itération 5** (PR #23, non fusionnée) : chevauchements au défilement dans les panneaux corrigés à la racine (liste en premier enfant, en-tête collant) ; anticollision de la carte étendue aux bouées et aux commandes flottantes ; échelle de la mini-frise de Ma côte. Voir [appli-experience.md](appli-experience.md), section 13.
- **Appli iOS, itération 4** (branche `appli-experience`, PR #23, non fusionnée), après le test sur iPhone et la revue de René :
  - données anciennes expliquées : le script de test servait les fichiers du PC ; il lit maintenant la production ;
  - jours et « Aujourd'hui » calculés d'après la vraie date ;
  - âge des données affiché partout ;
  - bouée de référence stable ;
  - carte à trois niveaux de lecture, sans chevauchement ;
  - Ma côte avec une frise sur 48 h ;
  - retouches de la fiche spot et de l'onglet Bouées.
  - Voir [appli-experience.md](appli-experience.md), section 12.
- **Appli iOS, chantier #8, première version fonctionnelle** (branche `appli-experience`, PR #23 en brouillon, **non fusionnée**) : passage à Expo Router ; carte seule en accueil (Houle / Période / Vent, me localiser, mémoire de la zone) ; fiches spot et bouée en panneau natif ; grande frise ; Ma côte ; recherche ; comparateur libre ; Premium Ocean ; retours haptiques ; « réduire les animations » respecté. À tester sur iPhone avec Expo Go.

## 27/11/2026

- **Appli iOS, chantier #8** (branche `appli-experience`) : audit, vision et maquettes iPhone 15 Pro (carte d'accueil, panneau à crans, Ma côte, comparer demain matin, bouée mesurée / prévue, hors connexion). En attente de validation. Voir [appli-experience.md](appli-experience.md).
- **Règles communes site / appli, issue #4** (publiée, PR #22, fusion `283e9cc`) :
  - fraîcheur des bouées selon la cadence de chaque station, qualification du vent, secteurs et bouée de référence identiques sur le site, dans l'appli et dans le robot ;
  - mêmes cas de test pour les trois ;
  - âges recalculés et données redemandées au retour dans l'appli ;
  - aucun changement visuel.
  - Voir [regles-communes.md](regles-communes.md).

- **Archive des modèles aux points des bouées, issue #1** (branche `archive-modeles`, PR #20 corrigée après la revue de ChatGPT, non publiée ; repère `avant-archive-modeles`) : modèles un par un, MARC, mélanges brut et corrigé, cycle des modèles, heures avec décalage (`history/buoy_runs/`) ; 5 requêtes groupées au lieu de 25 ; fin des passages archivés deux fois ; anciennes archives intactes. Voir [archive-modeles.md](archive-modeles.md).
- **Heures explicites, issue #2** : **publiée** (PR #17, fusion `68cac65`) après deux revues de ChatGPT. ISO 8601 avec décalage à l'heure du lieu, Portugal à l'heure de Lisbonne, lecture des deux formats (site, appli), correction du décalage unique des séries Open-Meteo. Voir [heures.md](heures.md).
- **Issue #7 publiée** (PR #12).
- **Guides SEO/GEO, issue #13** (branche de test `codex/geo-guides-audit`) — revue scientifique des trois guides et de leurs cinq schémas, corrections du comparateur en eau profonde et vérification de l’aperçu sur ordinateur et mobile. Voir [l’audit](audit-geo-guides-2026-11-27.md).

- **Quotas et cache Open-Meteo, issue #7** (publiée, PR #12) : mesure de chaque requête (dont les 429), cache des prévisions renouvelé à chaque nouveau run des modèles, vent séparé par modèle, mode dégradé signalé. Environ 3,3 fois moins d'appels, bouées inchangées. Voir [quotas-licences.md](quotas-licences.md).
- **Sécurisation de la publication, issue #3** : publiée le 26/11 au soir (PR #11, fusion `56c4c91`).

- **Liens vers les guides, issue #13** (branche `codex/seo-liens-guides`, en revue) — accès au guide depuis les mesures des bouées et le tableau de prévisions des spots.

## 26/11/2026

- **Sécurisation de la publication, issue #3** (publiée le 26/11 au soir, PR #11) : tests isolés hors de `web/`, marques de test, contrôle avant publication (`tools/check_site.py`), génération dans `_site/`, déploiement depuis `main` seulement, `health.json`. Voir [securisation-publication.md](securisation-publication.md).
- **SEO, premier lot** (publié, commit `afb3185` ; tag `avant-seo-corrections`) :
  - accueil sans la page d'un spot derrière la carte ;
  - fraîcheur des bouées selon la cadence de chaque station ;
  - pages de bouées : « houlographe », numéros CANDHIS, sources, Dataset, encadré « pas de mesure depuis », liens vers les pages de spots ;
  - pages de spots : heure par heure avec « Pour ce spot », marées de la semaine ;
  - canonique de `/?spot=x` vers `/spots/x/` ;
  - génération en heure de Paris (le robot tourne en UTC) ;
  - page de bouée qui se corrige seule si le robot s'arrête.
- **Accueil Premium Ocean** (publié ; tags `avant-accueil-ocean`, `accueil-ocean-v1` à `v4`) :
  - carte sable et mer, panneau compact, Houle / Période / Vent, sélecteur jour et heure ;
  - bouées vivantes, regroupement des spots, en-tête qui change avec la sélection, caméra avec contexte ;
  - téléphone : la carte d'abord, socle en bas, fiches à la demande ;
  - ancien style de l'accueil supprimé.
- **Pages de prévisions Premium Ocean** (publié ; tags `avant-v2-previsions` à `avant-finition-mobile`) :
  - le chemin : V2, V3, trois directions artistiques, choix de Premium Ocean ;
  - les finitions : résumé en colonnes, calendrier vertical, frise horaire pleine largeur sur téléphone, courbe de marée, sélection qui glisse, info-bulles, pages générées alignées.
- **Présentation mobile de l'accueil** publiée (commit `5944446`).

## 18–25/11/2026

- **214 spots et 22 bouées** (Espagne, Portugal, Bretagne) ; bouées muettes reprises depuis l'archive (`keep_silent`) ; bouée de référence par défaut dans les Landes ; Sainte-Barbe.
- **Application mobile Expo** publiée sur `main` (onglets, carte, bouées, favoris, mode sombre, icône « A · Nuit »).
- **Points des spots ramenés sur le trait de côte** (`mlat`, `mlon`) ; pages de bouées ; accueil « carte de la côte ».

## 9–17/11/2026

- **Bouées** : API Météo-France (Gascogne, environ 1 h de retard), bouées CANDHIS, bouées Copernicus (Bilbao-Vizcaya, Donostia…), archive côtière.
- **Mesure réelle** affichée à côté de la prévision ; haut de page « style liste » ; retrait de l'équipement conseillé et de la pastille de fiabilité.
- **Pages SEO** (spots, régions, pages de texte), sitemap, domaine houlalah.fr.

## 6–8/11/2026

- **Prototype** : robot Python (Open-Meteo, MARC, bouée Gascogne), page statique avec océan animé en WebGL, marées harmoniques REFMAR, archive prévision / mesure, nom et logo Houlalah.
