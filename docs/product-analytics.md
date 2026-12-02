# Mesure d'usage et écoute des utilisateurs (site web)

_Branche `claude/product-analytics`, PR #35. Première version le 02/12/2026 (Claude Code), mise à jour après la revue de René, puis **lots 1, 2 et 4 implémentés sur la branche** (§ 10). **Rien n'est en production** avant la revue finale de René. Guide de lecture pour le porteur : [guide-goatcounter.md](guide-goatcounter.md)._

## En bref

1. **Outil en place : GoatCounter**, sans cookie, gratuit, sur toutes les pages. Il compte **des pages vues et rien d'autre**. Aucun événement n'est mesuré : carte, recherche, favoris, comparateurs, erreurs.
2. **Défaut de comptage** : une visite de l'application sur `/?spot=x` est rangée sous `/spots/x/`, avec la page Google du même spot.
3. **Rétention et North Star** : impossibles avec l'outillage actuel. Le « repère local » proposé (niveau B) **n'est pas validé**. Toute lecture ou écriture sur l'appareil relève de l'article 82, et l'exemption de consentement reste à **démontrer** : l'absence d'identifiant ne suffit pas. Sans cette preuve, pas de niveau B sans consentement.
4. **Lots validés par René, codés sur la branche après accord du porteur (§ 10)** : correction du comptage (A1), événements anonymes (A), option « Ne plus être compté » avec la page Confidentialité (prioritaire), puis page d'avis.
5. **Aucun nouvel outil ni abonnement.**

## Revue de René (PR #35) — décisions

| # | Choix | Verdict | Conditions |
|---|---|---|---|
| 1 | Corriger A1 | **Oui** | SEO inchangé. Solution testée en navigateur, sans double comptage initial ni perte du site d'origine. Paramètres filtrés (§ 2) |
| 2 | Événements A | **Oui, sous conditions** | Nombre de valeurs possibles limité. Aucune saisie, coordonnée, identifiant ni texte libre. Métriques nommées selon ce qu'elles mesurent vraiment (§ 2) |
| 3 | Repère local `hlStats` (B) | **Non validé** | Exemption à démontrer point par point (§ 4) avant toute revue séparée. Sinon, consentement |
| 4 | « Ne plus être compté » et page Confidentialité | **Oui, prioritaire** | Option persistante, vérifiée dans le réseau. Ne pas revendiquer une conformité non démontrée. Tests fonctionnels |
| 5 | Page `/avis/` | **Oui, plus tard** | Après confirmation que `contact@houlalah.fr` reçoit les messages. Information sur le traitement et la conservation des messages |
| 6 | Mesure sur `/spots/x/` | **Oui, avec Codex** | Changement minimal du gabarit. Canonique et rendu inchangés. Même opposition. Tests de double comptage et de page sans JavaScript |

---

## 1. Audit de l'existant

### Outils

