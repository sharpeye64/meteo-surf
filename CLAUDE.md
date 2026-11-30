> Documentation commune à tous les agents : `AGENTS.md` et `docs/` (PROJECT_CONTEXT, ARCHITECTURE, DATA_SOURCES, PRODUCT, DESIGN_SYSTEM, MOBILE_APP, SEO, DECISIONS, ROADMAP, CHANGELOG, COLLABORATION, HANDOFF). Ce fichier reste le carnet de bord technique détaillé de Claude Code. Après une évolution significative, mettre aussi à jour `docs/CHANGELOG.md`, `docs/HANDOFF.md` et le document concerné.

# Contexte pour Claude Code — le site s’appelle Houlalah (nom de domaine disponible avec le h final) (wordmark minuscule « houlalah » + trait de vague)

Prototype de site de prévisions surf (côte Lacanau → Hendaye) pour concurrencer Yadusurf. L'utilisateur
n'est pas développeur : expliquer en français, simplement, une étape à la fois.

## Architecture
- `pipeline/` (Python) : `build.py` orchestre ; `openmeteo.py`, `marc.py`, `buoy.py`, `tides.py` sont les sources.
  Toute source sauf Open-Meteo peut échouer sans bloquer la génération (erreurs listées dans `meta.errors`).
- `web/index.html` : site statique autonome (WebGL, Leaflet via jsDelivr, trait de côte embarqué). Il lit
  `web/data/forecast.json` et, à défaut, appelle Open-Meteo en direct (`loadLive`).
- `.github/workflows/update.yml` : génération environ toutes les 1 h 30 (deux séries de passages décalées, car GitHub saute des passages : 9 h de trou constaté le 11/11/2026) et publication sur GitHub Pages ; l'archive n'est écrite qu'aux heures UTC multiples de 3.
- `tests/test_offline.py` : tout le pipeline avec des sources simulées, dans un dossier temporaire (jamais `web/`), avec marques de test. À garder vert.
- Heures publiées : ISO 8601 avec décalage, heure locale du lieu (issue #2, `pipeline/timefmt.py`, `docs/heures.md`) ; site `tMs`/`tKey`/`tzParts`, appli `app/src/time.ts`. Open-Meteo écrit ses séries avec UN décalage (celui de la requête) : instant = heure − `utc_offset_seconds`.
- `tools/check_site.py` : contrôle avant publication (issue #3, `docs/securisation-publication.md`) ; le workflow génère dans `_site/` et ne publie que si le contrôle passe, depuis `main` seulement.

## Points à vérifier au premier vrai lancement (non testés en conditions réelles)
1. Noms des modèles de vagues Open-Meteo (`config.WAVE_MODELS`) : le code essaie plusieurs noms et ignore ceux refusés.
2. MARC : URL OPeNDAP (`config.MARC_OPENDAP_URLS`) et noms de variables (`marc.py` : HS/TP/FP/DIR). En cas d'échec,
   ouvrir le dataset et afficher `list(ds.variables)`, puis ajuster. Catalogue : marc.ifremer.fr / sextant.ifremer.fr.
3. Bouée 62001 : source Copernicus Marine In Situ (fichier NetCDF journalier, code 6200001, `config.GASCOGNE`), NDBC en secours
   (NDBC ne publiait plus cette bouée en novembre 2026). Période pic absente → on prend celle du modèle.
4. Marées : constantes Socoa (station REFMAR 95) et Boucau (94) ajustées sur 1 an de mesures validées 10 min
   (`tools/get_refmar.py` puis `tools/fit_tides.py`, API publique services.data.shom.fr, sans compte). Validées contre
   des mesures hors échantillon : écart d'heure moyen 5 min. `tide_offset_min` par spot reste à calibrer sur le terrain.
5. Volume d'appels Open-Meteo : environ 30 points × (1 + 4 modèles) + vent toutes les 3 h. Rester sous les limites gratuites.

## Choix de produit (décidés avec l'utilisateur)
- Public visé : surfeur confirmé du Sud-Ouest. Il se fait sa propre idée : ne pas mettre en avant d'avis sur les conditions
  (pas de « Petit/Bon » dans le haut de page ni dans la frise horaire). Insister sur la fiabilité des données :
  accord des modèles, écart mesuré avec la bouée (`pipeline/history.py`, branche git `history`), âge des mesures.
- Le « créneau favorable » (réglages des spots, jamais validés sur le terrain) reste discret : trait doré dans la frise.
- Plus aucun mot de qualité ni couleur de qualité nulle part (liste des spots, carte, spots proches : taille et accord des
  modèles seulement). La section « La semaine » du bas a été retirée (doublon du bandeau du haut). Le tri du sélecteur de
  spot se fait par taille. Le score interne (`h.score`, `day.sc`) existe encore pour le trait doré, mais ne s'affiche plus.

- Bandeau « L'équipement idéal » : on annonce seulement un TYPE de planche (Mid-length, Groveler, Shortboard, Step-up, Gun),
  avec une fourchette de longueur et de volume (table `GEAR` dans `web/index.html`), choisi d'après la puissance de la houle
  (taille × période × exposition) puis ajusté au poids (liste déroulante, mémorisée). Pas de marque ni de modèle : l'utilisateur
  ne veut pas de précision excessive. Les coefficients litres/kg sont des repères, pas une norme.
- Le trait doré « créneau favorable » de la frise horaire est désactivé (`winA=99,winB=-1`) : on y réfléchira plus tard.
  Le score interne (`h.score`) existe encore mais ne s'affiche plus.
- Bas de page : « Marées de la semaine » (horaires, coefficient, lever/coucher du soleil sur 7 jours) a remplacé « Le spot »,
  qui répétait le haut de page. « Fiabilité des données » est le dernier bandeau (2 cartes courtes, pas de « sources »).
- Bandeaux Vagues / Vent / Marée du haut de page : icône fine + valeur + pastilles ; la marée a sa courbe du jour en fond de
  carte avec un point à l'heure choisie (hauteur interpolée). Pas de ligne « jour · heure · soleil » ni de bouton webcam texte :
  la webcam est une icône à côté de l'étoile.

## Logo
- Le logo est celui FOURNI par l'utilisateur (`brand/logo-source.webp` : un « h » dont l'arche devient une houle, avec le mot
  « houlalah » en dessous). Il ne faut PAS le redessiner : `tools/trace_logo.py` le vectorise fidèlement (calque de contour,
  sans retouche) vers `web/brand/` (`symbol.svg`, `wordmark.svg`, `lockup.svg`, `lockup.png`), puis `tools/brand_assets.py`
  produit `favicon.svg`, `apple-touch-icon.png` et `icon-512.png`. `tools/make_og.py` colle `lockup.png` dans `web/og.png`.
  En-tête et pages de spots utilisent `brand/symbol.svg` + `brand/wordmark.svg`. Couleur d'origine : sable #E9C694.
  Pour changer de logo : remplacer `brand/logo-source.webp`, relancer `python -m tools.trace_logo`, `tools.brand_assets`, `tools.make_og`.
- Anciennes pistes (redessinées par Claude : rond et houles, boussole, aileron, h en trait) abandonnées.
- À faire côté juridique : recherche d'antériorité « Houlalah » sur la base de marques de l'INPI avant de s'y installer ; un
  logo généré par IA est difficile à protéger.
- Direction artistique : pistes présentées (Profondeur sombre, Papier de mer clair, Signal technique, thème à deux faces) ; à
  confirmer avec l'utilisateur. Il a demandé d'abandonner les maquettes : ne rien appliquer sans demande.

## SEO
- `pipeline/seo.py` (appelé par `build.py`, jamais bloquant) écrit `web/spots/<slug>/index.html` (une page par spot avec vrai
  texte, tableau des 7 jours, JSON-LD, balises canonical/Open Graph, spots voisins), `web/spots/index.html` (index par région),
  `web/sitemap.xml`, `web/robots.txt`. Ces fichiers sont générés (ignorés par git) et publiés avec le site.
- L'adresse publique est https://houlalah.fr (`config.SITE_URL`, variable `METEO_SITE_URL` dans `.github/workflows/update.yml`, fichier
  `web/CNAME`). Le DNS et le domaine personnalisé dans Settings > Pages sont réglés à la main par l'utilisateur. Les pages de spots mènent à `./?spot=<slug>` (le site lit ce
  paramètre, met à jour le titre de l'onglet et l'adresse selon le spot).
