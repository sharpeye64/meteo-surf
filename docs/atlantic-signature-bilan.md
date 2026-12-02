# Atlantic Signature · bilan de l'implémentation web (2 décembre 2026)

Branche `atlantic-signature`, PR #40. **Version combinée** : elle contient aussi la PR #39 (performances, Codex) et la PR #35 (mesure d'audience). **Rien n'est fusionné ni publié** avant la recette finale du porteur et de René. René a validé la direction sur le plan artistique le 2 décembre au soir. Ses arbitrages sont appliqués ci-dessous.

## Arbitrages de René (2 décembre, soir)

| Demande | Ce qui est fait |
|---|---|
| Raccourcir fortement la phrase en clair sur mobile, voire la supprimer | Elle ne faisait que répéter les cases : **supprimée sur téléphone** (≤ 640 px), gardée sur ordinateur. Sur iPhone, la grille horaire commence juste sous le résumé. |
| Garder les quatre cases, dont la marée | Houle au large, vent, marée, bouée : inchangées. |
| Chevauchements des bouées, sans les rendre moins visibles | Une bouée qui couvrirait une étiquette ou une autre bouée s'écarte d'un cran, vers le large d'abord. Un trait doré et un point la relient à sa vraie position. Sa taille ne change pas. |
| Profil du jour : éviter les doublons | Retiré. La grille horaire montrait déjà la houle prévue et la marée heure par heure, et « Mesure en mer » montrait déjà la bouée sur 48 h avec la prévision en pointillé. |
| Mode sombre dès la publication, après validation de tous les écrans | Vérifié sur iPhone : accueil, menu, liste des bouées, recherche, fiche spot et fiche bouée sur la carte, fiche, sélecteur de spot. Corrigés : sélecteur de spot (restait clair), boutons ronds Fermer et Effacer (restaient clairs). |
| Pages SEO et images de partage alignées, sans toucher contenus, URL, canonical, données structurées | Style seulement (voir « Pages générées »). Contrôle automatique sur les 261 pages : texte, liens, canonical et JSON-LD identiques avant/après. |
| Distinction hauteur prévue au large / bouée / déferlement | Grille : « Houle · m · au large », avec l'aide « hauteur significative prévue au large du spot… ce n'est pas la hauteur au déferlement ». Résumé : « Houle au large ». La bouée garde son nom, sa distance, sa source et son heure. Aucune hauteur au déferlement n'est affichée. |
| Kit Instagram validé, photos par l'équipe | Rien à changer. |

## Tester

**Aperçu en ligne** (iPhone compris) : https://atlantic-signature.houlalah-preview.pages.dev/. L'aperçu est protégé par Cloudflare Access : une connexion est demandée (comme pour l'aperçu de Codex). Il est en `noindex` et n'envoie aucune statistique.

| Adresse | Ce qu'on voit |
|---|---|
| `/` | l'accueil, carte d'abord |
| `/?spot=les-cavaliers` | la fiche des Cavaliers |
| `…?sig=0` (à ajouter) | le site sans la nouvelle identité, pour comparer |
| `/spots/les-cavaliers/`, `/bouees/anglet/` | pages générées (SEO) |
| bouton lune / soleil | le mode sombre « Ligne de fond », mémorisé |

En local, depuis la racine du dépôt : `python -m http.server 8766 --bind 127.0.0.1 --directory web`, avec une copie de `https://houlalah.fr/data/forecast.json` dans `web/data/` (et `home-index.json`, produit par `python -m tools.build_preview`).

