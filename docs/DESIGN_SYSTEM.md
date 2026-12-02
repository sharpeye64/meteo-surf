# Design system : Atlantic Signature

**Validée le 2 décembre 2026** par le porteur et René (« Houlalah — L'océan en clair »). Elle est implémentée pour recette sur la branche `atlantic-signature`, pas encore en ligne. Voir [le bilan](atlantic-signature-bilan.md). Elle remplacera Premium Ocean, décrite plus bas, après recette.

## Règles

- **Bleu = prévision, or = mesure réelle.** Une prévision est une étiquette rectangulaire sur pied. Une mesure est une capsule cerclée d'or avec le pictogramme de bouée. On distingue les deux à la forme, pas seulement à la couleur.
- Une mesure se dit toujours « à la bouée » ou « au large », avec sa distance, sa source et son heure.
- **Aucune note, aucun verdict, aucun conseil de session.** La phrase « en clair » répète les chiffres affichés, rien de plus. Elle n'apparaît que sur grand écran : sur téléphone, la grille horaire passe d'abord (revue de René).
- **Trois hauteurs, jamais confondues.** « Houle au large » = hauteur significative prévue par les modèles au large du spot (grille, résumé, étiquettes bleues). « Mesurée à la bouée » = observation, avec la bouée, sa distance, sa source et l'heure (or). La hauteur au déferlement n'est jamais affichée comme un chiffre ; les textes rappellent que ni la prévision au large ni la bouée ne la donnent.
- Logo inchangé (sable #E9C694). Sur fond clair, il est posé sur une pastille bleu nuit.
- La beauté ne passe jamais devant la lisibilité. Sur iPhone : contraste ≥ 4,5:1 pour le texte, boutons de 40 à 44 px.

## Jetons

| Rôle | Clair | « Ligne de fond » (sombre) |
|---|---|---|
| Fond de page | `#EEF0EE` | `#061520` + quadrillage |
| Panneaux | `#FBFBF8` | `#0B1F2C` (fiche), `#0D2231` (accueil) |
| Texte / secondaire / discret | `#0A2233` / `#33505F` / `#5E717B` | `#EAF1F3` / `#AFC3CB` / `#8AA3AE` |
| Bleu nuit (bandeaux, en-tête de fiche) | `#0A2233` | `#04111A` |
| Bleu sonde (liens, prévision, traits) | `#24607E` | `#7FB6D0` |
| **Or des mesures** | `#B07A0C` (texte `#835A04`) | `#E7B652` (texte `#EFC46A`), `#F2C66B` sur nuit |
| Marée | `#4A6A94` | `#93AEDB` |
| Carte : terres / mer | galet `#E7E4DC` / `#8DB3C6` | `#12232D` / `#071722` |

Couleurs de valeurs de la grille et des étiquettes : rampe `PV_PAL.a` (inchangée, la couleur suit la valeur, jamais un avis).

## Typographie

- **Archivo** étendue (112 %), graisses 700 et 800 : noms de spots, chiffres, titres. Variable CSS `--disp`.
- **Manrope** 400 à 800 : phrases, étiquettes, interface.
- Archivo est déclarée dans la page (deux fichiers de 36 ko), sans feuille de style externe en plus.

## Signature graphique

- **Règle de sonde** : bord gradué en haut des panneaux (un petit trait tous les 10 px, un grand tous les 50 px).
- **Carte marine** : quadrillage d'un degré et côte répétée vers le large (motif, pas une bathymétrie), coupés au-delà du zoom 9,5.
- **Bouées sans chevauchement** : sur la carte, une bouée qui couvrirait une étiquette ou une autre bouée s'écarte d'un cran (vers le large d'abord), reliée à sa vraie position par un trait doré et un point. Sa taille ne change pas.
- Transparence réservée aux commandes posées sur la carte ; pas d'animation nouvelle.

## Où c'est dans le code

Dans `web/index.html`, les blocs marqués `ATLANTIC SIGNATURE` (CSS et JS) s'activent avec `html[data-sig]`. Ajouter `?sig=0` à l'adresse affiche Premium Ocean pour comparer. Kit Instagram : `design/instagram/` (validé ; les photos authentiques sont fournies par l'équipe).

Pages générées (SEO, bouées, régions, guides) : mêmes jetons et Archivo étendue dans `pipeline/seo.py` (`CSS`), bandeau bleu nuit à quadrillage et règle de sonde. Images de partage (`pipeline/share.py`, `tools/make_og.py`) : fond bleu nuit, règle de sonde, titre en Archivo (`pipeline/fonts/Archivo.ttf`, licence OFL), pastille bleue pour une prévision, écume cerclée d'or pour une mesure.

---

# (Précédente) Design system : Premium Ocean

**Retenue le 26/11/2026** comme direction de référence de tout Houlalah : site, pages SEO et, à terme, l'application. **On ne change plus la direction générale.** On ne fait que des finitions, et seulement à la demande du porteur.

## Intention

Une **nuit marine** élégante qui s'ouvre sur un papier sable chaleureux. Du minimalisme avec du caractère. Une carte vivante, mais jamais agitée. Une interface riche, mais jamais encombrée.

## Couleurs

| Rôle | Valeur | Usage |
|---|---|---|
| Bleu nuit | `#0B1B26` | en-têtes, panneaux, boutons principaux, **prévisions** |
| Sable (fond) | `#F3EFE6` (pages), `#ECE5D5` (terres de la carte) | fond général |
| Crème (cartes) | `#FFFDF8` | cartes, tableaux, panneaux clairs |
| **Or** | `#F2C66B` sur nuit, `#8A6418` à `#7A5410` sur clair | **mesures réelles des bouées uniquement** (plus l'accent d'accroche « vérifiée par les bouées ») |
| Vert « en direct » | `#12925A` sur clair, `#2FC48A` / `#4BE3A4` sur nuit | pastille animée d'une mesure réellement fraîche, **rien d'autre** |
| Mer de la carte | `#B4CCD8` | bleu désaturé (pas gris) |
| Texte secondaire | `#38474F`, `#5D6A70` | |
| Orientation du vent | offshore `#1F8A7C`, side `#5B6B75`, onshore `#C0582F` | texte et pastille de l'orientation |

**Échelles du tableau et des marqueurs** (`PV_PAL.a`) :

| Donnée | Teintes |
|---|---|
| Houle | du bleu clair (0 m) au bleu nuit (5 m) |
| Période | du sable (5 s) au vert profond (17 s) |
| Vent | du bleu pâle au rouge orangé (42 km/h) |

## Typographie

- **Unbounded** (700–800) : titres, grands chiffres, valeurs des marqueurs et des bouées. Lettrage serré (−0,04 em).
- **Manrope** (500–800) : texte, étiquettes, boutons.
- **Petites étiquettes** : capitales espacées (0,1 em), 10,5 à 11,5 px.

## Motifs et matières

- **Lignes de houle** discrètes dans les en-têtes bleu nuit. Sur l'accueil, elles dérivent très lentement (deux nappes).
- **Bord en vague** entre l'en-tête nuit et la partie claire.
- **Matière** : grain très léger sur l'en-tête de l'accueil, reflets doux sur les surfaces nuit, ombres en plusieurs couches, naturelles (pas d'effet de carte « surélevée »).
- **Titres de section** soulignés d'un petit trait en forme de houle.

## Composants

- **Résumé houle / vent / bouée** : trois colonnes séparées par un filet, **sans cartes imbriquées**.
- **Tableau horaire** : cellules colorées par l'échelle ; période et direction **dans la même cellule** ; cadre de sélection qui glisse ; pastille de l'heure choisie ; info-bulle de colonne. Sur téléphone, colonne de pictogrammes de 28 px.
- **Calendrier** vertical (jour en capitales, date en grand, houle, petit trait de hauteur doré sur le jour choisi).
- **Marqueurs de carte** :

| Marqueur | Apparence |
|---|---|
| Spot | pastille colorée, contour crème, valeur et unité |
| Spot favori | petite étoile dorée |
| Spot sélectionné | anneau bleu nuit et halo qui respire |
| Groupe de spots | pastille de la valeur la plus haute, effet de pile discret, sans compteur |
| Bouée | bleu nuit et or |
| Bouée en direct | halo doré lent et pastille verte |
| Bouée récente | anneau doré, sans point |
| Bouée ancienne | sourde |
| Bouée muette | grisée |

- **Pastille de fraîcheur** : point, puis « En direct » / « il y a 12 min » / « il y a 3 h » / date.
- **Sélecteurs** (Houle / Période / Vent, jours) : pastille crème qui glisse sous le bouton actif.
- **Pictogrammes** : traits fins (1,8 px), arrondis, toujours accompagnés d'un texte ou d'une info-bulle. La période est un **chronomètre** sur l'accueil.
- **Flèches de direction** : elles pointent vers où va la houle ou le vent. Le secteur d'où ça vient est écrit à côté (« ONO »).

## Mouvement

- **Transitions** : 0,2 à 0,4 s, courbes douces, ressort léger sur les sélecteurs.
- **Animations en boucle autorisées** : la pastille verte « en direct », le halo des bouées en direct, l'anneau de sélection, la houle de l'en-tête. **Rien d'autre ne bouge en permanence.**
- **Réduction des animations** : tout s'arrête si l'appareil le demande (`prefers-reduced-motion`).

## Mode sombre

En **option** sur les pages de prévisions (bouton lune, `html[data-theme="dark"]`), clair par défaut. Il n'a été vérifié que partiellement : la barre d'onglets du bas reste claire.

## Explorations écartées

Les raisons sont dans [DECISIONS.md](DECISIONS.md).

- V1 (pages d'origine) : référence visuelle, mais vieillissante.
- V2 : trop dense, « tableau de bord SaaS ».
- V3 : trop fade.
- Direction B « Surf Editorial » (papier, filets, Instrument Serif italique) et direction C « Modern Weather » (grille pointillée, mono JetBrains Mono) : non retenues. Leur code est encore présent (`?da=b|c`), à supprimer.
- Accueil v1 Premium Ocean : panneau pleine hauteur, grande frise avec lecture, panneau inférieur en trois crans sur téléphone. Trop chargé.
- Anciennes pistes de logo redessiné : abandonnées. **Le logo est celui fourni par le porteur** (`brand/logo-source.webp`), vectorisé fidèlement, jamais redessiné.
- Décors dessinés (arbres, montagnes) dans l'ancien océan animé : jugés « cheap ».

## Captures de référence

Le dossier `captures/v2/` n'est pas suivi par git ; les captures n'existent que sur le poste du porteur. Repères git :

| Tag | Version |
|---|---|
| `avant-v2-previsions` | V1 |
| `avant-v3-previsions` | V2 |
| `avant-directions` | V3 |
| `accueil-ocean-v1` à `v4` | itérations de l'accueil |