- `pipeline/pages.py` génère 3 pages de contenu (`/comment-ca-marche/`, `/mentions-legales/`, `/confidentialite/`), listées dans le
  sitemap et liées dans le pied de page avec les 58 pages de spots (liens classiques, que Google peut suivre). Les mentions légales
  gardent l'éditeur anonyme (LCEN art. 6 III 2) et citent l'hébergeur GitHub ; le contact est contact@houlalah.fr, ADRESSE À CRÉER
  (redirection e-mail chez le registrar). À relire si on ajoute un outil de mesure d'audience, une pub ou un compte utilisateur.
- À faire quand le domaine est branché : déclarer le sitemap dans Google Search Console / Bing Webmaster, image de partage
  (og:image), vérifier les Core Web Vitals (l'océan WebGL est lourd sur mobile).

- Haut de page = OCÉAN ANIMÉ (WebGL, shader dans `oceanBuild()`), voulu par l'utilisateur : ciel et mer qui bougent, soleil sur un
  arc symbolique de gauche à droite (`sunVec`, jamais hors cadre) qui glisse du lever vers l'heure actuelle au chargement,
  rayons, reflet, lune et étoiles la nuit, arc pointillé (`drawArc`). Sans arbres ni montagnes : l'utilisateur a trouvé les
  décors dessinés « cheap » (ils ont été retirés).
- Bouée de mesure de la houle posée sur l'eau, dessinée DANS le shader (`buoy()` : coque jaune en dôme, bande noire, panneau
  solaire, mât, lanterne qui éclate toutes les 5 s, reflet dans l'eau déformée, écume autour de la coque). Elle monte, descend
  et s'incline avec la houle : `swellAt()` (JavaScript) recalcule les 3 trains de houle de `waves()` (GLSL) pour donner sa
  hauteur et sa pente. Si on change les constantes des vagues dans le shader, les changer AUSSI dans `swellAt()`, sinon la
  bouée flotte à côté de l'eau. Position : 46 m devant, à 72 % de la largeur (entre le texte et la boussole).
  Une étiquette (`buoyLabelHtml`) affiche sa VRAIE dernière mesure (bouée Gascogne via Copernicus : hauteur, direction, âge) ;
  la taille de la bouée et son mouvement, eux, ne dépendent pas de la mesure. Les données Copernicus ont souvent 12 à 30 h
  de retard : l'étiquette passe en gris au-delà de 6 h. Flottante à côté de la bouée sur ordinateur, dans le flux sur mobile.
- RÈGLES ANTI-BLOCAGE (l'ancienne version bloquait la page après quelques clics ; ne jamais les enfreindre) :
  1. UN SEUL canvas, `#ocean`, hors de `#app`, créé une fois par `oceanInit()` ; `render()` ne le recrée jamais.
  2. Une seule boucle `oceanLoop` : 30 images/s max, en pause si la page est cachée ou hors écran.
  3. Qualité adaptative : si la moyenne dépasse 52 ms par image, la résolution baisse par paliers, puis l'eau se fige.
  4. Pas de `backdrop-filter` sur les éléments du haut de page (reflouter chaque image coûte très cher).
  5. Le fond de page (`html`) doit porter le dégradé et `body` rester transparent : sinon le fond du `body` se peint
     par-dessus le canvas (z-index négatif) et l'océan disparaît.
  Test à refaire après toute modif du fond : 60 `render()` d'affilée => toujours 1 canvas, même contexte WebGL.
- Webcams : liens externes seulement (`CAMS` dans index.html), jamais d'intégration ni de rediffusion (conditions d'utilisation
  des tiers). Sources : pages Surf-Forecast par spot, Quiksilver pour Saint-Jean-de-Luz et Hendaye ; pour les autres spots,
  « webcam la plus proche » à moins de 15 km. Tourisme Landes (officiel) bloque les vérifications automatiques : non utilisé.
  Les caméras sont gérées par des tiers et peuvent être hors ligne : le dire.

- Encadré « La bouée » (ex-radar) : bascule entre la bouée Gascogne (62001, au large, Copernicus, retard de plusieurs heures) et la
  bouée CANDHIS la plus proche du spot (Cap Ferret 03302, Anglet 06402, Saint-Jean-de-Luz 06403 ; mesures toutes les 30 min),
  nommées par leur NOM (pas « large / côte »). Carte de gauche : hauteur en grand, période, direction (flèche), eau, fraîcheur,
  barres « mesuré / prévu ». Carte de droite : courbe des 48 h, mesure contre prévision. `pipeline/candhis.py` lit les pages
  publiques (1 requête par bouée, relancée une fois, heures TU converties en heure de Paris). Licence Ouverte Etalab 2.0, mesures
  temps réel non validées (dit dans l'info-bulle et le pied de page). Allosurf et sites similaires : ne pas utiliser.
- Fraîcheur de la bouée Gascogne (CORRIGÉ le 09/11/2026 après lecture de `index_latest.txt` de Copernicus) : Météo-France ne livre qu'UNE
  fois par jour, vers 21 h 50 UTC (≈ 23 h en France), avec des données jusqu'à ~20 h UTC du jour même. La dernière mesure a donc entre 2 et
  26 h (14 h en moyenne). Pas de fichier intra-journalier, pas d'API ouverte Météo-France pour la 62001 ; sites tiers (Allosurf,
  surf-report, Meteociel, Surf-Forecast) non utilisables. Variables : VGHS (Hs), VEMH, VGTA, VTPK et VDIR (douteux) : période du modèle.
- BOUÉES FRAÎCHES DANS LE MÊME PRODUIT COPERNICUS (vérifié le 09/11/2026, retard ≈ 30 à 45 min, fichiers horaires `IR_TS_MO_<nom>_AAAAMMJJ.nc`
  dans le même dossier `latest/AAAAMMJJ/`) : Puertos del Estado « 6200024 » = bouée du large Bilbao-Vizcaya (43,65 N, 3,04 O ; VHM0, VTPK, VMDR,
  VPED), Euskalmet « Donostia-buoy » (43,57 N, 2,01 O), Puertos del Estado « Bilbao-coast-buoy » et « PasaiaII-coast-buoy ». Mesures
  cohérentes avec nos bouées côtières (≈ 0,8 m, 4 s, secteur S-SE le 09/11). Licence : données Copernicus Marine, mention « Puertos del Estado,
  Euskalmet, via Copernicus Marine ». FAIT le 09/11/2026 : `pipeline/ibi_buoys.py` les récupère (+ prévision des modèles au point, archive côtière) ; « La bouée » propose Gascogne, Bilbao-Vizcaya, Donostia (si < 80 km du spot) et la bouée CANDHIS la plus proche ; par défaut, la plus proche dont la mesure a moins de 6 h, sinon la plus fraîche (`pickBuoy`). Les bouées CANDHIS sont
  aussi dans ce produit (6200064 Cap Ferret, 6200066 Anglet, 6200079 Saint-Jean-de-Luz) avec le même retard court.
- Mesure réelle affichée à côté de la prévision (demande de l'utilisateur, 09/11/2026) : une pastille `meterHtml()` juste sous le grand chiffre du
  haut de page (« MESURE RÉELLE AU BORD · 0,6 m · 4 s · SSE · Bouée Cap Ferret · à l'instant », lien vers « La bouée »), sur ordinateur et
  mobile, avec la bouée choisie par `pickBuoy` (la plus proche dont la mesure a moins de 6 h). L'utilisateur NE veut PAS la mesure sur la frise
  horaire (essayé puis retiré). Priorité géographique : côte atlantique française (là où sont la majorité des surfeurs et des spots) ; pas
  d'heure d'arrivée de la houle ; le but est que la donnée mesurée soit claire et fiable, à côté des prévisions.
- ATTENTION (retour de l'utilisateur) : la hauteur affichée (modèles près du spot ou bouée au large) n'est PAS la taille des vagues
  au bord. À hauteur égale, une houle longue (14 s) arrive bien plus grosse et plus puissante sur la côte qu'une houle courte (7 s).
  Toujours montrer la période avec la hauteur, dire « au large » / « à la bouée », et ne jamais présenter la hauteur de la bouée comme
  la taille au spot. Les info-bulles « taille » et « période » et la phrase sous la bouée (`whyText`) le disent. `h.Heff` (hauteur ×
  exposition × facteur de période) ne sert qu'au choix de la planche et n'est pas affiché. Piste : apprendre, avec l'archive des
  bouées côtières CANDHIS, une vraie relation hauteur/période → taille au bord par spot, avant d'afficher une « taille au bord ».
- Archive côtière (démarrée le 09/11/2026) : à chaque passage, `history.record_coast` garde les mesures horaires des 3 bouées CANDHIS
  (hauteur, Hmax, période, direction, eau : `history/coast_obs/`) et la prévision au même point (hauteur, période, direction sur 96 h :
  `history/coast_runs/`). Bilan : `python -m tools.coast_report history/`. Objectif : après ≥ 30 jours, apprendre par bouée la relation
  prévu (hauteur, période) → mesuré près du bord, puis seulement afficher une « taille au bord ». Ne rien afficher avant validation.
- Archive v2 (issue #1, `pipeline/archive.py`, `docs/archive-modeles.md`) : `history/buoy_runs/AAAA-MM.jsonl`, une ligne par heure d'archive (sans doublon) : modèles un par un, MARC (≤ 6 km), mélanges brut et corrigé (`pipeline/melange.py`, même calcul que la prévision publiée), cycle des modèles lu dans les métadonnées Open-Meteo (jamais inventé), heures avec décalage. 5 requêtes groupées (22 bouées), via le cache. Les anciens fichiers (`runs/`, `coast_runs/`) gardent leur format ; leurs doublons d'avant sont ignorés à la lecture.
- Haut de page : une seule pastille de fiabilité en mots simples (« Prévision fiable / assez fiable / incertaine », info-bulle), plus
  de « Accord des modèles », de « 4 modèles de houle… », de « Fiabilité mesurée… » ni de bouton « Lancer la journée ».

- Mobile : pas d'accord des modèles, pas de pastille bouée dans le haut, pas de boutons « Comparer / Lancer la journée » ;
  la légende sous la frise horaire est supprimée partout (seul l'avertissement sur le vent AROME/ICON reste). Le choix du poids est
  supprimé : la planche n'affiche plus de volume (il dépend du poids). Idée à reprendre : version « Light » et version « Pro »
  (comparaison des modèles, volume selon le poids, lecture de la journée) pour ceux qui veulent aller plus loin.

- 09/11/2026 : bandeau « L'équipement idéal » (planche et combinaison) RETIRÉ à la demande de l'utilisateur (inutile) ; pastille « Prévision
  fiable / assez fiable / incertaine » du haut de page RETIRÉE ; le nom du spot est grand (Unbounded, clamp 24-40 px), la taille des vagues plus
  petite (clamp 30-50 px). Code de la planche (`GEAR`, `gearBoardHtml`) et `trustHtml` encore présent mais plus affiché.

- 09/11/2026 : API Météo-France « Données d'observation » v2 VÉRIFIÉE avec la clé de l'utilisateur (en-tête `apikey`, base
  `https://public-api.meteofrance.fr/public/DPObs/v2`, paramètre `format=json` obligatoire). `/liste-bouees` = 24 h d'historique horaire de TOUTES
  les bouées ; `/bouees` = dernière mesure de toutes (les filtres `id_bouee` et `date` sont ignorés). Gascogne : `geo_id_wmo` « 6200001 » ; champs
  `haut_vag` (m), `per_moy_vag` (s, période MOYENNE, pas la période pic), `dir_vag` (°), `tmer` (K), `validity_time` (UTC), mesure ≈ 1 h de retard.
  `pipeline/meteofrance.py` + `buoy.load()` : Météo-France prioritaire, complété par Copernicus pour l'historique ; sans clé, retour à Copernicus.
  La clé = secret GitHub `METEOFRANCE_APIKEY` (jamais dans le dépôt). La période affichée reste celle du modèle (`period_used`).

## Pistes suivantes
- (FAIT, voir plus haut) Gascogne plus fraîche : l'app La Bouée affiche une mesure vieille de 1 h 10 « via Météo-France ». Piste : API officielle Météo-France « Données
  d'observation », endpoints `/liste-bouees` et `/bouees` (mesures horaires à H + 10 min, id à 7 chiffres, compte gratuit sur
  portail-api.meteofrance.fr, jeton OAuth2). Non testable sans clé : `tools/meteofrance_probe.py` (à lancer par l'utilisateur) imprime la structure
  des réponses ; ensuite écrire `pipeline/meteofrance.py`, avec la clé dans un secret GitHub (`METEOFRANCE_TOKEN`), jamais dans le dépôt.
- API CANDHIS officielle : jeton sur demande à candhis@cerema.fr (base https://candhis.cerema.fr/API/v1/, guide PDF `04_Candhis_API_v1_Utilisateur`).
- Archive côtière en cours (voir plus haut) : à exploiter avec `tools/coast_report.py` après ≥ 30 jours, pour une vraie « taille au bord ».
- Clé d'API CANDHIS officielle (demande par mail à l'équipe Candhis) pour remplacer la lecture des pages publiques.
- Coefficient de marée, calibration `tide_offset_min` par spot, réglages de spots validés sur le terrain.
- Statistiques publiques de fiabilité (écart prévision / bouée).

- 09/11/2026 : HAUT DE PAGE « STYLE LISTE » publié (tag `avant-design-c` = ancienne version, pour revenir en arrière : `git checkout avant-design-c -- web/index.html`). Structure : nom du spot, grand chiffre + mini-boussole en anneau
  (`compassMini`, houle = point blanc, vent = point creux turquoise, période au centre), carte de la bouée en sable plein (`meterHtml`, « EN DIRECT » si mesure < 2 h),
  liste Vent / Marée (courbe intégrée, le point passe au centre de la courbe : la marge de `.tideline` est remise à 0), semaine en barres horizontales (`weekRow`). Plus de cartes
  Vagues, plus de ligne « Journée », « Mer du vent », « Houle secondaire ». IMPORTANT : la hauteur du haut de page doit rester CONSTANTE (lignes à hauteur fixe, textes sur une
  ligne) : l'océan WebGL est redimensionné à chaque changement de hauteur, ce qui fait saccader l'animation. Pied de page : liste des 58 spots dans un `<details>` (liens toujours dans le HTML).


## Accueil « carte de la côte » (branche accueil-carte)
- `web/index.html` : superposition `#home` (fonctions `home*`), affichée à la première visite (sans `?spot=`, sans favori, `localStorage.homeSeen` absent) ou au clic sur le logo. Carte MapLibre (jsDelivr) + fond OpenFreeMap, chargée seulement quand l'accueil s'ouvre.
- Les points = houle prévue à l'heure actuelle ; les pastilles sable = bouées avec mesure réelle ; un trait pointillé relie le spot à la bouée choisie par `pickBuoy`. Le bouton « Ouvrir la prévision complète » appelle `go(i)`.
- Repère de retour : tag git `avant-accueil-carte`.

## Pages bouées (branche pages-bouees)
- `pipeline/bouees.py` (appelé par `seo.generate`, jamais bloquant) écrit `web/bouees/index.html` et `web/bouees/<bouée>/index.html` (Cap Ferret, Anglet, Saint-Jean-de-Luz, Bilbao-Vizcaya, Donostia ; fichiers générés, ignorés par git, ajoutés au sitemap). Page = carte (MapLibre chargée quand elle devient visible) + « Relevé actuel » sable + courbe 48 h (mesuré / prévu) + 12 derniers relevés (le reste dans un `<details>`) + spots autour (espacés de 4 km) + bouées voisines. L'âge de la mesure est recalculé dans le navigateur.
- Liens : encadré « La bouée » de l'app et fiche bouée de l'accueil → `bouees/<slug>/` ; page de spot → « Bouée la plus proche ». Pas de page Gascogne (mesure trop ancienne, au large).
- Idée en attente : archiver les mesures pour des records / moyennes (aujourd'hui seulement 48 h par bouée).

## Points des spots sur la carte (branche points-sur-sable)
- `pipeline/spots.json` et la copie `SPOTS` de `web/index.html` ont deux champs d'AFFICHAGE `mlat`/`mlon` : le point du spot ramené sur le trait de côte (OpenStreetMap `natural=coastline`, plus proche point, calcul fait une fois). Les prévisions, marées et distances gardent `lat`/`lon` d'origine. Belharra (récif au large) n'a pas de `mlat`/`mlon`. L'accueil et les pages bouées utilisent `mlat ?? lat`. Si on ajoute un spot, calculer ses `mlat`/`mlon`.

## Choix de la bouée de référence d'un spot (mêmes règles site / appli / robot)
- Règle générale depuis le 29/11/2026 (site `buoyChoices` + `buoyRef`, appli `app/src/rules.ts` : `candidates` + `pickRefAlt`, `docs/regles-communes.md` §4) : RÉFÉRENCE PERMANENTE (Landes D9, sinon la plus proche), jamais remplacée en silence ; alternative dite en clair (« En direct aussi : … ») ; l'alternative n'est affichée à sa place que si la référence est indisponible. L'ancienne chaîne (Landes < 6 h, plus proche en direct < 60 km, < 6 h, plus fraîche) sert à choisir l'alternative (`pickAuto` / `pickRef`). Mêmes cas testés sur le site, l'appli et le robot (`tests/regles_communes.json`).
- Bouée abritée : `BUOY_ONLY = {'Saint-Jean-de-Luz': ['Sainte Barbe']}` (dans la baie, derrière les digues) dans `pipeline/config.py`, `app/src/data.ts` (`buoyFits`) et `web/index.html` (`nearestCoast`). Elle ne sert qu'à Sainte-Barbe, y compris dans les pages bouées et les données de l'appli.
- Landes (demande de l'utilisateur, 18/11/2026) : bouée PAR DÉFAUT, sans retirer les autres. Cap Ferret pour le nord, jusqu'à 70 km (`LANDES_CF_KM` : Biscarrosse, Mimizan, Contis, Cap de l'Homy), la Gascogne pour les autres (Saint-Girons à Tarnos), si la mesure a moins de 6 h. Site : `prefRank` + `pickBuoy` (la bouée de référence est gardée même au-delà des 5 plus proches, et Cap Ferret est toujours proposée au nord des Landes) ; appli : `prefBuoy` dans `app/src/data.ts`. Ne PAS interdire Anglet ni les bouées espagnoles (essai annulé : l'utilisateur voulait un défaut, pas une interdiction).
- Site : le choix fait à la main est retenu PAR SPOT (`localStorage.radarViews`, objet nom du spot → bouée). L'ancien choix unique (`radarView`) imposait Anglet à tous les spots ; il est effacé au chargement.
- Gascogne : Météo-France ne donne que la période MOYENNE (`per_moy_vag`). Elle est rangée dans `latest.tm` (jamais dans `tp`) et l'appli l'écrit « 9 s moy. » / « Période moy. » (`perTxt` dans `app/src/data.ts`). Le site, lui, affiche toujours « ≈ X s période estimée » (période du modèle, `period_used`).
- Bouée absente d'un passage (demande de l'utilisateur, 23/11/2026) : `build.keep_silent` la reprend dans l'archive (`history.coast_rows`, branche `history`) au lieu de la faire disparaître. Dernière mesure de moins de 48 h (cas fréquent : le site CANDHIS ne répond pas, vu le 23/11) : bouée normale avec ses 48 h archivées. Plus ancienne : `silent: true`, `obs: []`, 30 jours au plus ; site « Pas de mesure depuis le 18/11 » en gris, appli « pas de mesure depuis le 18/11 » grisée, jamais choisie par défaut, exclue des pages Google (`seo.py`). L'archive n'est écrite qu'un passage sur trois : la mesure reprise peut avoir jusqu'à 3 h.
- Anglet (CANDHIS 06402) transmet par moments très mal (18/11/2026 : 9 relevés sur 96 en 48 h, direction et eau presque jamais) ; Copernicus a le même trou. Ce n'est pas un bug du robot : vérifier la page publique CANDHIS avant de chercher une erreur.

## Appli mobile (dossier `app/`, publiée sur main le 18/11/2026, pas encore sur les stores)
- Expo SDK 58, React Native, TypeScript ; lire `app/AGENTS.md` (docs Expo versionnées, `npx expo install`). Polices Unbounded et Manrope (`F` dans `app/src/theme.ts`). Vérifier avec `npx tsc --noEmit` dans `app/`.
- Données : `EXPO_PUBLIC_DATA_URL`, par défaut `https://houlalah.fr/data/app` (fichiers écrits par `pipeline/appdata.py` : `index.json`, `spots/<slug>.json`, `bouees/<slug>.json`). Les tests (`python -m tests.test_offline`) écrivent dans un dossier temporaire (`METEO_OUT_DIR`, issue #3) et ne touchent plus `web/`.
- Tester sur l'iPhone avec Expo Go : `& "C:\Users\andre\Downloads\meteo-surf\meteo-surf\app\tester-sur-telephone.ps1"` dans un onglet du panneau Terminal (chemin complet : le terminal s'ouvre un dossier plus haut). Données de PRODUCTION par défaut ; `-Local` = fichiers du PC (`tools/serveur_local.py web 8766`, avec CORS), qui peuvent dater de la veille (cause des captures « anciennes » du 28/11). Puis Metro (port 8082, réseau local, `--clear`) ; fermer l'onglet arrête tout. Le PC et le téléphone doivent être sur le même Wi-Fi. Aperçu web : configuration `appli-web` (port 8081) de `.claude/launch.json` (la carte n'existe pas en web).
- Branche `appli-experience` (chantier #8, non fusionnée) : Expo Router (`src/app/`), état partagé `src/store.tsx`. Onglets Carte (`MapScreen.tsx`, carte seule), Ma côte (`MaCote.tsx`), Bouées (`BuoyScreens.tsx`) dans une pilule flottante (`TabBar.tsx`) ; fiches `spot/[slug]` (`SpotSheet.tsx`, grande frise) et `bouee/[slug]` en panneau natif `formSheet` ; `recherche` (`Search.tsx`), `comparer` (`Comparer.tsx`). Détail : `docs/MOBILE_APP.md`.
- Mode sombre automatique (suit le téléphone, `userInterfaceStyle: automatic`) : deux palettes de mêmes clés dans `theme.ts`, feuilles de styles via `themed(() => StyleSheet.create(...))`. Toute nouvelle couleur passe par `C` (jamais de couleur en dur), sinon elle casse en sombre. Repère : tag `avant-mode-sombre`.
- Icône et écran de démarrage « A · Nuit » (h sable sur fond nuit #0A1114) : `python -m tools.app_icons` les tire du logo fourni (sans le redessiner). Expo Go n'affiche ni l'icône ni l'écran de démarrage : il faut une vraie version installée.
- Prochaines étapes (décidées avec l'utilisateur) : compte Apple développeur (99 $/an) puis vraie version installée sur l'iPhone ; ensuite alertes de houle et widgets (ils en ont besoin), puis publication sur les stores. Pour Android en vraie version, installer `expo-system-ui` (mode sombre automatique), avec l'accord de l'utilisateur.
- Webcams : liens externes seulement, comme sur le site. Un e-mail à Gosurf (intégration officielle ou partenariat) a été rédigé le 18/11/2026 ; contact@houlalah.fr est peut-être encore à créer.

## Page de prévisions V3 (branche `v3-previsions`, 26/11/2026, PAS publiée)
- Historique : V2 (branche `v2-previsions`) jugée trop dense, « dashboard SaaS » par l'utilisateur. La V3 reprend la V1 comme référence VISUELLE (clair, chaleureux, chiffres forts, couleurs vives du tableau, calendrier simple, carte bouée dorée) et la V2 comme base FONCTIONNELLE. Repères : tags `avant-v2-previsions` (V1) et `avant-v3-previsions` (V2).
- Principe : l'essentiel en trois secondes (houle, vent, bouée, tableau) ; le reste à la demande (« Détail de la houle », « Modèles », « 7 jours », « Comparer », « Voir le détail des modèles »). Ne pas rajouter de badges, d'icônes, de cartes imbriquées ni de textes d'explication.
- Code : bloc « PAGE DE PRÉVISIONS V3 » de `web/index.html` (JS avant `fitPicker`, CSS en fin de `<style>`), classes `pv-` (l'ancien CSS a des classes génériques et des identifiants qui cassent : `.hl`, `.tl`, `.live`, `.rtog`, `#cmpBtn` caché sur téléphone…). Anciennes fonctions gardées sous `*_v1` (code mort à supprimer avant publication).
- Couleurs : bleu nuit = prévisions ; DORÉ = mesures réelles des bouées uniquement. Mode sombre en OPTION (bouton lune, `localStorage.pvTheme`, `html[data-theme="dark"]`), clair par défaut. Pas de note, pas de créneau favorable, pas de recommandation.
- Captures : `captures/v2/` (avant-* = V1, apres-* = V2, v3-* et v3sombre-* = V3 ; non suivi par git).

## Trois directions artistiques (branche `directions-previsions`, 26/11/2026, PAS publiée)
- Même page V3, trois habillages pour comparer la direction artistique seulement : `?da=a` Premium Ocean (haut de page nuit marine avec lignes de houle qui dérivent, carte des prévisions qui en émerge avec un bord en vague, chiffres crème, bouée en or sur nuit), `?da=b` Surf Editorial (papier chaud, filets, titres géants, Instrument Serif italique pour la voix, sections numérotées, bandeau bouée doré pleine largeur), `?da=c` Modern Weather (grille pointillée, mono JetBrains Mono, tuiles : houle bleu nuit avec la journée en barres, bouée or plein). `?da=v3` = V3. Choix mémorisé (`localStorage.pvDA`).
- Code : bloc « DIRECTIONS ARTISTIQUES » (JS : `PV_PAL` couleurs de prévision par direction, `pvCellCss`, `pvDeco`, `pvEq`, `pvDaSwitch`) et CSS `html[data-da=...]` en fin de `<style>`. Le sélecteur flottant « Direction » est un OUTIL DE TEST à retirer avant publication, comme les polices non retenues. Le mode sombre n'a pas été redessiné pour ces directions.

## Premium Ocean retenue et publiée (26/11/2026)
- Direction A « Premium Ocean » = direction de référence de Houlalah (demande de l'utilisateur) : ne plus changer la direction artistique générale, seulement des finitions.
  `html[data-da="a"]` par défaut. B, C et V3 restent accessibles par `?da=` (outil de test, polices Instrument Serif / JetBrains Mono retirées) ; code mort `*_v1` et CSS B/C à supprimer un jour.
- Couches CSS en fin de `<style>`, dans l'ordre : V3, DIRECTIONS, FINITIONS, PREMIUM OCEAN FINITION, RETOUCHES, DÉTAILS ET MOBILE.
- Téléphone (≤ 640 px) : frise horaire bord à bord (`.pv-scw` autour de `#pvScroll`), colonne fixe de pictogrammes de 28 px (texte masqué, unité dessous, bulle au toucher `.pv-ltip`, `aria-label`), barre de défilement masquée, fondus aux bords (`pvScrollEdges`), centrage sur l'heure à l'ouverture (`pvCenterHour`, la position est gardée quand on change d'affichage). Sept jours sur toute la largeur. Bureau inchangé.
- Sélection horaire : `#pvSel` glisse par `transform` (`markHour`), pastille sur l'heure ; point de marée `#pvTdot` ; pleine/basse mer marquées (`.pv-tp`).
- Vert animé = UNIQUEMENT une mesure de bouée de moins d'1 h (site `pvFresh`, pages bouées `is_fresh` dans `pipeline/bouees.py`). Le point « Maintenant » est crème.
- Haut de page : `data-sky` (aube, jour, crépuscule, nuit) selon l'heure de Paris et le soleil du spot (`pvSky`), très léger.
- Pages générées (`seo.py`, `bouees.py`, `pages.py`) : même identité (bande nuit marine, sable, Unbounded + Manrope).
- Repères : tags `avant-finition-ocean`, `avant-retouches-ocean`, `avant-finition-mobile`.

## Accueil Premium Ocean (branche `accueil-ocean`, 26/11/2026, PAS publiée ; repères `avant-accueil-ocean`, `accueil-ocean-v1`)
- v1 (tag `accueil-ocean-v1`) jugée trop chargée par l'utilisateur. v2 = LA CARTE D'ABORD : ne pas tout afficher en même temps, le reste à la demande. Pas de lecture automatique de la frise (refusée).
- Code : bloc « ACCUEIL « PREMIUM OCEAN » v2 » de `web/index.html`, classes `ho-` (l'ancien CSS `hm-`/`hmb-` ne sert plus, à nettoyer). Points d'entrée gardés : `homeOpen`, `homeClose`, `homeWanted`, `HOME.on`, `#hmClose`, `#hmMap`, `homeLoadLib` (aussi utilisé par la carte des pages de prévisions).
- Grand écran : petit panneau flottant de 340 px centré à gauche (titre, recherche, zones, « Mes spots » replié, 3 bouées puis la liste à la demande, sans barre de défilement visible) ; fiche spot ou bouée dans ce panneau. En haut à droite : Houle / Période / Vent + bouton bouées + petite légende en paliers. En bas : sélecteur compact (7 jours + heure).
- Téléphone : carte plein écran ; en haut logo, favoris, menu, recherche (résultats en liste déroulante), zones Tous / FR / ES / PT ; en bas une barre (donnée affichée, bouées, nombre de bouées) et le jour (‹ Aujourd'hui · 18h ›). Fiches (spot, bouées, favoris, donnée, menu) = une carte posée au-dessus, à la demande, fermée par la croix ou en touchant la carte. Plus de panneau inférieur permanent.
- Carte : positron recoloré (`homeMapTheme`), marqueurs à l'échelle `PV_PAL.a` (`pvCellCss`), regroupement à l'écran (`homeCluster`) : le groupe garde la pastille la plus haute, en pile discrète, sans compteur. Bouées bleu nuit et or, vert animé seulement < 1 h ; compteur « en direct » (< 1 h) ou à défaut « récentes » (< 3 h).
- Données : prévisions déjà chargées (aucun appel en plus) ; les bouées restent la mesure actuelle, en retrait quand l'heure choisie est future.
- Finition (tag `accueil-ocean-v2` = avant) : bouées en direct (< 1 h) avec halo doré qui respire + pastille verte, récentes (1 à 3 h) avec point crème, anciennes en retrait ; anneau qui respire autour du spot ou de la bouée choisis (`.is-sel` sur l'enveloppe) ; pastilles qui glissent sous la donnée et le jour actifs (`homeInd`) ; valeurs des marqueurs renouvelées en douceur (`homeSwap`) ; houle qui dérive et grain très léger dans l'en-tête ; encart sable « Mesures en mer ». Tout s'arrête avec « réduire les animations ».
- Finition 2 (tag `accueil-ocean-v3` = avant) : panneau placé selon la largeur (`--pl:clamp(24px,18vw - 200px,300px)`, la frise et le bouton retour suivent) ; statuts des bouées = `pvFresh` partout (carte et panneau) : direct < 1 h (halo doré lent + pastille verte), récente < 3 h (point crème), ancienne < 48 h (en retrait), muette (grisée) ; regroupement plus large en vue large (`R` selon le zoom) ; une bouée posée sur un spot devient une petite pastille décalée SOUS le spot (`.is-under`), elle reste visible ; survol d'une bouée dans le panneau = son marqueur ressort (`homeBuHl`) ; frise du grand écran sur une ligne ; téléphone : les deux barres du bas réunies dans un même socle (`.ho-dock`).
- Finition 3 avant publication (tag `accueil-ocean-v4` = avant) : panneau 340 → 384 px selon la largeur (`--pw`), recherche plus lumineuse ; EN-TÊTE DYNAMIQUE (`homeHead`) : spot ou bouée choisi = son nom à la place de l'accroche, retour et étoile dans l'en-tête ; caméra avec contexte (`homeNearest` + `homeFitPts` : spot = voisins à moins de 25 km ; bouée côtière zoom 9,6 ; bouée du large zoom 7,4 avec la côte) ; retour au cadrage d'avant à la fermeture (`HOME.prevCam`, sauf toucher sur la carte) ; distance sur le trait doré (`.ho-km`) ; unités dans les marqueurs (m, s, km/h ; cachées en vue large) ; favori = petite étoile dorée ; bouée récente sans point ; carte en `z-index:0` (les marqueurs ne passent plus au-dessus des fiches) ; pictogramme « période » = chronomètre sur l'accueil seulement.

## SEO, premier lot (branche `seo-corrections`, 26/11/2026, PAS publié ; repère `avant-seo-corrections`)
- Détail et audit avant/après : `docs/audit-seo-2026-11-26.md` et `docs/seo-corrections-2026-11-26.md`.
- Accueil : la page d'un spot n'est plus construite derrière la carte (`APP_PENDING`, construite à `homeClose`) ; un seul H1 ; liens HTML vers spots, bouées, régions (`#hoXp`, menu du téléphone).
- Fraîcheur des bouées selon la cadence : houlographes CANDHIS « en direct » < 1 h, bouées horaires (Météo-France 62001, Copernicus) < 2 h ; récente < 3 × ce seuil ; ancienne < 48 h ; muette au-delà. Site : `pvLim`, `pvFresh(ageH,t,key)` ; robot : `bouees.station()`, `fresh_state()`. Titre Google « dernières mesures » si la station ne publie plus (> 6 h et pas récente), encadré « pas de mesure transmise depuis » + 3 bouées à jour voisines.
- Pages de bouées : « Bouée houlographe … » pour les 7 CANDHIS (numéros dans `candhis.STATIONS`), identifiant officiel et source sur les 22 pages, `Dataset` JSON-LD, liens vers `/spots/x/` (plus vers `?spot=`). N'écrire un exploitant que s'il est documenté (`bouees.OPERATOR`).
- Pages de spots : « Heure par heure » toutes les 3 h (avec « Pour ce spot » = vent rapporté à l'orientation, même règle que `windInfo`) et « Marées à … » (port de référence du spot) ; jamais de valeur inventée ; pas de marées pour les spots sans port (Espagne, Portugal).
- En attente : export Search Console des URL non indexées (21 groupes de spots à prévision identique), décision sur la canonique de `/?spot=` (proposition : vers `/spots/x/`).
