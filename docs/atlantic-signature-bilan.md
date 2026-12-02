# Atlantic Signature · bilan de l'implémentation web (2 décembre 2026)

Branche `atlantic-signature` (partie de `main` au commit `432e2e1`). **Rien n'est fusionné ni publié** : il faut d'abord la recette du porteur et la revue de René. La direction a été validée le 2 décembre (« Houlalah — L'océan en clair »).

## Tester

Depuis la racine du dépôt : `python -m http.server 8766 --bind 127.0.0.1 --directory web`. Il faut aussi un `web/data/forecast.json` (copie de https://houlalah.fr/data/forecast.json, fichier ignoré par git).

| Adresse | Ce qu'on voit |
|---|---|
| `http://127.0.0.1:8766/` | l'accueil, carte d'abord |
| `http://127.0.0.1:8766/?spot=les-cavaliers` | la fiche des Cavaliers |
| `…?sig=0` (à ajouter à l'une ou l'autre) | **le site actuel**, pour comparer côte à côte |
| bouton lune / soleil | le mode sombre « Ligne de fond » ; il est mémorisé et partagé entre l'accueil et la fiche |

Les captures de recette sont dans `design/atlantic-signature/captures/`. On y trouve l'ordinateur, l'iPhone (390 × 844), la nuit, et l'« avant » (`avant-*`).

## Ce qui change

**Système de design** (détail dans `DESIGN_SYSTEM.md`)
- Toute la couche est délimitée dans `web/index.html` par `ATLANTIC SIGNATURE` (CSS et JS).
- Elle s'active avec l'attribut `data-sig` sur `<html>`. Le retirer redonne exactement Premium Ocean.

**Typographie**
- Archivo étendue (112 %, graisses 700 et 800) pour les titres et les chiffres, Manrope pour les phrases.
- Une seule variable `--disp` remplace les 70 déclarations Unbounded.

**Palette**
- Moins de beige : fond `#EEF0EE`, panneaux `#FBFBF8`, terres de carte galet `#E7E4DC`, mer `#8DB3C6`.
- Bleu nuit `#0A2233`.
- L'or (`#B07A0C` sur clair, `#F2C66B` sur nuit) est réservé aux mesures.

**Mode sombre « Ligne de fond »**
- Carte de nuit, quadrillage discret, côte doublée.
- Panneaux et commandes de l'accueil passés en sombre ; l'accueil n'avait pas de mode sombre jusque-là.

**Carte et bouées**
- Chaque prévision est une étiquette rectangulaire posée sur la côte par un pied (trait et point).
- Chaque bouée est une capsule claire cerclée d'or, avec le pictogramme de bouée.
- La différence se lit à la forme et au pictogramme, pas seulement à la couleur. Une légende courte (« Prévu au large / Mesuré à la bouée ») reste sous l'échelle sur ordinateur.

**Fiche**
- **Phrase en clair** en tête, courte et factuelle, recalculée à chaque changement d'heure. Exemple : « En ce moment, houle de 1,8 m et 9 s d'ouest-nord-ouest au large du spot, vent de 7 km/h d'est-sud-est. Basse mer à 17 h 16. »
- **Case Marée** dans le résumé : hauteur d'eau, montante ou descendante, coefficient, prochaine pleine ou basse mer.
- **Bouée** : la case s'appelle « Bouée Anglet · 7 km ».
- **Profil du jour** : trois bandes séparées sur un même axe horaire, de 6 h à 21 h.
  - Houle prévue au large du spot (m, moyenne des modèles).
  - Houle mesurée à la bouée, avec sa distance, sa source (Cerema/CANDHIS, Météo-France ou Copernicus Marine) et l'heure de la dernière mesure.
  - Marée (hauteur d'eau, calcul harmonique d'après REFMAR, indicatif).
  - La nuit et l'instant présent sont marqués.
  - Les mesures n'apparaissent que pour aujourd'hui. Une phrase rappelle que la bouée n'est pas sur le spot.

**Panneaux**
- Bord gradué en règle de sonde.
- La mini-carte « Autour de… » reprend la carte de l'accueil, sans le filtre inversé en mode sombre.

**Accueil**
- Panneau clair avec bandeau de marque bleu nuit, titre « L'océan en clair. ».
- Sur iPhone, « L'océan en clair » est accolé au logo, sans rien ajouter sur la carte.
- Bouton de thème ajouté.

**Kit Instagram** : `design/instagram/` (voir son README).

## Ce qui ne change pas

- Le moteur de prévisions, les règles scientifiques (`windInfo`, `pvFresh`, choix des bouées) et les données.
- Les Analytics (GoatCounter) et l'application iOS (`app/`).
- Les pages SEO générées, qui restent en Premium Ocean (voir « À faire »).
- Aucune note, aucun verdict, aucun conseil de session. La phrase en clair répète des chiffres déjà affichés, ainsi que le mot de vent existant (« Lisse »…) calculé par les règles actuelles.

## Vérifications

**Tests du site**
- `node tests/regles_site.test.js` : tout passe.
- `node tests/heures_site.test.js` sous Paris, New York et Tokyo : tout passe.
- `tests/test_offline.py` n'a pas pu tourner : numpy n'est pas installé sur ce poste. Le pipeline n'est pas modifié.

**Contraste** : audit automatique de chaque texte visible sur fond uni, sur iPhone 390 px.
- Fiche, clair et sombre : 0 texte sous le seuil, contre 10 sur le site actuel (heures de nuit grisées à 2,3:1, unités).
- Accueil : seul le message de chargement est sous le seuil (3,35:1, il existe déjà sur le site actuel).
- Les textes posés sur des dégradés ne sont pas mesurés par l'outil : ils ont été vérifiés à l'œil.

**Cibles au pouce**
- Boutons de la fiche portés à 44 px de haut et onglets à 40 px sur téléphone.
- Zone de toucher invisible élargie autour des étiquettes et des bouées de la carte (+9 px).
- Bouées agrandies à 28 px quand la carte est dézoomée.
- Le logo de la fiche (40 × 28) reste petit, comme aujourd'hui.

**Débordement** : aucun défilement horizontal sur iPhone.

**Performances** : banc local, Chrome sans interface, iPhone 390 px, processeur ralenti ×4, cache et service worker désactivés, trois essais par variante.

| | Site actuel (`?sig=0`) | Atlantic Signature |
|---|---|---|
| Page HTML (gzip) | 158 ko | 167 ko (+9 ko de CSS et JS) |
| Polices, accueil | 146 ko | 133 ko |
| Polices, fiche | 269 ko | 193 ko |
| Accueil : champ de recherche / premier marqueur | 3,3 s / 4,2 s | 3,4 s / 4,2 s |
| Fiche : grille horaire affichée | 3,5 s | 3,7 s |

Rien de ce qui alourdirait le chargement n'a été ajouté : aucune photo, aucune image, aucune nouvelle animation, aucune transparence floutée sur la carte.

Archivo est déclarée dans la page en deux graisses fixes (36 ko chacune). Une première version en trois graisses pesait 263 ko : elle a été remplacée. Ces graisses se chargent depuis fonts.gstatic.com avec une connexion anticipée.

Coût restant :
- +9 ko de page.
- Environ 0,2 s de rendu de la fiche sur téléphone lent simulé : c'est le profil du jour, construit avec la page.
- Quatre traits en plus sur la carte : quadrillage et côte doublée, coupés au-delà du zoom 9,5.

Ces chiffres sont mesurés en local et ne remplacent pas un essai sur un vrai iPhone.

## Coordination avec la PR #39 (Codex, performances)

La PR #39 est encore un audit, avec son banc `docs/performance-web/mesurer.cjs`. Elle ne modifie pas encore `web/index.html`.

**Ce que la branche ne touche pas** : le chemin de chargement, c'est-à-dire `start`, `load`, `loadServer`, la recherche anticipée sur le catalogue, l'ordre MapLibre et le service worker.

**Ce que le banc de Codex retrouve tel quel** :
- `async function start(){`
- `HOME.ready=true;`
- `homeMarks(); homeFit(true);`
- `map.on('load',()=>{ homeMapTheme(map);` : la branche y ajoute du code après, sans changer ce début.

**Conflits probables à la fusion**
- Le gabarit HTML de `homeOpen()` (titre et bouton de thème) et `homeInitMap()` (ancrage des étiquettes) : à résoudre à la main. Les deux changements sont petits.
- `docs/CHANGELOG.md` et `docs/HANDOFF.md`.

**Ordre conseillé** : fusionner d'abord la PR #39 quand elle sera prête, puis rebaser cette branche et refaire le banc.

**À garder pour les prochains changements**
- Ne pas ajouter de feuille de style externe bloquante.
- Ne pas mettre de grande photo dans le premier écran.

## Régressions possibles et limites

**Mode sombre**
- Il est désormais aussi sur l'accueil. Les éléments rares n'ont pas tous été vérifiés : menu, liste des bouées, recherche avec résultats.
- Le bouton de fermeture d'une fiche sur téléphone reste clair en mode sombre.

**Heures et textes**
- Les heures de nuit de la grille ne sont plus grisées en transparence : elles restent lisibles, dans une teinte plus discrète.
- La phrase en clair allonge l'en-tête de la fiche d'environ trois lignes sur iPhone. La grille horaire commence alors juste sous la ligne de flottaison (le résumé à quatre cases reste visible dès l'ouverture). À trancher pendant la recette : la garder, ou la raccourcir sur téléphone.

**Carte**
- La côte doublée est un motif graphique, pas une carte des fonds.
- Elle est coupée au-delà du zoom 9,5, où les tuiles la rendaient irrégulière.

**Partage et pages générées**
- Les pages SEO, les pages bouées, les images de partage (`pipeline/seo.py`, `bouees.py`, `share.py`) et `og.png` sont encore en Premium Ocean.
- Il faudra les aligner dans un second temps. Cela touche la génération du site, à faire avec Codex pour ne pas croiser ses chantiers SEO.

**Non vérifié**
- Safari sur un vrai iPhone, en plein soleil : seul Chrome a été testé.
- Le mode paysage.
- VoiceOver.

## À faire avant une mise en production

1. Recette du porteur et revue de René, avec les captures et `?sig=0`.
2. Essai sur iPhone réel (Safari) : lisibilité au soleil, pouce, fluidité de la carte.
3. Décider pour la phrase en clair sur téléphone.
4. Aligner pages SEO, pages bouées et images de partage.
5. Après la PR #39 : rebaser, refaire le banc, puis retirer le commutateur `?sig=0` et les directions B, C et V3 devenues inutiles.
