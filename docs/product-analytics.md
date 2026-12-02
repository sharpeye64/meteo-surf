# Mesure d'usage et écoute des utilisateurs (site web)

_Branche `claude/product-analytics`, 02/12/2026, Claude Code. **Rien n'est en production** : ce document propose, la revue de René et le porteur décident._

## En bref

1. **Outil en place : GoatCounter**, sans cookie, gratuit, sur toutes les pages. Il compte **des pages vues et rien d'autre**. Aucun événement n'est mesuré : carte, recherche, favoris, comparateurs, erreurs.
2. **Un défaut de comptage** : une visite de l'application sur `/?spot=x` est rangée sous `/spots/x/`, avec la page Google du même spot. Les deux parcours sont donc mélangés.
3. **Rétention, J+1, J+7, J+30 et North Star** : impossibles avec l'outillage actuel, car GoatCounter ne reconnaît pas un visiteur d'un jour à l'autre. C'est **faisable sans identifiant**, avec un simple repère de dates gardé sur l'appareil. Il faut alors vérifier que l'exemption de consentement de la CNIL s'applique. **Décision à prendre, voir § 4.**
4. **Aucun nouvel outil ni abonnement.** Tout tient dans GoatCounter (événements) et dans une revue hebdomadaire de 15 minutes.
5. **Écoute des utilisateurs** : une page `/avis/` liée discrètement depuis le pied de page, plus 8 entretiens courts. Pas de pop-up.

---

## 1. Audit de l'existant

### Outils

| Outil | Où | Ce qu'il fait | Coût |
|---|---|---|---|
| **GoatCounter** (`houlalah.goatcounter.com`) | `web/index.html` l. 19 ; gabarit `seo.page` (`pipeline/seo.py` l. 200), donc les pages spots, bouées, régions, destinations, guides et pages de contenu | Pages vues | 0 €, si l'usage reste **non commercial** (condition de l'hébergeur ; un usage commercial demanderait un abonnement payant) |
| **Search Console** | hors code | Impressions, clics et requêtes Google | 0 €. **Chantier de Codex** (SEO/GEO, protocoles J+7, J+14, J+28), auquel ce document ne touche pas |
| Journaux GitHub Pages | hébergeur | Adresses IP techniques, inaccessibles pour nous | — |

Aucun autre outil (Google Analytics, pixel publicitaire, enregistrement de sessions…). Le nouveau test `tests/test_mesure_audience.py` le vérifie sur l'application et sur les pages de contenu.

### Données réellement collectées par GoatCounter

Le script (`gc.zgo.at/count.js`, 9,2 Ko, chargé en `async`) envoie, à chaque page vue : le chemin, le titre, le site d'origine (`referrer`, ou `utm_source` / `ref` dans l'adresse), la taille d'écran et le navigateur. Le pays et la région sont déduits de l'adresse IP, qui n'est pas conservée. Il n'écrit **aucun cookie** et n'utilise pas le stockage local, sauf la clé `skipgc`, qui sert à se désinscrire. Les « visiteurs uniques » reposent sur une empreinte temporaire de quelques heures : **pas de suivi d'un jour à l'autre**. Il ne compte pas `localhost` : les tests et les aperçus ne faussent pas les chiffres.

### Événements disponibles

| Mesuré aujourd'hui | Comment |
|---|---|
| Ouverture de chaque page (accueil, spots, bouées, régions, guides, contenu) | Comptage automatique |
| Changement de spot dans l'application | `goatcounter.count({path:'/?spot=<slug>'})` dans `render()` (`web/index.html` ~l. 5486), sauf au premier affichage |

**Rien d'autre** : recherche, favoris, carte, bouées choisies dans l'application, comparateurs, jour ou heure choisis, modèles, erreurs de données, mode de secours Open-Meteo (`load()` → `state.mode='live'`).

### Anomalies constatées