| Outil | Où | Ce qu'il fait | Coût |
|---|---|---|---|
| **GoatCounter** (`houlalah.goatcounter.com`) | `web/index.html` l. 19 ; gabarit `seo.page` (`pipeline/seo.py` l. 200), donc les pages spots, bouées, régions, destinations, guides et pages de contenu | Pages vues | 0 € : service gratuit pour un « usage public raisonnable », personnel ou petite et moyenne entreprise ([conditions](https://www.goatcounter.com/terms)) |
| **Search Console** | hors code | Impressions, clics et requêtes Google | 0 €. **Chantier de Codex**, auquel ce document ne touche pas |
| Journaux GitHub Pages | hébergeur | Adresses IP techniques, inaccessibles pour nous | — |

### Données collectées par GoatCounter

Le script (`gc.zgo.at/count.js`, 9,2 Ko, chargé en `async`) envoie, à chaque page vue : le chemin, le titre, le site d'origine (`referrer`, ou `ref` / `utm_source` dans l'adresse), la taille d'écran et le navigateur. Le pays et la région sont déduits de l'IP, qui n'est pas conservée selon [sa politique](https://www.goatcounter.com/help/privacy). Pas de cookie. Le stockage local ne sert qu'à la clé de désinscription `skipgc`. Les visiteurs sont comptés **par session** ([aide « sessions »](https://www.goatcounter.com/help/sessions)) : il n'y a pas de suivi d'un jour à l'autre. `localhost` n'est pas compté.

### Événements disponibles

| Mesuré aujourd'hui | Comment |
|---|---|
| Ouverture de chaque page | Comptage automatique |
| Changement de spot dans l'application | `goatcounter.count({path:'/?spot=<slug>'})` dans `render()` (`web/index.html` ~l. 5486), sauf au premier affichage |

Rien d'autre : recherche, favoris, carte, bouées choisies dans l'application, comparateurs, modèles, erreurs de données, mode de secours Open-Meteo (`load()` → `state.mode='live'`).

### Anomalies constatées

- **A1 — Deux parcours sous le même chemin.** Le script de la ligne 9 de `web/index.html` pose la canonique `https://houlalah.fr/spots/<slug>/` **avant** GoatCounter, qui prend la canonique comme chemin par défaut ([aide JS](https://www.goatcounter.com/help/js), fonction `get_path` de `count.js`). Une arrivée sur `/?spot=x` est donc comptée `/spots/x/`. Un changement de spot dans l'application, lui, est compté `/?spot=x`. _À vérifier dans le navigateur : une arrivée sur `/` qui ouvre directement un favori peut aussi être comptée `/spots/x/`, selon le moment où le script se charge._
- **A2 — Page Confidentialité incomplète.** Elle ne cite pas toutes les clés de stockage local (`radarViews`, `pvTheme`, `pvDA`…) et ne propose pas de moyen de s'opposer au comptage.
- **A3 — `contact@houlalah.fr`** est encore noté « adresse à créer ».

### Parcours mesurables aujourd'hui

- **Pages d'entrée et sources** : oui.
- **Spots consultés** : oui en partie, mais mélangés à cause d'A1.
- **Régions** : par les pages régions seulement.
- **Bouées** : par les pages `/bouees/x/` seulement.
- **Guide → prévision** : non.
- **Rétention** : non.

### RGPD et CNIL : état des lieux, pas certificat

Aujourd'hui, le site ne lit ni n'écrit rien sur l'appareil pour la mesure (hors `skipgc`, posée seulement par un visiteur qui se désinscrit). Il n'y a ni cookie ni identifiant, et le visiteur est informé par la page Confidentialité. **La conformité n'est pas démontrée formellement pour autant.** Il manque une option d'opposition, une description complète des destinataires, des durées et des usages du stockage local, et la vérification de l'engagement contractuel de GoatCounter (sous-traitance, transferts éventuels). Voir le lot 1.

### Performances

Un script de 9,2 Ko chargé en `async` et une petite requête par page vue : c'est négligeable devant l'océan WebGL et MapLibre. Les lots proposés n'ajoutent **aucun script** et seulement quelques requêtes dédoublonnées par chargement.

---

## 2. Plan de mesure

### Niveaux

| Niveau | Contenu | Stockage sur l'appareil | Statut |
|---|---|---|---|
| **A** | Correction d'A1 et événements anonymes | Aucun (hors `skipgc` en cas d'opposition) | **Validé sous conditions** |
| **B** | Repère local de dates (rétention, North Star) | Oui | **Non validé** : exemption à démontrer, sinon consentement |
| **C** | Identifiant persistant ou compte | Identifiant | Écarté |

### Correction d'A1 : conditions

- Chemin donné explicitement à GoatCounter (réglage `path`), ou comptage automatique désactivé (`no_onload`) puis un seul comptage manuel. La solution est choisie **après test en navigateur** : un seul comptage au chargement, et le site d'origine conservé.
- **Liste blanche** des paramètres : seul `spot` est gardé, et seulement s'il correspond à un slug connu (`^[a-z0-9-]{2,60}$`). Tous les autres paramètres sont retirés du chemin, en particulier `utm_*`, `da`, et tout identifiant éventuel. La source de campagne reste lue par GoatCounter comme site d'origine, sans entrer dans le chemin.
- La canonique (SEO) n'est pas modifiée.

### Événements A : règles

- **Nombre de valeurs possibles limité** : uniquement des noms fixes ou des slugs de spots et bouées connus. Jamais de texte saisi, de coordonnées, d'identifiant ou de contenu libre.
- Fonction `track(path)` : elle ne fait rien si GoatCounter est absent, bloqué ou désactivé par l'opposition, et ne compte chaque chemin **qu'une fois par chargement de page**.
- Conséquence sur le sens des chiffres : un événement veut dire **« au moins une utilisation pendant ce chargement de page »**. Ce n'est ni un nombre de clics ni une séquence de navigation. GoatCounter regroupe en plus par session. Les métriques sont donc nommées « sessions ayant utilisé X ».
- **Pas de division entre unités différentes.** On compare toujours la colonne « visiteurs » (sessions) de GoatCounter pour un événement à la même colonne pour le site. On ne divise jamais un nombre d'événements par un nombre de visites.

### Indicateurs

| Indicateur | Niveau | Mesure | Ce que le chiffre veut dire |
|---|---|---|---|
| Visiteurs | Existant | Visiteurs GoatCounter | Sessions, pas des personnes |
| Sessions avec prévision | A | `ev/prevision` | Sessions où une prévision a été affichée dans l'application |
| Nouveaux / récurrents | B (non validé) | — | Non mesurable pour l'instant |
| Rétention J+1, J+7, J+30 | B (non validé) | — | Non mesurable pour l'instant |
| Sources, pages d'entrée | Existant, puis fiables après A1 | Sites d'origine, pages | — |
| Spots consultés | A | `/?spot=x` (application) et `/spots/x/` (page Google), distincts | Pour `/spots/x/` sans le lot 6 : page vue, pas « prévision consultée » au sens de l'application |
| Régions | A | Pages régions et regroupement des spots hors ligne | — |
| Bouées | A | Pages `/bouees/x/` et `ev/bouee/<slug>` | Sessions ayant choisi cette bouée dans l'application |
| Carte | A | `ev/carte/ouverte`, `ev/carte/donnee/<houle\|periode\|vent>`, `ev/carte/jour` | Sessions ayant ouvert la carte ou changé la donnée ou le jour |
| Recherche | A | `ev/recherche/choix`, `ev/recherche/vide` | Sessions ayant choisi un résultat, ou n'ayant rien trouvé. **Jamais le texte tapé** |
| Favoris | A | `ev/favori/ajout`, `ev/favori/retrait` | Sessions ayant ajouté ou retiré un favori |
| Comparateurs | A | `ev/comparer/ouvert`, `ev/modeles/ouvert` | Sessions ayant ouvert « Comparer » ou « Modèles » |
| Guides → prévisions | A | `ev/nav/guide-prevision` (application ouverte avec un `document.referrer` en `/guide/…`, rien de stocké) | Sessions passées d'un guide à la prévision |
| Erreurs | A | `ev/erreur/serveur`, `ev/erreur/direct`, `ev/erreur/carte`, `ev/donnees/anciennes` (prévision de plus de 3 h) | Sessions ayant subi ce problème |

**Ne jamais collecter** : le texte des recherches, la position, les coordonnées sur la carte, un identifiant, l'IP, un enregistrement de session, une carte de chaleur.

### Où déclencher les événements A

| Événement | Point d'accroche existant |
|---|---|
| `ev/prevision` | `render()`, quand `!BOOT_HOME` |
| `ev/carte/…` | `homeOpen()`, choix de donnée et de jour de l'accueil |
| `ev/recherche/…` | `homeSearch()` et recherche de la page de prévisions |
| `ev/favori/…` | gestionnaires `favBtn` et `hoFv` (l. ~5615, 5681, 6106) |
| `ev/bouee/<slug>` | changement de bouée dans « La bouée » |
| `ev/comparer/ouvert`, `ev/modeles/ouvert` | ouverture de « Comparer » (`pvCmpHtml`) et de « Modèles » |
| `ev/erreur/…`, `ev/donnees/anciennes` | `load()`, `homeLoadLib()`, lecture de `meta` |

### Niveau B : en attente, et méthode corrigée

**Il n'est pas implémenté.** S'il est réexaminé un jour, avec une exemption démontrée ou avec consentement, il faudra corriger la méthode de la première version :

- **Une vraie rétention par cohorte** suit la même population. Chaque événement porterait donc la semaine de la première visite : `ev/nouveau/c2026-W49` et `ev/retour-j7-13/c2026-W49`. Rétention de la cohorte W49 = retours de la cohorte W49 / nouveaux de la cohorte W49. La première version divisait les retours d'une semaine par les nouveaux de la semaine précédente : ce n'est pas la même population.
- **Les fenêtres sont nommées par ce qu'elles mesurent** : « retour entre J+7 et J+13 », et non « J+7 ».
- **La North Star devient « navigateurs actifs au moins 2 jours dans la semaine »**, une approximation et non un compte exact de surfeurs. La navigation privée, l'effacement du navigateur, les bloqueurs, les refus et les appareils multiples créent des biais **qui peuvent varier dans le temps**.
- Tests à prévoir : fuseau horaire, vendredi et dimanche, changement d'année et de semaine ISO, rechargement, opposition.

### North Star : position actuelle

- **Proposée** : utilisateurs distincts consultant une prévision au moins deux jours différents dans la semaine.
- **Faisabilité** : **non mesurable aujourd'hui**. Les personnes distinctes demanderaient un compte (écarté). Les navigateurs distincts demanderaient le niveau B (non validé).
- **Indicateur provisoire, mesurable avec le lot A** : **sessions avec prévision par semaine** (`ev/prevision`, colonne visiteurs). Il mesure le volume d'usage, pas l'habitude. Il suffit à suivre l'activation et la tendance en attendant une décision sur B.
- Pour couvrir aussi les pages `/spots/x/`, il faut le lot 6, coordonné avec Codex.

---

## 3. Lots et ordre de réalisation

1. **Lot 1, prioritaire : opposition et Confidentialité.** _Fait sur la branche (§ 10)._
   - Lien « Ne plus être compté » sur la page Confidentialité. Il pose `skipgc` et affiche clairement l'état, avec un lien pour annuler.
   - **Vérification dans le réseau** : plus aucune requête vers GoatCounter, ni page vue ni événement.
   - Mise à jour de la page : usages du stockage local, destinataire et hébergement de GoatCounter, finalités, durées vérifiées. Sans affirmer une conformité non démontrée.
2. **Lot 2 : A1 et événements A**, selon les règles du § 2. _Fait sur la branche (§ 10)._
3. **Lot 3 : page `/avis/`**, après confirmation que `contact@houlalah.fr` reçoit les messages (§ 5).
4. **Lot 4 : mesure des pages `/spots/x/`**, avec Codex. _Fait sur la branche (§ 10)._
5. **Niveau B** : revue séparée, seulement avec un dossier d'exemption complet (§ 4) ou un consentement.

Chaque lot est implémenté sur la branche **après accord du porteur**, puis vérifié en navigateur, sur ordinateur et sur téléphone, avant toute publication.

## 4 bis. Conditions de GoatCounter et réserves réglementaires (vérifiées le 02/12/2026)

Lecture des pages publiques de GoatCounter : [conditions](https://www.goatcounter.com/terms), [confidentialité](https://www.goatcounter.com/help/privacy), [RGPD](https://www.goatcounter.com/help/gdpr), [sessions](https://www.goatcounter.com/help/sessions).

- **Coût** : gratuit pour un « usage public raisonnable ». Une petite entreprise est acceptée, seul un très gros volume (des millions de pages par jour) ne l'est pas. Aucun abonnement n'est nécessaire. _La mention « usage non commercial » de la première version et de `ARCHITECTURE.md` était inexacte : elle est corrigée._
- **Opérateur et hébergement** : service exploité par une personne physique, depuis l'Irlande. Les données sont hébergées chez Hetzner, en Allemagne et en Finlande (UE). Aucun transfert hors UE n'est mentionné.
- **Données** : GoatCounter déclare ne stocker ni l'IP, ni le User-Agent complet, ni aucun identifiant. Les visites sont comptées avec une empreinte (site, navigateur, IP) gardée **8 heures en mémoire** seulement. La localisation est donnée au niveau du pays.
- **Réserves, non levées** :
  - **Pas de contrat de sous-traitance (DPA) proposé** sur les pages lues. Or GoatCounter reçoit l'IP au moment de la requête et agit comme sous-traitant (art. 28 RGPD). → Demander un DPA à l'opérateur, ou accepter et documenter le risque (décision du porteur, avis de René).
  - **Durée de conservation** des statistiques globales : non indiquée et non réglable selon les pages lues. Il est seulement dit que la suppression du compte efface les données, avec des sauvegardes gardées jusqu'à 30 jours.
  - La page RGPD de GoatCounter dit seulement qu'un bandeau n'est « probablement » pas nécessaire et conseille de consulter un juriste. **Ce n'est pas une preuve de conformité de notre dispositif.**
  - L'opposition (`skipgc`) écrit une clé dans le navigateur, à la demande du visiteur et pour son seul choix : c'est une écriture nécessaire au service demandé.
  - Les événements n'ajoutent aucune lecture ni écriture sur l'appareil, et aucune donnée sur la personne. Ils reçoivent le même traitement que les pages vues.
- **Ce que cela veut dire** (revue finale de René) : l'absence de cookie et d'identifiant **ne démontre pas à elle seule** l'exemption CNIL ni la conformité du traitement. La CNIL demande d'examiner la configuration précise ([CNIL, mesurer la fréquentation](https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications)). Cette PR **ne tranche pas** ce point.
- **Décision du responsable de traitement, à prendre avant tout déploiement** (le porteur, avec l'avis de René). Elle est à consigner ici, avec sa date :

  | Option | Ce qu'elle implique | Coût |
  |---|---|---|
  | A. Demander un DPA à l'opérateur de GoatCounter, et la durée de conservation | Un e-mail du porteur ; on déploie seulement si la réponse est satisfaisante | 0 € |
  | B. Héberger GoatCounter nous-mêmes (logiciel libre), chez un hébergeur de l'UE qui fournit un DPA | Un serveur à maintenir ; durée de conservation maîtrisée | Abonnement d'hébergement : **validation du porteur nécessaire** |
  | C. Un autre outil de mesure européen qui fournit un DPA et une configuration exemptée documentée | Nouvel outil, donc nouvel audit | Souvent payant : **validation du porteur nécessaire** |
  | D. Accepter le risque en l'état | Décision motivée et écrite du responsable | 0 € |

  _Décision : en attente._ Aucune de ces options n'est mise en œuvre dans cette PR. Le niveau B reste exclu dans tous les cas.

## 4. Exemption CNIL : ce qu'il faudrait démontrer pour le niveau B

Sources : [CNIL, solutions pour les outils de mesure d'audience](https://www.cnil.fr/fr/cookies-solutions-pour-les-outils-de-mesure-daudience) ; [CNIL, mesurer la fréquentation](https://www.cnil.fr/fr/mesurer-la-frequentation-de-vos-sites-web-et-de-vos-applications).

| Condition | Ce qu'il faut documenter |
|---|---|
| Finalité strictement limitée à la mesure d'audience du seul site | Usage exact de chaque donnée stockée et envoyée |
| Statistiques exclusivement anonymes | Absence de donnée par personne dans GoatCounter |
| Aucun recoupement avec d'autres traitements | Ce qui est fait des exports |
| Aucun suivi entre sites | Configuration GoatCounter |
| Information et opposition effectives | Lot 1, testé dans le réseau |
| Durée de vie du traceur fixe de 13 mois au plus, sans renouvellement | Code et test |
| Conservation des informations de 25 mois au plus | Réglage du compte GoatCounter (porteur) |
| Obligations et contrat de GoatCounter, transferts éventuels | Conditions et politique de GoatCounter |
| Auto-évaluation | Outil d'auto-évaluation de la CNIL appliqué à la configuration précise |

La déclaration générale RGPD de GoatCounter **ne prouve pas** l'exemption d'un dispositif modifié comme le nôtre.

---

## 5. Écoute des utilisateurs

**Principe** : on demande sans interrompre. Pas de pop-up, pas de questionnaire obligatoire, pas de nouvel outil payant.

1. **Lien discret « Un avis sur Houlalah ? »** dans le pied de page et dans le menu de l'accueil. Il mène à `/avis/`, générée par `pipeline/pages.py` comme « À propos ». La page contient six questions ouvertes **facultatives** et un bouton « Répondre par e-mail », qui ouvre un e-mail déjà rempli vers `contact@houlalah.fr`. Elle dit à qui va le message, à quoi il sert et combien de temps il est gardé. Aucun formulaire et aucun service tiers. **Uniquement après confirmation que l'adresse reçoit les messages.**
   - Qu'est-ce qui vous amène sur Houlalah, et à quel moment de votre semaine ?
   - Quels sites ou applications regardez-vous aussi pour décider d'aller à l'eau ?
   - Qu'est-ce qui vous plaît, ou vous sert vraiment ?
   - Qu'est-ce qui vous manque ?
   - Qu'est-ce qui vous ferait revenir plus souvent, ou au contraire ne pas revenir ?
   - Sur téléphone : que cherchez-vous en premier, depuis la plage ou avant de partir ?
   - (facultatif) « D'accord pour en parler 15 minutes ? Dites-le dans votre message. »
2. **Huit entretiens de 15 à 20 minutes**, avec le même guide : quatre personnes venues de `/avis/` et quatre rencontrées par le porteur dans un club ou un surfshop. **Les notes restent privées**, hors du dépôt Git public. Seule une synthèse réellement anonymisée (thèmes et nombre de personnes, sans prénom ni initiales) peut entrer dans `docs/`.
3. Option non retenue pour l'instant : un formulaire hébergé, qui suppose un compte et l'accord du porteur.

---

## 6. Pilotage : tableau de bord

**Solution** : le tableau de bord gratuit de GoatCounter et une revue hebdomadaire de 15 minutes. Les chiffres ci-dessous sont recopiés dans un tableau privé ou dans `docs/suivi-usage.md` (agrégats seulement).

| Étape | Chiffre de la semaine (toujours la colonne « visiteurs » = sessions) |
|---|---|
| **Acquisition** | Sessions ; 3 premières sources ; 3 premières pages d'entrée |
| **Activation** | Sessions avec prévision (`ev/prevision`), comparées aux sessions du site |
| **Engagement** | Sessions ayant ajouté un favori, ouvert la carte, choisi un résultat de recherche, ouvert un comparateur ; 5 spots et 3 bouées les plus vus |
| **Rétention** | Non mesurable tant que le niveau B n'est pas tranché ; suivre l'indicateur provisoire « sessions avec prévision par semaine » |
| **Qualité** | Sessions avec erreur, par type |
| **Écoute** | Avis reçus ; entretiens faits |

Plus tard, seulement si la revue manuelle devient pénible : un script qui lit l'export CSV de GoatCounter (clé d'API en secret GitHub). Non fait.

## 7. Séparation avec le chantier de Codex

Codex garde le SEO et le GEO : pages générées, canoniques, maillage, Search Console. Ce chantier mesure ce que les visiteurs font une fois sur le site. Points de contact : la correction d'A1 (la canonique reste intacte) et le lot 4 (gabarit `seo.page`).

## 8. Tests

- `tests/test_mesure_audience.py` (job `surete`) est un **garde-fou statique**. Il vérifie que le code HTML charge GoatCounter une fois et ne contient pas d'autre outil de mesure connu, et que la page Confidentialité le nomme. **Ce n'est ni une preuve de conformité RGPD/CNIL, ni une preuve d'absence de tout autre traceur, ni un test des événements.**
- Scénarios en navigateur à ajouter avec les lots 1 et 2, requêtes observées dans le réseau :
  - entrée sur `/?spot=x` ;
  - page SEO `/spots/x/` ouverte directement ;
  - navigation interne entre spots ;
  - rechargement ;
  - GoatCounter bloqué (bloqueur de publicité) ;
  - opposition activée, puis annulée ;
  - adresse avec `utm_source` et paramètres inconnus ;
  - page sans JavaScript (lot 4).

## 9. Ce qui a été fait avant implémentation

- Ce document et le test statique, sans changement du site.

## 10. Implémentation des lots 1, 2 et 4 (02/12/2026, accord du porteur, non publiée)

### Comment ça marche

- **Un seul bloc de mesure** (`GC_HEAD` dans `pipeline/seo.py`), **copié à l'identique** dans `web/index.html` ; le test refuse toute différence. Il remplace l'ancienne balise GoatCounter et il :
  - désactive le comptage automatique (`no_onload`) et compte lui-même la page d'entrée **une seule fois**. Le chemin est l'adresse **sans ses paramètres**, sauf `?spot=` **sur l'accueil `/` seulement**, et seulement pour un spot de la liste `SPOTS` (vérifié une fois la page chargée). Sur toute autre page (`/spots/…/`, `/bouees/…/`, `/guide/…/`), ou si la liste est absente, c'est le chemin seul. La canonique n'est **jamais** lue : **A1 est corrigé sans toucher au SEO** ;
  - n'envoie que `ref`, `utm_source`, `utm_medium` et `utm_campaign`, et seulement si leur valeur est propre (lettres, chiffres, `.`, `_`, `-`, 40 caractères au plus). `fbclid`, `gclid`, `da` et tout autre paramètre sont retirés ;
  - offre `hlTrack(nom)`, qui ne compte chaque événement qu'**une fois par chargement de page**, et `hlPage(chemin)` pour les changements de spot. Les deux gardent les envois en file d'attente tant que GoatCounter n'est pas chargé ;
  - attend qu'un onglet ouvert en arrière-plan devienne visible avant de compter ;
  - en cas d'opposition (`skipgc`), **ne charge même pas** `count.js` et n'envoie rien.
- **Événements** (21 appels, noms fixes ou valeurs bornées, vérifiés par le test) : `prevision`, `carte/ouverte`, `carte/donnee/{houle,periode,vent}`, `carte/jour`, `recherche/choix`, `recherche/vide` (rien trouvé 1,5 s après la dernière frappe, sans le texte), `favori/{ajout,retrait}`, `bouee/<identifiant>`, `comparer/ouvert`, `modeles/ouvert`, `houle-detail/ouvert`, `nav/guide-prevision`, `nav/page-spot-application`, `erreur/serveur`, `erreur/chargement`, `erreur/carte`, `donnees/anciennes`.
- **Lot 4, pages spots** : le tableau de la semaine porte `data-hl-prevision` (seulement s'il contient des jours). Le bloc commun envoie alors `ev/prevision`, le même événement que l'application : « sessions avec prévision » couvre ainsi l'application et les pages Google. **Le rendu et la canonique ne changent pas** ; sans JavaScript, rien n'est compté.
- **Lot 1, page Confidentialité** (`pipeline/pages.py`) : elle décrit ce qui est compté, les fonctions mesurées, la session de 8 heures, l'opérateur et l'hébergement, la finalité, la liste à jour du stockage local, et ajoute le bouton **« Ne plus être compté » / « Être compté à nouveau »**. Le bouton est caché sans JavaScript, et un message s'affiche si le stockage est bloqué. Elle ne revendique aucune conformité.

### Coordination avec Codex (gabarit SEO)

Seulement deux changements dans `pipeline/seo.py` : la ligne GoatCounter du `<head>` de `page()` est remplacée par `{GC_HEAD}`, et l'attribut `data-hl-prevision` est ajouté sur le tableau de la semaine de `spot_page()`. Les branches de Codex qui touchent `seo.py` (`codex/seo-geo-guides`, `codex/seo-regions-villes`, `codex/seo-spots-v2`) ne modifient pas ces deux lignes. **À garder par Codex** : le placeholder `{GC_HEAD}` dans `page()`, et l'attribut sur le tableau des prévisions s'il est refait. Le test `tests.test_mesure_audience` échoue si l'un des deux disparaît.

### Vérifications faites

- **Tests automatisés**, tous dans le job `surete` :
  - `tests/mesure_site.test.js` (25 cas, faux GoatCounter) : chemins, `?spot=` refusé hors de l'accueil (`/spots/mundaka/?spot=autre`, `/guide/…/?spot=…`, `/bouees/…/?spot=…`) ou pour un spot inconnu, paramètres filtrés, file d'attente, une fois par chargement, opposition sans chargement du script, onglet caché, page encore en chargement, stockage bloqué, page spot ;
  - `tests/mesure_countjs.test.js` (15 cas) : **le vrai `count.js`** de GoatCounter (copie figée `tests/fixtures/goatcounter-count.js`, licence ISC, empreinte SHA-256 vérifiée), exécuté dans un environnement isolé. Aucune requête réseau : l'envoi est intercepté, et toute autre voie d'envoi fait échouer le test. Il vérifie le chemin réel malgré une canonique différente, le marqueur d'événement, la campagne filtrée, le referrer, le titre, l'absence de doublon, l'absence de toute requête après opposition (avant ou pendant la visite) ;
  - `tests/test_mesure_audience.py` : bloc identique partout, événements bornés, page spot marquée, opposition présente, et **aucun appel direct à GoatCounter** hors du bloc commun (`web/index.html`, tout `pipeline/`, pages générées). Il aurait détecté l'ancien `render_v1`.
  - Toutes les suites existantes du robot et du site restent vertes.
- **Navigateur, requêtes réelles** : copie locale du site, avec un serveur de test qui redirige le compteur vers lui-même et note chaque requête. **Aucune requête vers houlalah.goatcounter.com : les statistiques réelles ne sont pas faussées.** Constaté sur ordinateur (1366 px) et sur téléphone (375 px) :
  - entrée `/?spot=lacanau-ocean&utm_source=test&fbclid=…` : chemin `/` (spot inconnu), seul `utm_source` transmis ;
  - entrée `/?spot=mundaka` : chemin `/?spot=mundaka`, canonique toujours `/spots/mundaka/` ;
  - accueil : `ev/carte/ouverte`, choix de période et de vent, recherche vide puis aboutie, jour changé ;
  - prévision : favori ajouté puis retiré, Modèles, Détail de la houle, Comparer, bouée choisie, chacun **une fois** ;
  - page spot `/spots/mundaka/` : page vue et `ev/prevision`, puis clic vers l'application : `/?spot=mundaka`, `ev/nav/page-spot-application`, `ev/prevision` ;
  - guide → application : `ev/nav/guide-prevision` ;
  - opposition : **zéro requête** et `count.js` non chargé, dans l'application comme sur les pages spots ; après « Être compté à nouveau », comptage normal ; un rechargement compte une fois de plus, sans doublon ;
  - aucune régression visuelle constatée sur la prévision (ordinateur) et sur l'accueil (téléphone) ; aucune erreur de console liée au code.
- **Pas vérifiable avant publication** : l'arrivée des données dans le vrai tableau de bord GoatCounter. Le format des requêtes est vérifié avec le vrai `count.js`, mais la **réception** côté GoatCounter hébergé reste à confirmer à la première revue après une publication autorisée ([guide](guide-goatcounter.md)). Les essais en navigateur sont des essais locaux.
