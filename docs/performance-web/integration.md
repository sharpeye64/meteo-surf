# Intégration de la performance web · PR #39

## Parcours retenu

L’accueil répond aux recherches de noms, de communes et de régions depuis le catalogue qu’il embarquait déjà. Le champ et les résultats existants restent en place lors de l’enrichissement, avec la sélection et la position du curseur. Avant l’index, un résultat ouvre la fiche publique datée. Dès que l’index est disponible, un clic normal ouvre l’aperçu interactif et conserve l’accès à la fiche datée en cas d’attente ou d’erreur. L’adresse de la fiche interactive et le retour navigateur sont conservés.

Le format de la PR #21 est produit à partir du fichier final par le robot existant. L’accueil reçoit les cinq valeurs par créneau et les dernières mesures. Le détail reste intégral, avec les modèles, les marées, les historiques et la comparaison des autres spots. Son téléchargement commence seulement après sélection d’un spot, dans la mesure où la connexion et les préférences d’économie de données le permettent. L’accueil ne transfère aucun détail pendant une simple consultation de la carte. Leaflet sort du chargement initial. MapLibre reste le moteur de carte. Il démarre après l’index et cède temporairement la priorité à une recherche active ou à une ouverture du détail. La variante qui lance systématiquement MapLibre tôt a été écartée, car elle a retardé l’affichage des valeurs météo.

## Cohérence et cache

- L’index porte la version du schéma, le catalogue, les instants ISO avec décalage et le SHA-256 des octets du JSON intégral. Deux sorties différentes générées dans la même minute ont des empreintes différentes. L’export vérifie l’égalité des axes houle/vent en temps absolu, sans arrondir les nombres. Le contrôle avant publication reconstruit l’index à partir de la sortie et du catalogue, puis vérifie l’égalité.
- L’index et le détail vivent séparément. Si un clic reçoit une nouvelle édition complète, seul le détail bascule. Au retour, l’accueil reconstruit sa carte à partir de cette édition, au lieu de combiner valeurs, bouées ou modèles de deux sorties. Un détail dont la date de génération précède celle de la carte laisse la fiche datée disponible.
- Le service worker précharge la coque et les logos. Les fichiers météo sont revalidés sur le réseau et conservés après validation. La PWA reprend la dernière copie réellement téléchargée en cas de panne réseau ou serveur, avec l’indication de copie et l’heure de collecte. Les mesures gardent leur propre horodatage et les créneaux expirés sortent de la sélection courante. Une première visite de la carte suffit pour retrouver l’index hors ligne. Le détail hors ligne nécessite un premier téléchargement ou un détail déjà conservé par l’ancien service worker.

### Stabilisation après la dernière revue

L’accueil essaie l’index, puis le détail sur le réseau. Si les deux échouent, il revalide les copies locales et utilise l’édition exploitable la plus récente. À édition identique, la copie de l’index suffit pour l’accueil. Le détail dispose du même repli après erreur HTTP ou de contenu. Si sa seule copie est plus ancienne que la carte affichée, le lien vers la fiche datée reste disponible.

Le délai de lecture est remis à zéro à chaque bloc reçu. Six secondes sans activité après les en-têtes interrompent la lecture et déclenchent le repli. Un stockage indisponible laisse les requêtes réseau fonctionner. Les écritures dans Cache Storage sont sérialisées entre onglets par fichier. L’heure de génération, puis l’ordre de départ des requêtes à la même minute, empêchent une écriture tardive de rétablir une ancienne copie. Si le verrou est indisponible, le navigateur continue à lire les copies existantes et à utiliser le réseau.

Le banc Chromium et WebKit rejoue index 404 et détail 503, JSON invalide, réponses interrompues après les en-têtes, flux bloqué, absence de détail local et stockage refusé. Il vérifie aussi le retour vers une fiche datée lorsque le détail en cache précède la carte, et la conservation des deux fichiers récents après une écriture tardive dans un autre onglet.

## Benchmark avant et après

Chromium sur poste Windows, profil iPhone 15 Pro émulé, 150 ms, 1,6 Mbit/s descendant et 0,75 Mbit/s montant, CPU ×4. Les deux versions reçoivent la même édition publique du 2 décembre à 12 h 05, servie localement avec le même gzip. MapLibre, ses polices et son fond restent servis par les CDN. Un parcours ouvre l’accueil, saisit « Anglet », attend si nécessaire les valeurs, sélectionne « Les Cavaliers », puis ouvre le détail dès que le bouton apparaît. Le résultat précoce est également cliquable vers la fiche statique, selon le test dédié. Temps depuis la navigation, exprimés en secondes.

| Parcours | Accueil actuel | Intégration PR #39 |
|---|---:|---:|
| Résultat à froid, médiane de 5 essais | 7,08 | **1,74** |
| Aperçu interactif avec valeurs à froid | 7,35 | **3,76** |
| Détail interactif à froid | 9,48 | **8,81** |
| Résultat au retour, médiane de 3 essais | 3,69 | **3,18** |
| Aperçu interactif au retour | 4,40 | **4,20** |
| Détail interactif au retour | 6,13 | **5,58** |

