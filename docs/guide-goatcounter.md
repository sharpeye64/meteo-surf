# Lire les indicateurs dans GoatCounter (guide pour le porteur)

_Pour la revue de 15 minutes du lundi. Il faut seulement un navigateur et votre compte GoatCounter. Les nouveaux indicateurs n'apparaîtront qu'**après la publication** de la PR #35._

## 1. Ouvrir le tableau de bord

1. Allez sur **https://houlalah.goatcounter.com** et connectez-vous.
2. En haut, choisissez la période : **« Last week »**, ou les dates du lundi au dimanche précédents.
3. Notez toujours la colonne **« Visitors »** (visiteurs). C'est le nombre de visites, comptées par session de quelques heures. Ce n'est **pas** un nombre de personnes : une même personne revenue un autre jour compte deux fois.

## 2. Trouver chaque indicateur

| Ce que vous cherchez | Où regarder | Ligne à lire |
|---|---|---|
| Visites du site | Le grand total en haut | « Visitors » |
| D'où viennent les visiteurs | Bloc **Referrers** (sites d'origine) | Les 3 premiers |
| Pages d'entrée et pages vues | Liste **Pages** | Les lignes qui ne commencent **pas** par `ev/` |
| Spots consultés dans l'application | Liste Pages | `/?spot=nom-du-spot` |
| Spots consultés depuis Google | Liste Pages | `/spots/nom-du-spot/` |
| Bouées (pages) | Liste Pages | `/bouees/…` |
| **Visites avec une prévision** | Liste Pages, ligne d'événement | `ev/prevision` |
| Carte ouverte, donnée choisie, jour changé | Événements | `ev/carte/ouverte`, `ev/carte/donnee/houle` (ou `periode`, `vent`), `ev/carte/jour` |
| Recherche aboutie ou sans résultat | Événements | `ev/recherche/choix`, `ev/recherche/vide` |
| Favoris | Événements | `ev/favori/ajout`, `ev/favori/retrait` |
| Bouée choisie dans l'application | Événements | `ev/bouee/…` |
| Comparateurs | Événements | `ev/comparer/ouvert`, `ev/modeles/ouvert`, `ev/houle-detail/ouvert` |
| Passage guide → prévision | Événements | `ev/nav/guide-prevision` |
| Passage page Google → application | Événements | `ev/nav/page-spot-application` |
| Problèmes | Événements | `ev/erreur/serveur`, `ev/erreur/chargement`, `ev/erreur/carte`, `ev/donnees/anciennes` |

GoatCounter range les événements dans la même liste que les pages, souvent avec une petite mention « event ». Tapez `ev/` dans le filtre de la liste pour ne voir qu'eux.

## 3. Comment lire un chiffre d'événement

- Un événement veut dire : **« au moins une fois pendant cette visite »**. Si quelqu'un ajoute trois favoris dans la même visite, `ev/favori/ajout` compte **1**.
- Pour une proportion, comparez deux colonnes « Visitors », par exemple : _visites avec prévision ÷ visites du site_. Ne mélangez pas avec d'autres colonnes.
- Les visiteurs qui ont choisi « Ne plus être compté », qui ont un bloqueur de publicité ou qui naviguent sans JavaScript ne sont pas comptés. Les chiffres sont donc **sous-comptés, dans une proportion inconnue** (aucun moyen de la mesurer) : comparez les semaines entre elles, sans en tirer un nombre exact de visiteurs.
- **Pas de rétention** (qui revient à J+1, J+7, J+30) : ce n'est volontairement pas mesuré pour l'instant (voir [product-analytics.md](product-analytics.md), niveau B).

## 4. La fiche de la semaine (à recopier)

| Semaine du … | Chiffre |
|---|---|
| Visites du site | |
| 3 premières sources | |
| 3 premières pages d'entrée | |
| **Visites avec prévision** (`ev/prevision`) et part des visites | |
| Visites avec carte ouverte / recherche aboutie / recherche vide | |
| Visites avec favori ajouté / comparateur ouvert | |
| 5 spots et 3 bouées les plus vus | |
| Visites avec une erreur ou des données anciennes | |

**Signal d'alerte** : si `ev/erreur/…` ou `ev/donnees/anciennes` dépasse quelques visites dans la semaine, prévenez Claude Code ou René. Cela veut dire que des visiteurs ont vu un site en panne ou des prévisions en retard.

## 5. Deux réglages à vérifier une fois dans votre compte

- **Settings → Data collection** : laissez « Sessions » activé (sans cela, chaque page compterait comme une visite). Rien d'autre à activer.
- La **durée de conservation** des statistiques n'est pas réglable selon les pages d'aide de GoatCounter. Voir les réserves dans [product-analytics.md](product-analytics.md), § 4 bis.