- **A1 — Deux parcours sous le même chemin.** Le petit script de la ligne 9 de `web/index.html` remplace la balise canonique par `https://houlalah.fr/spots/<slug>/` **avant** le chargement de GoatCounter. Or GoatCounter prend la canonique comme chemin (fonction `get_path`). Une arrivée sur `/?spot=lacanau-ocean` est donc comptée comme `/spots/lacanau-ocean/`, la page Google statique. En revanche, un changement de spot dans l'application est compté `/?spot=…`. Résultat : on ne peut pas savoir combien de gens utilisent l'application et combien restent sur la page Google. _Même risque à vérifier dans le navigateur : une arrivée sur `/` qui ouvre directement un favori peut être comptée sous `/spots/x/`, selon le moment où le script se charge._
- **A2 — La page Confidentialité** cite le stockage local des favoris, du choix « Large / Côte » et de l'écran d'accueil. Elle ne cite pas les clés plus récentes (`radarViews`, `pvTheme`, `pvDA`…). C'est mineur, et sans lien avec la mesure, mais c'est à corriger lors de la prochaine mise à jour de cette page.
- **A3 — `contact@houlalah.fr`** est encore noté « adresse à créer » dans `CLAUDE.md`. Toute collecte d'avis par e-mail en dépend (§ 5).

### Parcours mesurables aujourd'hui

- **Pages d'entrée et sources** : oui (pages vues et sites d'origine).
- **Spots consultés** : oui en partie, mais mélangés à cause d'A1.
- **Régions consultées** : par les pages régions. Par l'application, seulement en regroupant les spots hors ligne.
- **Bouées** : seulement les pages `/bouees/x/`, pas le choix fait dans l'application.
- **Guide → prévision** : non (GoatCounter ne garde pas les sites d'origine internes de façon exploitable).
- **Rétention** : **non**.

### RGPD et recommandations de la CNIL

- **Aujourd'hui** : rien n'est lu ni écrit sur l'appareil pour la mesure, il n'y a ni cookie ni identifiant, et l'IP n'est pas conservée. Le visiteur est informé (page Confidentialité). Pas de consentement nécessaire : c'est conforme. Le test ajouté garantit que la page Confidentialité continue de nommer GoatCounter et l'absence de cookie.
- À compléter : la page devrait indiquer **comment s'opposer** au comptage. GoatCounter le permet avec `skipgc` (une clé posée sur l'appareil). Il faudrait un lien « Ne plus être compté » sur la page Confidentialité.
- GoatCounter est hébergé par un tiers (sous-traitant). C'est à mentionner dans la page s'il ne l'est pas déjà, avec un lien vers sa politique.

### Performances

Un script de 9,2 Ko, chargé sans bloquer l'affichage, et une petite requête par page vue. L'impact est négligeable devant l'océan WebGL et MapLibre. Le plan ci-dessous garde ce budget : **aucun nouveau script**, des événements dédoublonnés et au plus une dizaine par chargement de page.

---

## 2. Plan de mesure

### Trois niveaux, du plus simple au plus sensible

| Niveau | Ce qu'il ajoute | Données sur l'appareil | Consentement |
|---|---|---|---|
| **A — Corriger et compter des événements** | Correction d'A1 et événements anonymes (liste plus bas) | Aucune | Non (simple information) |
| **B — Repère local de dates** | Rétention J+1, J+7, J+30 et North Star | Date de 1re visite et jours d'activité de la semaine, **sans identifiant**, jamais envoyés tels quels | Non, **si** les conditions de l'exemption CNIL sont toutes réunies (§ 4) ; sinon oui |
| **C — Identifiant persistant ou compte** | Personnes réelles, plusieurs appareils | Identifiant | **Oui**. **Non recommandé** |

### Indicateurs : ce qui est mesurable, et à quel niveau

