# Recette du lancement Houlalah · L’océan en clair

Branche `codex/integration-lancement`, créée depuis `main` à `432e2e1`. État de la recette au 2 décembre 2026. L’aperçu est réservé à la revue. Le porteur a constaté une amélioration perceptible sur son iPhone avec la PR #39. La recette iPhone à répéter concerne la version assemblée.

## PR et conditions d’intégration

| PR | État dans la recette | Décision restante |
|---|---|---|
| [#39 · Performance](https://github.com/sharpeye64/meteo-surf/pull/39) | Intégrée au commit source `77dbc97`, y compris repli validé, délais et écritures concurrentes. Base retenue pour le lancement. | Rejouer recherche, aperçu, détail et hors ligne sur iPhone après assemblage final. |
| [#34 · Guides SEO/GEO](https://github.com/sharpeye64/meteo-surf/pull/34) | Intégrée pour recette depuis `2062700`. Seul conflit initial dans le changelog. Les gabarits éditoriaux et le maillage peuvent être intégrés techniquement. | Validation éditoriale de René sur ce commit et vérification de la première date de publication du nouveau guide si elle est renseignée. |
| [#37 · Observatoire](https://github.com/sharpeye64/meteo-surf/pull/37) | Intégrée pour recette depuis `accc99c`. Conflits documentaires. Les tests fonctionnent en lecture seule et la tâche qui écrit dans le registre exige `refs/heads/main`. | La fusion finale activerait le calendrier de l’observatoire. Confirmer l’activation ou sortir cette PR de la vague de lancement. Elle peut être publiée indépendamment du site. |
| [#35 · Analytics](https://github.com/sharpeye64/meteo-surf/pull/35) | Montage local d’essai, séparé de l’aperçu de lancement. Les modifications de `pipeline/pages.py` et `pipeline/seo.py` se combinent avec #34. Les conflits concernent `web/index.html`, le changelog et le handoff. | Décision du responsable sur GoatCounter, son DPA et la conservation, puis validation du montage final. Garder le niveau B hors du lancement. [Réserves de René](https://github.com/sharpeye64/meteo-surf/pull/35#pullrequestreview-6148805801) |
| [#40 · Atlantic Signature](https://github.com/sharpeye64/meteo-surf/pull/40) | Branche `atlantic-signature` poussée à `dd15dc4`. PR en brouillon au relevé, sans validation de René. Simulation de fusion effectuée. | Attendre la revue de René sur la révision retenue et la recette du porteur. Intégrer alors dans la branche de recette, puis reprendre les mesures et la vérification croisée avec Analytics. |

### Interfaces à préserver dans l’assemblage final

- **Atlantic Signature.** Les conflits se situent dans `web/index.html`, le changelog et le handoff. Conserver les changements de Claude dans le thème, les styles et le rendu, et l’ordre de chargement de #39 dans `homeOpen`, `homeStartMap` et `homeInitMap`. Faire cohabiter l’initialisation du thème et la construction différée de la carte. Vérifier `?sig=0`, clair/sombre, retour et chargement direct sur iPhone, puis contraste et débordement en paysage. Préserver la distinction entre la houle prévue au large et l’observation à la bouée.
- **Analytics.** L’ouverture du premier détail depuis la carte n’initialise plus le contexte via un rendu caché. Le montage d’essai fait remonter une page interactive sur la transition réussie et garde le comptage d’entrée unique pour un lien direct. Tester le choix de recherche, la fiche statique pendant l’attente, l’absence d’événement de détail en cas d’échec et l’opposition avant et pendant la visite. La recherche catalogue ne doit déclencher « vide » qu’une fois les données de recherche prêtes.
- **Aperçu avec Analytics.** Avant d’inclure #35 dans un aperçu hébergé, neutraliser la mesure dans l’assemblage privé. Le retrait actuel de la balise statique ne suffit pas pour le chargeur dynamique `GC_HEAD`. Le test local utilise le vrai `count.js` fourni par #35 et intercepte toutes les requêtes vers GoatCounter.

## Recette globale

| Contrôle | Critère de passage |
|---|---|
| Météo et bouées | 214 spots, 22 fiches de bouées, identité de l’index et du JSON par empreinte. À Anglet, lire prévision et observation séparément avec date et distance. Vérifier aussi une station abritée et une station muette. |
| Horaires | France, Espagne, Portugal, changements d’heure et minuit. Une mesure et une prévision se comparent par instant absolu. La date de collecte reste distincte de l’édition et de la mesure. |
| Navigation et cache | Safari iPhone et Chromium/WebKit. Depuis Anglet, ouvrir Les Cavaliers, revenir à la carte, ouvrir une bouée, garder un favori. Tester index et détail en panne, copie ancienne, délai après en-têtes et écriture entre onglets. Hors ligne, retrouver la carte après une première visite. Pour retrouver le détail hors ligne, l’ouvrir une première fois connecté. |
| SEO/GEO | Comparer les sitemaps de deux sorties dérivées de la même édition. Conserver les canoniques, titres, descriptions, H1, données structurées et robots des fiches météo. Rendre les guides et liens lisibles en HTML. L’aperçu porte `noindex` et exclut le sitemap de production. |
| Analytics au montage final | Premier détail et repli statique comptés selon leur chemin réel, sans double appel, paramètres filtrés, opposition effective avant et pendant la visite. Après autorisation, faire une vérification bornée de réception côté prestataire. |
| Performance | Rejouer la même matrice avant/après, sous Chromium avec réseau 1,6 Mbit/s, latence 150 ms et CPU ×4. Mesurer résultat, aperçu chiffré, détail et marqueur cliquable. Comparer à froid et au retour, puis reprendre le parcours sur le téléphone. |

Les contrôles locaux combinent `python -m tests.test_offline`, `tests.test_home_index`, les tests d’horaires et de règles métier, les tests de l’observatoire et le [banc navigateur](../tests/home_browser.test.cjs). [Contrôle SEO](../tests/recette_lancement_seo.py) · [Contrôle Analytics isolé](../tests/recette_lancement_analytics.cjs)

Le test hors ligne, les horaires France/Espagne/Portugal, les règles de bouées et les 13 tests Python de l’observatoire passent. La comparaison SEO conserve **262 URL** et ajoute un guide. Elle vérifie **253 pages météo** aux métadonnées et données structurées identiques, et **4 419 liens** vers les routes de recette. Les quatre parcours Analytics du montage local passent avec le compteur intercepté.

Pour le contrôle SEO, lancer `seo.generate(payload, out_dir)` dans deux worktrees, `432e2e1` et le candidat. Utiliser la même édition, le même domaine et la même heure de recette. Puis lancer `python -m tests.recette_lancement_seo <avant> <après>` depuis le candidat. Pour Analytics, monter #35 dans un worktree séparé en conservant les transitions de #39. Générer la fiche statique des Cavaliers avec le gabarit #35, puis fournir au script son fichier, le worktree et le dossier contenant le JSON complet et l’index. Lancer aussi les trois tests de mesure de #35 dans le montage.

## Mesures de la recette du 2 décembre

Chromium de laboratoire, iPhone 15 Pro émulé, même édition publique du 2 décembre à 12 h 05 pour les deux versions. Le candidat comprend #39, #34 et #37. Son HTML interactif et son service worker sont identiques au dernier commit de #39. Les résultats décrivent ce montage, avant Atlantic Signature et Analytics.

| Parcours depuis la navigation | `main` à `432e2e1` | Candidat |
|---|---:|---:|
| Premier résultat à froid, médiane de 5 essais | 6,62 s | **1,65 s** |
| Aperçu chiffré à froid | 6,83 s | **3,59 s** |
| Détail interactif à froid | 9,13 s | **8,11 s** |
| Premier résultat au retour, médiane de 3 essais | 2,53 s | **2,19 s** |
| Aperçu chiffré au retour | 3,03 s | **2,39 s** |
| Détail interactif au retour | 4,87 s | 5,08 s |
| Premier marqueur cliquable, 1 essai | 8,16 s | **5,02 s** |

Le détail au retour varie entre 4,37 et 5,76 s sur `main`, et entre 3,97 et 5,77 s sur le candidat. Les trois essais ne permettent pas de conclure à un effet sur ce parcours. Le fond complet reste plus tardif que le premier marqueur cliquable, à 23,84 s sur l’essai candidat. [Données brutes](lancement-resultats.json)

## Publication et retour arrière

1. **Figer la recette.** Noter le commit candidat, les PR retenues, les arbitrages, le lien d’aperçu, le résultat de la recette iPhone et l’état des contrôles. Identifier le SHA de `main` avant la sortie et le dernier déploiement GitHub Pages réussi. Créer le repère de retour dans Git après accord. Si `main` avance, refaire la simulation, les contrôles et les vérifications ciblées sur le nouveau candidat.
2. **Autoriser et publier.** Obtenir l’avis de René et le « Oui, publie » explicite du porteur sur le commit testé. Fusionner via la PR de lancement. Suivre `surete`, `build`, le contrôle `tools.check_site` et le déploiement. Dès que GitHub Pages confirme la réussite, vérifier accueil, Anglet, Les Cavaliers, la bouée, les canoniques, le sitemap et le SHA commun de l’index et des données. Suivre séparément le premier passage de l’observatoire si #37 est retenue.
3. **Revenir en arrière si nécessaire.** Si le build ou le contrôle échoue, GitHub Pages garde la dernière version validée. Si une panne est confirmée après mise en ligne, préparer une PR de revert de la fusion de lancement ou du commit squash selon la méthode utilisée. Valider le revert sur aperçu avec une édition météo issue de la chaîne habituelle. Après autorisation, fusionner le revert, vérifier le nouveau déploiement, puis retester les caches sur une navigation à froid et au retour. Conserver `history`, le registre scientifique et les commits de diagnostic. Un changement urgent doit rester traçable.

## Aperçu

[Aperçu unique de la branche](https://codex-integration-lancement.houlalah-preview.pages.dev/) via Cloudflare Access. Sur l’iPhone, parcours court recommandé : Anglet, Les Cavaliers, prévision détaillée, retour à la carte, bouée Anglet. La recette finale ajoutera le thème Atlantic Signature dès que la PR #40 aura été validée.
