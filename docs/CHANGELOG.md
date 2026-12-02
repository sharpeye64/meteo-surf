# Changelog

Évolutions significatives, de la plus récente à la plus ancienne. Le détail technique fin est dans `CLAUDE.md` et l'historique git. Tags `avant-…` = point de retour avant un chantier.

## 2 décembre 2026 — Atlantic Signature (branche de recette, non publiée)

- Nouvelle identité validée, appliquée au site sur `atlantic-signature` (`?sig=0` pour comparer). Elle couvre les polices, la carte claire et le mode sombre « Ligne de fond », les étiquettes de prévision et les bouées cerclées d'or, la phrase en clair, la marée dans le résumé, le profil du jour et un kit Instagram. [Bilan](atlantic-signature-bilan.md).
- Revue de René (soir) : phrase en clair retirée sur téléphone, profil du jour retiré (doublon de la grille et de « Mesure en mer »), « Houle · m · au large » dans la grille, bouées écartées au lieu de se chevaucher, mode sombre vérifié écran par écran (sélecteur de spot, boutons de fermeture), pages générées et images de partage alignées (style seulement : contenus, adresses, canoniques et données structurées identiques).
- Version combinée : la branche contient aussi la PR #39 (performances) et la PR #35 (mesure d'audience), pour une recette unique.

## 2 décembre 2026 — Diagnostic de performance web

- [Analyse du chargement mobile](audit-performance-web.md) et comparaison locale de quatre variantes. Le prototype sert de banc de mesure pour la revue.
- [Intégration en revue](performance-web/integration.md) de la recherche sur catalogue, de l’index cartographique et d’un cache validé par édition.
- [Stabilisation du repli météo](performance-web/integration.md#stabilisation-après-la-dernière-revue) quand les deux fichiers échouent, avec protection des dernières copies valides entre onglets.

## 2 décembre 2026 — Mesure d'usage du site (branche `claude/product-analytics`, non publiée)

- Lots 1, 2 et 4 implémentés ([détail](product-analytics.md), § 10) : bloc de mesure commun (`seo.GC_HEAD`) qui compte l'adresse sans paramètres (fin du mélange `/?spot=x` / `/spots/x/`, canoniques inchangées), 21 événements anonymes une fois par chargement, `ev/prevision` aussi sur les pages spots, bouton « Ne plus être compté » (plus aucune requête ni script GoatCounter) et page Confidentialité réécrite. Tests `tests/mesure_site.test.js` et `tests.test_mesure_audience`. [Guide GoatCounter](guide-goatcounter.md) pour le porteur. Réserves : pas de DPA proposé par GoatCounter, durée de conservation non indiquée (§ 4 bis).
- Revue finale de René (commit cf6c2d3) : `?spot=` n'est plus compté que sur l'accueil et pour un spot de la liste ; ancien appel direct de `render_v1` remplacé, et test qui interdit tout appel à GoatCounter hors du bloc commun ; test d'intégration avec le vrai `count.js` (copie figée, sans réseau) ; réserves réglementaires et décision attendue du responsable documentées (§ 4 bis).

- [Audit et plan de mesure](product-analytics.md) : GoatCounter ne compte que des pages vues ; `/?spot=x` est rangé sous `/spots/x/` (canonique lue par GoatCounter). Plan d'événements sans identifiant, rétention et North Star par repère local (exemption CNIL à confirmer), page d'avis discrète, revue hebdomadaire. (Cette première étape ne changeait pas le site ; l'implémentation des lots 1, 2 et 4 est décrite ci-dessus.)
- Nouveau test `tests.test_mesure_audience` (job `surete`) : GoatCounter seul, une fois par page, annoncé dans Confidentialité (garde-fou statique, pas une preuve de conformité).
- Revue de René : A1, événements A, opposition (prioritaire) et page d'avis validés sous conditions ; repère local (niveau B) non validé sans exemption démontrée ; méthode de rétention par cohorte corrigée ; notes d'entretiens hors du dépôt public.

## 1er décembre 2026 — SEO/GEO des régions et destinations

- [Pilotes Anglet, Biarritz et Hossegor](seo-destinations-pilotes.md). Comparatifs à date commune, repères côtiers vérifiés, marées par port et observations au large.

- [Audit des douze régions](audit-seo-regions-villes.md). Comparatifs à date commune, liens par secteur, observations horodatées et métadonnées alignées sur les informations affichées.

## 1er décembre 2026 — Pilotes SEO/GEO des spots

- Gabarit généralisé aux 214 fiches de la PR #32, avec dix repères locaux vérifiés et un [protocole Search Console](suivi-seo-spots-j7-j14-j28.md). La synthèse distingue dates de validité, génération du fichier et collecte des prévisions.

- Après relecture, les résumés distinguent l’édition des données des dates locales au rendu, et les titres conservent « Météo surf ». Le [plan commun](strategie-seo-spots.md) sépare gabarit et contexte sourcé.

- [Audit des 214 fiches](audit-seo-spots-2026-12-01.md). Les fiches pilotes Lacanau-Océan, Mundaka et Supertubos affichent des prévisions datées pour le jour et le lendemain et des repères locaux sourcés.

## 1er décembre 2026 — Pilote SEO/GEO Anglet

- Généralisation aux 22 fiches : métadonnées stables, relevés accessibles en HTML, couverture réelle dans le Dataset, horaires des prévisions et alternatives datées. Voir le [protocole de suivi](suivi-seo-bouees-j7-j14-j28.md).

- Après relecture, le graphique indique la plage réellement couverte et interrompt les séries aux heures manquantes. La fiche date le créneau des spots voisins et actualise l’avertissement de fraîcheur sans recharger.

- [Audit des 22 bouées et pilote Anglet](audit-seo-bouees-2026-12-01.md). Dernier relevé daté, navigation vers les prévisions proches, en-têtes répétés dans l’historique et couverture Dataset alignée sur les données.

## 27/11/2026

- **Règles communes site / appli, issue #4** (branche `regles-communes`, PR en revue, non publiée ; repère `avant-regles-communes`) :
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