| Indicateur | Niveau | Source et calcul | Limite |
|---|---|---|---|
| Visiteurs et visites | Existant | Visiteurs uniques GoatCounter par jour | Uniques sur quelques heures seulement |
| « Utilisateurs actifs » (ayant vu une prévision) | A | Événement `ev/prevision` (1 par chargement) | Compte des visites, pas des personnes |
| Nouveaux / récurrents | **B** | `ev/visiteur/nouveau` et `ev/visiteur/retour` | Par navigateur : un même surfeur sur téléphone et ordinateur compte deux fois |
| Rétention J+1, J+7, J+30 | **B** | voir plus bas | Idem, et effacée si le visiteur vide son navigateur |
| Sources d'acquisition | Existant | Sites d'origine, `utm_source` | Le travail SEO lui-même reste dans Search Console (Codex) |
| Pages d'entrée | Existant, **après correction d'A1** | Première page vue | — |
| Spots consultés | A | `/?spot=x` (application) et `/spots/x/` (page Google), enfin distincts | — |
| Régions consultées | A | Pages régions et regroupement des spots par région hors ligne (aucun envoi en plus) | — |
| Bouées consultées | A | Pages `/bouees/x/` et `ev/bouee/<slug>` quand on change de bouée dans l'application | — |
| Interactions avec la carte | A | `ev/carte/ouverte`, `ev/carte/donnee/<houle\|periode\|vent>`, `ev/carte/jour` | Une fois par chargement, pas chaque glissement |
| Recherche de spots | A | `ev/recherche/choix` ou `ev/recherche/vide` | **Jamais le texte tapé** |
| Favoris | A | `ev/favori/ajout`, `ev/favori/retrait` | — |
| Comparateurs | A | `ev/comparer/ouvert`, `ev/modeles/ouvert` | — |
| Guides ↔ prévisions | A | `ev/nav/guide-prevision` si l'application s'ouvre depuis `/guide/…` (lecture de `document.referrer`, rien de stocké) ; liens des prévisions vers les guides : page vue du guide | — |
| Erreurs et données indisponibles | A | `ev/erreur/serveur` (bascule en direct Open-Meteo), `ev/erreur/direct` (échec complet), `ev/erreur/carte` (MapLibre non chargé), `ev/donnees/anciennes` (prévision de plus de 3 h au chargement) | — |

**Ne jamais collecter** : le texte des recherches, la position du visiteur, ses coordonnées sur la carte, un identifiant, l'IP, l'enregistrement de sessions, les cartes de chaleur.

### Dictionnaire des événements (niveau A)

Format GoatCounter : `goatcounter.count({path:'ev/…', title:'…', event:true})`. Une seule petite fonction `track(path)`, qui ne fait rien si GoatCounter est absent ou bloqué et qui ne compte chaque chemin qu'une fois par chargement de page. Elle s'appellerait aux endroits déjà existants :

| Événement | Où le déclencher |
|---|---|
| `ev/prevision` | `render()`, quand `!BOOT_HOME` (premier rendu compris) |
| `ev/carte/ouverte`, `…/donnee/x`, `…/jour` | `homeOpen()`, choix de donnée et de jour de l'accueil |
| `ev/recherche/choix`, `ev/recherche/vide` | `homeSearch()` et recherche de la page de prévisions |
| `ev/favori/ajout` / `retrait` | les trois gestionnaires `favBtn` et `hoFv` (l. ~5615, 5681, 6106) |
| `ev/bouee/<slug>` | changement de bouée dans « La bouée » |
| `ev/comparer/ouvert`, `ev/modeles/ouvert` | ouverture de « Comparer » (`pvCmpHtml`) et de « Modèles » |
| `ev/erreur/…`, `ev/donnees/anciennes` | `load()`, `homeLoadLib()`, lecture de `meta` |

Correction d'A1 : ajouter `data-goatcounter-settings='{"path": …}'`, ou désactiver le comptage automatique (`no_onload`) sur `web/index.html` et compter soi-même `location.pathname + location.search`. Ainsi, `/?spot=x` reste `/?spot=x`. **La balise canonique, qui relève du SEO, n'est pas modifiée.**

### Rétention sans identifiant (niveau B)

Sur l'appareil, sous une seule clé locale `hlStats` : la date de la première prévision vue et les jours de la semaine en cours où une prévision a été vue (dates au jour, heure de Paris). Rien d'autre. À chaque prévision vue, le navigateur compare ces dates et envoie **au plus un** des événements suivants, une seule fois chacun :

- `ev/visiteur/nouveau` : première prévision vue (jour 0) ;
- `ev/retour/j1` : prévision vue le lendemain du jour 0 ;
- `ev/retour/j7` : prévision vue entre le 7e et le 13e jour ;
- `ev/retour/j30` : prévision vue entre le 30e et le 59e jour ;
- `ev/nsm/2-jours` : deuxième jour distinct avec une prévision vue dans la semaine (lundi-dimanche), une fois par semaine.