Les retours passent par le service worker et la revalidation HTTP. Le seuil de deux secondes est atteint pour la recherche à froid dans ce banc. Il reste à évaluer sur réseau public et sur téléphones physiques. Au premier essai exploratoire, lancer MapLibre tôt a donné une médiane de **6,55 s** jusqu’à l’aperçu, contre **3,58 s** sans ce départ anticipé. En laissant ensuite les tuiles concurrencer le détail, le détail atteignait **15,07 s**. La priorité au parcours sélectionné corrige cet effet dans la série finale.

Sur un parcours carte séparé, sans saisie, le premier marqueur cliquable apparaît à **5,62 s** contre **9,70 s** auparavant. Le signal de fin de chargement des tuiles passe de **28,90 s à 24,95 s**. Il s’agit d’un seul essai par version et d’un signal de complétude, distinct du premier marqueur utilisable. Le clic sur un marqueur a bien ouvert l’aperçu de son spot.

Les résultats bruts de cette phase sortent directement du script navigateur. La synthèse précédente dans `resultats.json` retenait les temps arrondis en millisecondes, les marques de performance et les ressources météo, en excluant les valeurs comparées. Le fichier de cette phase garde les timings par parcours et les libellés vérifiés, sans publier un corpus complet de prévisions dans le dépôt.

## Vérification et reproduction

Le banc vérifie l’identité des résultats enrichis à Anglet, la parité des cinq séries horaires des 214 spots et une empreinte de l’état détaillé complet (modèles, marées, mesures, orientations et séries). Il couvre l’index retardé, absent, corrompu ou interrompu, le clic pendant l’attente, le retour navigateur, l’édition différente dans la même minute, les favoris, les bouées, le lien profond, la revalidation 304, l’absence de précharge du JSON intégral, la copie hors ligne et l’expiration de la carte. Ces scénarios ont été rejoués dans Chromium et dans WebKit sur ordinateur. La validation Safari sur l’iPhone physique reste une étape de recette.

```powershell
# Depuis la racine du dépôt. Installer playwright-core@1.65.1 en dehors du dépôt,
# puis Chromium et WebKit avec la CLI de ce même paquet. Renseigner NODE_PATH.
python -m tests.test_home_index
python -m tests.perf_fixture ../perf-deterministic
node tests/home_browser.test.cjs ../perf-deterministic
$env:PERF_WEBKIT = '1'
node tests/home_browser.test.cjs ../perf-deterministic
Remove-Item Env:PERF_WEBKIT
# La mesure demande Chromium. Pointer ici sur le même instantané public pour les deux versions.
$env:PERF_VARIANTS = 'before,after'
$env:PERF_MAP_ROUNDS = '1'
node tests/home_browser.test.cjs ../perf-lab ../perf-lab/integration-final.json
```

Le jeu simulé est stable pour ce catalogue et porte une marque de test. L’assembleur d’aperçu refuse cette marque. SHA-256 du JSON de la fixture `e5f7606b3c6e032f5337264bbddbcfcf63ffb356336b3a3174169046f976bbee` et de son index `ffeeec15c6c29902a909e78af5ec8028bfb0756a77a92b4f6267d9f7473bb13d`. L’édition publique du benchmark est conservée localement dans `work/perf-lab`, empreinte `13e4e511ea492133e629baef0b7c7d9bfa01451e5dcc746a68273cb754b77cd7`. Les mesures de la fixture simulée ne remplacent pas les temps réseau relevés sur cette édition publique. [Mesures du parcours](integration-resultats.json) · [Mesures de la carte](integration-carte.json) · [Essai de parallélisation](integration-parallelisation.json)

## Aperçu et coordination

L’aperçu Cloudflare de la branche est protégé par Access. Son assembleur reprend le principe de la PR #25, génère l’index et les pages à partir du même fichier public, et pose `noindex` sur cet aperçu. L’envoi des statistiques est retiré uniquement de la copie d’aperçu. Le serveur GitHub Pages et le pipeline Analytics restent hors de ce chemin. [Ouvrir l’aperçu de la branche](https://codex-performance-web.houlalah-preview.pages.dev/)

Sur l’iPhone, ouvrir l’aperçu dans Safari, chercher Anglet dès que le champ apparaît, ouvrir Les Cavaliers puis la prévision détaillée. Revenir avec le geste arrière, rechercher à nouveau et ouvrir une mesure d’Anglet. Refaire le parcours en Wi-Fi puis sur réseau mobile. Pour le contrôle PWA, consulter d’abord un détail en ligne, puis revenir à l’accueil hors connexion et vérifier le libellé de copie.

Atlantic Signature est traitée sur une branche distincte. La recette combinée doit conserver le point de montage de la recherche et les repères DOM de l’accueil et du détail, puis mesurer à nouveau le poids initial et le délai jusqu’à l’aperçu. La PR Analytics #35 intervient notamment sur le démarrage, les résultats et le clic « Voir la prévision », dans le même `web/index.html`. Il faudra raccorder les événements existants au clic réellement traité, y compris au premier détail, et vérifier le retour navigateur et le chemin de secours statique. Le premier détail passe maintenant par un seul rendu, ce qui change le moment où le contexte historique du compteur était initialisé. Les blocs de suivi de #35 devront être préservés et la recette combinée devra vérifier ce premier comptage. Le présent lot n’intègre aucun changement Analytics.
