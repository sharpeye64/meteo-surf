# Kit Instagram · Atlantic Signature (@houlalah.fr)

Ce kit contient des modèles réutilisables :
- quatre publications 4:5 : photo + donnée, mot de la côte, portrait, produit ;
- un carrousel pédagogique de 5 vues ;
- deux stories : « La côte ce matin » et « Vrai ou faux » ;
- une couverture de Reel.

La page `kit.html` présente aussi la répartition éditoriale (40 % photo et culture, 40 % pédagogie et données, 20 % Houlalah), les règles et une rotation type.

## Voir et exporter

1. Depuis la racine du dépôt, lancer : `python -m http.server 8767 --bind 127.0.0.1`
2. Ouvrir http://127.0.0.1:8767/design/instagram/kit.html
3. Exporter en PNG (1080 × 1350 ou 1080 × 1920) : `node design/instagram/export.mjs`. Les fichiers arrivent dans `design/instagram/export/`.

## Adapter un modèle

- Les textes et les chiffres sont en haut du script de `kit.html` : l'objet `D` et les listes `slides` et `posts`.
- Les chiffres d'exemple sont réels : édition du 2 décembre 2026 à 11 h 36. Pour une nouvelle publication, reprendre les valeurs affichées sur houlalah.fr, avec l'heure de mesure.

## Photos

- Les zones « photo à venir » portent une consigne de prise de vue.
- **Seulement des photos authentiques, avec l'accord écrit de l'auteur** (et des personnes reconnaissables). Créditer l'auteur dans l'image et dans la légende.
- Aucune photo générée ni de banque d'images présentée comme locale.

## Repères de marque

Ce sont eux qui font reconnaître Houlalah sans lire le nom du compte :
- la règle de sonde en haut ;
- le logo et « L'océan en clair » en bas ;
- l'étiquette bleue pour « prévu au large » ;
- l'anneau doré pour « mesuré à la bouée » ;
- les titres en Archivo étendue.

Sur fond clair, le logo est posé sur une pastille bleu nuit pour rester tel quel (sable #E9C694).