Calcul : **rétention J+7 = retours J+7 de la semaine S / nouveaux de la semaine S − 1.** Ce ratio approximatif suffit pour suivre une tendance. Le repère est effacé au bout de 13 mois et n'est jamais prolongé.

### North Star Metric

**Proposée** : utilisateurs distincts consultant une prévision au moins deux jours différents dans la semaine.

- **Personnes distinctes** : pas mesurable sans compte (niveau C), ce qui est écarté.
- **Navigateurs distincts** : **mesurable au niveau B**, et exactement, car l'événement `ev/nsm/2-jours` est envoyé une seule fois par navigateur et par semaine. GoatCounter compte alors directement le nombre de navigateurs.
- Biais connus : on sous-compte les visiteurs en navigation privée ou qui vident leur navigateur, et on sur-compte ceux qui utilisent plusieurs appareils. Le biais est stable dans le temps, la tendance reste donc lisible.

**Recommandation** : garder la North Star, en la définissant comme « **navigateurs ayant consulté une prévision au moins 2 jours distincts dans la semaine** (heure de Paris, lundi-dimanche) ». La prévision compte dans l'application. Sur les pages `/spots/x/`, elle compterait aussi, mais cela suppose un petit script dans le gabarit SEO partagé avec Codex, **à coordonner**.

**Alternative sans niveau B** : « visites avec prévision par semaine » (somme de `ev/prevision`). Elle mesure le volume, pas l'habitude. À n'utiliser que si le niveau B est refusé.

---

## 3. Choix à valider avant toute mise en production

| # | Choix | Confidentialité | Recommandation |
|---|---|---|---|
| 1 | Corriger A1 (chemins distincts) | Aucun changement | **Oui** |
| 2 | Événements du niveau A | Aucune donnée personnelle, rien de stocké | **Oui** |
| 3 | Repère local `hlStats` (niveau B) | Écriture sur l'appareil : exemption CNIL à vérifier (§ 4) | **Oui, si René confirme l'exemption** |
| 4 | Lien « Ne plus être compté » et page Confidentialité complétée | Améliore | **Oui, en même temps que 2 et 3** |
| 5 | Page `/avis/` (§ 5) | E-mail envoyé volontairement par le visiteur | Oui, une fois `contact@` créé |
| 6 | Script de mesure sur les pages `/spots/x/` | Comme 2 et 3 | À décider **avec Codex** (gabarit SEO) |

## 4. Exemption CNIL : conditions à vérifier pour le niveau B

D'après les lignes directrices « cookies et autres traceurs » et la recommandation de la CNIL sur la mesure d'audience exemptée, **à confirmer en revue** :

- finalité **strictement limitée** à la mesure d'audience du site, pour Houlalah seul ;
- des **statistiques anonymes** seulement, sans recoupement avec d'autres données et sans transmission à des tiers pour leur propre compte ;
- **pas de suivi** sur d'autres sites ;
- durée de vie du traceur de **13 mois au plus**, sans prolongation à chaque visite ; données conservées **25 mois** au plus ;
- géolocalisation pas plus précise que la ville ;
- **information** des visiteurs et moyen simple de **s'opposer**.

Le repère `hlStats` y répond par construction : des dates au jour, aucun identifiant, rien n'est envoyé tel quel, effacement au bout de 13 mois, lien d'opposition. Reste un point à faire confirmer : la durée de conservation chez GoatCounter, qu'il faut régler à 25 mois au plus dans ses paramètres (compte du porteur).

---

## 5. Écoute des utilisateurs

**Principe** : on demande sans interrompre. Pas de pop-up, pas de questionnaire obligatoire, pas de nouvel outil payant.

1. **Lien discret « Un avis sur Houlalah ? »** dans le pied de page de toutes les pages (gabarit existant) et dans le menu de l'accueil. Il mène à une page `/avis/`, générée par `pipeline/pages.py` comme « À propos », sans refonte. Elle contient six questions ouvertes et un bouton « Répondre par e-mail », qui ouvre un e-mail déjà rempli vers `contact@houlalah.fr`. Rien n'est envoyé à un service tiers, et le visiteur choisit ce qu'il dit. On compte `ev/avis/ouvert` (niveau A) pour savoir si la page est trouvée.
   - Qu'est-ce qui vous amène sur Houlalah, et à quel moment de votre semaine ?
   - Quels sites ou applications regardez-vous aussi pour décider d'aller à l'eau ?
   - Qu'est-ce qui vous plaît, ou vous sert vraiment ?
   - Qu'est-ce qui vous manque ?
   - Qu'est-ce qui vous ferait revenir plus souvent, ou au contraire ne pas revenir ?
   - Sur téléphone : que cherchez-vous en premier, depuis la plage ou avant de partir ? Une alerte ou un widget vous seraient-ils utiles ?
   - (facultatif) « D'accord pour en parler 15 minutes ? Laissez un moyen de vous joindre. »