Captures de recette : `design/atlantic-signature/captures/` (ordinateur, iPhone 390 × 844, nuit, sélecteur de spot de nuit, et l'« avant » `avant-*`).

## Version combinée (PR #39 + PR #35)

- La PR #39 est fusionnée telle quelle. Atlantic Signature est réappliquée sur son `web/index.html`.
- Les événements de la PR #35 ont été reportés à la main sur le nouveau code de Codex, car les deux PR modifiaient les mêmes lignes. On retrouve les mêmes 17 points de mesure.
- **Deux raccords** étaient nécessaires, comme Codex l'avait signalé :
  - la première prévision ouverte depuis la carte n'était plus comptée comme page vue ;
  - l'événement « données anciennes » n'était plus envoyé sur ce chemin.

  Les deux sont rétablis, sans toucher au chargement.
- Vérifié avec un faux `count.js`, sans aucun envoi réel. Mêmes comptages que la PR #35 seule :
  - Accueil : `/`, `carte/ouverte`.
  - Recherche puis « Voir la prévision » : `recherche/choix`, `/?spot=les-cavaliers`, `prevision`.
  - Lien direct : `/?spot=les-cavaliers`, `prevision`.
  - Le retour navigateur fonctionne.

## Ce qui change (rappel)

Le détail est dans `DESIGN_SYSTEM.md`. Toute la couche du site est délimitée dans `web/index.html` par `ATLANTIC SIGNATURE` et s'active avec `data-sig` sur `<html>`.

- **Typographie** : Archivo étendue (112 %, graisses 700 et 800) pour titres et chiffres, Manrope pour les phrases. La variable `--disp` remplace les 70 déclarations Unbounded.
- **Palette** : fond `#EEF0EE`, panneaux `#FBFBF8`, bleu nuit `#0A2233`. L'or est réservé aux mesures.
- **Mode sombre « Ligne de fond »** : sur l'accueil et sur la fiche.
- **Carte** : prévision en étiquette rectangulaire sur pied, bouée en capsule cerclée d'or avec pictogramme. Bouées écartées au lieu de se chevaucher.
- **Fiche** : case Marée dans le résumé ; bouée nommée avec sa distance (le nombre de km est masqué sur téléphone) ; « Houle au large » ; phrase en clair sur ordinateur seulement.
- **Pages générées** (`pipeline/seo.py`, `bouees.py`, `pages.py`) :
  - mêmes jetons de couleur, titres en Archivo étendue ;
  - bandeau bleu nuit à quadrillage, règle de sonde ;
  - coins moins arrondis, couleur de thème `#0A2233`.
  - Les couleurs des courbes des pages bouées sont gardées : un test les vérifie.
- **Images de partage** (`pipeline/share.py`, `tools/make_og.py`, `web/og.png`) :
  - fond bleu nuit à quadrillage, règle de sonde ;
  - titre en Archivo (`pipeline/fonts/Archivo.ttf`, licence OFL jointe) ;
  - **pastille bleue pour la prévision d'un spot, écume cerclée d'or pour la mesure d'une bouée** ;
  - textes et mise en page inchangés.

## Ce qui ne change pas

- Le moteur de prévisions, les règles scientifiques (`windInfo`, `pvFresh`, choix des bouées), les données, l'application iOS (`app/`).
- Le chemin de chargement de Codex : index, recherche anticipée, cache par édition, service worker.
- Les contenus, adresses, canoniques et données structurées des pages générées.
- Aucune note, aucun verdict, aucun conseil de session.

## Vérifications

**Tests complets** (ceux que GitHub lance sur chaque PR, rejoués sur ce poste) : tout passe.

- **Python** :
  - `test_offline` ;
  - `simulate_pannes` : 41 scénarios sur 41 ;
  - `panne_bout_en_bout` ;
  - `test_cache`, `test_alignement`, `test_heures`, `test_home_index`, `test_archive`, `test_regles` ;
  - `test_mesure_audience`.
- **JavaScript** :
  - `heures_site` et `heures_app` sous Paris, Lisbonne, New York et Tokyo ;
  - `regles_site`, `regles_app`, `mesure_site`, `mesure_countjs`.
- Non lancé : `tests/home_browser.test.cjs` de Codex. Il demande Playwright avec Chromium et WebKit, qui ne sont pas installés ici. Le point qu'il couvre pour la recette combinée (comptage du premier détail, retour navigateur) a été vérifié à part, voir plus haut.

**Pages générées** : 261 pages comparées avant/après, style mis à part.
- 0 différence de contenu.
- 0 différence de canonical.
- 0 différence de JSON-LD.
- 0 page en plus ou en moins.

**Contraste et pouce** :
- inchangés depuis la première revue : 0 texte sous le seuil sur la fiche iPhone ;
- boutons de 44 px, onglets de 40 px, zones de toucher élargies autour des étiquettes et bouées.

**Performances** : banc local, Chrome sans interface, iPhone 390 px, processeur ralenti ×4, réseau 1,6 Mbit/s et 150 ms, cache et service worker désactivés, trois essais, médiane.

| | Site actuel (`main`) | PR #39 seule | #39 + #35 | **Version finale** |
|---|---|---|---|---|
| Accueil : champ de recherche | 42,0 s | 6,6 s | 6,6 s | **6,7 s** |
| Accueil : premier marqueur | 44,5 s | 15,9 s | 15,9 s | **16,3 s** |
| Fiche (lien direct) : grille horaire | 44,5 s | 42,7 s | 42,6 s | **42,6 s** |
| Page HTML (gzip) | 160 ko | 165 ko | 166 ko | **173 ko** |
| Polices, accueil / fiche | 146 / 269 ko | 170 / 269 ko | 170 / 269 ko | **157 / 193 ko** |

Lecture :
- Les gains de Codex sont conservés. Le champ de recherche apparaît 35 s plus tôt qu'aujourd'hui, et la carte 28 s plus tôt.
- Atlantic Signature coûte environ 0,1 s sur le champ et 0,4 s sur le premier marqueur.
- Ce coût vient de 7 ko de page en plus et du calcul de placement des bouées.
- Les polices sont plus légères qu'aujourd'hui, surtout sur la fiche (−76 ko).
- La fiche ouverte par lien direct reste lente sur réseau lent dans toutes les versions : elle attend le fichier complet de 6,8 Mo. Ce n'est pas l'objet de ce lot.
- Ces chiffres sont mesurés en local. Ils ne remplacent pas un essai sur un vrai iPhone.

## Régressions possibles et limites

- **Bouées écartées** :
  - Le placement se recalcule après chaque déplacement de la carte. Pendant un zoom, la bouée garde son décalage.
  - Le « large » est une préférence de direction (ouest, puis nord), pas un calcul de la côte. Sur la côte nord de l'Espagne, une bouée peut s'écarter vers la terre.
  - Faute de place, une bouée reste à sa position, sous les étiquettes.
- **Phrase en clair** : elle n'existe plus sur téléphone. Sur ordinateur, elle reste en tête de fiche.
- **Profil du jour** : retiré. Il n'apparaît plus dans les captures.
- **Mode sombre** : les écrans listés plus haut sont vérifiés. Les infobulles au survol (ordinateur) et le panneau « Comparer » n'ont pas été capturés en sombre.
- **Images de partage** : la mise en page est inchangée. Les images se régénèrent à chaque édition du robot, une fois la branche fusionnée.
- **Non vérifié** : Safari sur un vrai iPhone en plein soleil, le mode paysage, VoiceOver, le banc navigateur de Codex (Playwright).

## À faire avant la mise en production

1. Recette finale du porteur et de René sur l'aperçu, sur iPhone, en clair et en sombre.
2. Essai Safari sur iPhone réel : lisibilité au soleil, pouce, fluidité de la carte, parcours de Codex (rechercher Anglet, ouvrir Les Cavaliers, revenir, ouvrir une mesure).
3. Si les PR #39 ou #35 changent encore : refusionner leur branche ici, puis refaire tests et banc.
4. Fusion : #40 contient #39 et #35. Fusionner #40 seule suffit ; on peut aussi fusionner d'abord #39 et #35, la PR #40 se réduit alors à Atlantic Signature.
5. Après la mise en ligne : retirer le commutateur `?sig=0` et les directions B, C et V3 devenues inutiles.