2. **Huit entretiens de 15 à 20 minutes** (visio ou sur place) : quatre surfeurs recrutés via la page `/avis/`, et quatre via un club ou un surfshop des Landes ou du Pays basque, rencontrés par le porteur. On suit le même guide que les questions ci-dessus. Les notes sont anonymisées et rangées dans `docs/` (prénom ou initiales seulement, avec accord).
3. **Option, si le porteur la valide** : un formulaire gratuit hébergé en Europe à la place de l'e-mail. Cela suppose de créer un compte, donc **non fait**.

Ce qu'on en tire : une fiche « besoins observés » par thème (motivations, outils concurrents, plaisirs, manques, freins, mobilité), avec le nombre de personnes qui le disent. Les décisions produit partent de là, et non de suppositions.

---

## 6. Pilotage : tableau de bord

**Solution retenue** : le **tableau de bord de GoatCounter**, déjà disponible et gratuit, plus une **revue hebdomadaire de 15 minutes**. On y recopie neuf chiffres dans le tableau ci-dessous, tenu dans `docs/suivi-usage.md` (à créer à la première revue). Pas d'outil en plus, ni de code à maintenir.

| Étape | Chiffre de la semaine | Où le lire dans GoatCounter |
|---|---|---|
| **Acquisition** | Visiteurs ; 3 premières sources ; 3 premières pages d'entrée | Pages, Sites d'origine |
| **Activation** | Visites avec prévision / visites (`ev/prevision` / visites) | Événements |
| **Engagement** | Favoris ajoutés ; ouvertures de la carte ; recherches avec choix ; comparateurs ; 5 spots et 3 bouées les plus vus | Événements, Pages |
| **Rétention** | Nouveaux ; retours J+1, J+7, J+30 ; **North Star** (`ev/nsm/2-jours`) | Événements (niveau B) |
| **Qualité** | Erreurs et données anciennes par type | Événements |
| **Écoute** | Avis reçus ; entretiens faits | Boîte `contact@` |

Plus tard, seulement si la revue manuelle devient pénible : un petit script qui lit l'export CSV de GoatCounter et remplit ce tableau. Il demanderait une clé d'API (secret GitHub). Non fait.

## 7. Séparation avec le chantier de Codex

Codex garde le SEO et le GEO : pages générées, canoniques, maillage, Search Console et ses protocoles J+7, J+14, J+28. Ce chantier-ci mesure **ce que les visiteurs font une fois sur le site**. Deux points de contact, à traiter ensemble : la correction d'A1, qui laisse la canonique intacte, et un éventuel script de mesure dans le gabarit `seo.page` (choix n° 6).

## 8. Ce qui a été fait sur cette branche

- Ce document.
- `tests/test_mesure_audience.py`, ajouté au job `surete` : il vérifie que l'application et chaque page de contenu chargent GoatCounter une seule fois, qu'aucun autre outil de mesure ou de publicité n'est chargé, et que la page Confidentialité nomme GoatCounter et l'absence de cookie.
- **Aucun changement** du site, de l'appli (PR #23 intacte), du moteur de prévision ou des pages SEO.

## 9. Étapes suivantes, après validation

1. Lot 1 : corriger A1, ajouter la fonction `track` et les événements du niveau A, compléter la page Confidentialité (lien d'opposition). Vérification dans le navigateur, sur ordinateur et sur téléphone, et requêtes GoatCounter observées.
2. Lot 2 : niveau B (`hlStats`), si l'exemption est confirmée.
3. Lot 3 : page `/avis/`, une fois `contact@houlalah.fr` actif.
4. Première revue hebdomadaire une semaine après la publication du lot 1.
