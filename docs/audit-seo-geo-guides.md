# Audit SEO/GEO des guides scientifiques

Relevé du 1er décembre 2026. Base de travail `432e2e1` sur `main`. Les URLs publiques ont été examinées séparément du rendu de la branche. Aucun export Search Console propre aux guides n’était accessible pendant l’audit. Les priorités reposent sur les questions rencontrées, les contenus publics et la qualité des sources disponibles.

## Historique et inventaire

L’issue [#13](https://github.com/sharpeye64/meteo-surf/issues/13) et la [PR #15](https://github.com/sharpeye64/meteo-surf/pull/15) sont ouvertes. Le diff du head de la #15 avec `main` montre que le travail pédagogique a déjà été intégré par la [PR #16](https://github.com/sharpeye64/meteo-surf/pull/16), fusionnée le 27 novembre. Les trois guides, les cinq schémas SVG et le comparateur figurent dans `main`, qui inclut aussi des corrections sur Hm0, les périodes et les échéances. La branche de ce lot part de ce rendu, en conservant les contributions et corrections déjà intégrées.

Les huit pages ci-dessous répondaient en HTTP 200 avec une canonique propre. Elles présentaient un H1 et un corps de page lisible sans JavaScript. Le sitemap listait les huit et les textes éditoriaux ne comportaient aucune date en balise `time`. La comparaison interactive reste utilisable avec JavaScript, avec formule et explication disponibles dans le HTML.

| Page | Intention, qualité de l’existant et décision |
|---|---|
| `/guide/` | Choisir le bon guide. Title, H1 et liens clairs, peu de contexte scientifique attendu à ce niveau. L’index oriente chaque question vers son guide et évite de répéter les définitions. Il reçoit des dates éditoriales et le lien vers le nouveau sujet. |
| `/guide/lire-une-bouee/` | Lire hauteur, période et direction d’une mesure. Schéma et liens vers le réseau et les relevés. La relation H1/3–Hm0 et la distinction Tp–Tm méritaient une réponse autonome et mieux ancrée dans la documentation. Anglet et les Cavaliers donnent un exercice reproductible sans figer un relevé. |
| `/guide/comprendre-la-houle/` | Distinguer vagues, houle et mer du vent, puis expliquer période, flux et transformation côtière. Trois schémas, comparateur et exemple déjà distinctifs. Le vocabulaire énergétique mélangeait parfois grandeur et débit. Les formules sont séparées avec unités et hypothèses. La réfraction reste expliquée ici, avec un renvoi vers la lecture vent–marée en pratique. |
| `/guide/modeles-meteo-surf/` | Comprendre les modèles de vagues et les écarts avec les mesures. Le catalogue et les limites étaient accessibles directement. L’ajout d’un exemple archivé à station, échéance et variable communes rend la comparaison traçable. La méthode de Houlalah reste détaillée sur la page méthodologique. |
| `/comment-ca-marche/` | Expliquer la fabrication d’une prévision Houlalah. Sept sections de niveau 2, deux références externes lors du relevé. La page conserve les choix de calcul et sources, précise les rôles distincts des modèles et renvoie vers les guides pour les définitions. |
| `/a-propos/` | Identifier l’éditeur, son périmètre et ses sources. Cinq sections de niveau 2. Le passage sur la comparaison des sources est reformulé pour correspondre à ce qui est consultable dans les fiches et archives. |
| `/mentions-legales/` et `/confidentialite/` | Identifier les responsabilités et le traitement des données. Quatre et trois sections de niveau 2. Liens d’identification et de confiance, aucune intention pédagogique à développer sur ces pages. |

Les métadonnées et les titres sont adaptés aux rôles de chaque page. Les définitions se trouvent au premier niveau pertinent, dans le corps HTML et au voisinage des sources. Les liens pédagogiques existants n’avaient pas de retour systématique vers les destinations depuis leurs 18 spots. Le lot raccorde ces pages avec les communes déjà définies dans le générateur. L’audit public a obtenu HTTP 404 sur les trois destinations le 1er décembre, alors que le code fusionné de la #33 les génère. Vérifier leurs HTTP 200 avec le rendu effectivement déployé avant d’interpréter l’indexation ou le maillage en production.

## Concurrence et sources

Résultats observés le 1er décembre sur les familles « lire une prévision surf », « houle vagues mer du vent », « lire une bouée houlographe », « période puissance houle » et « vent offshore marée surf ». L’échantillon décrit les pages consultées, sans mesure de rang, de volume ou de trafic.

| Ressource observée | Ce qu’elle apporte | Question que Houlalah peut traiter |
|---|---|---|
| [Conditions Surf](https://conditionssurf.fr/guide/comment-lire-surf-report), [Yosurf](https://yosurf.app/fr/apprendre/comment-lire-une-prevision-surf) et [Presqu’île Surf School](https://presquilesurfschool.com/blog/lire-une-prevision-de-surf/) | Lecture grand public des paramètres et du bulletin. | Suivre les valeurs jusqu’aux fiches réelles, aux mesures de proximité et à leurs limites, puis retrouver un exemple archivé reproductible. |
| [Météo Consult](https://figaronautisme.meteoconsult.fr/actus-meteo-marine/2026-10-18/93075-houle-vagues-mer-du-vent-quelles-differences-et-que-faut-il-regarder-avant-de-prendre-la-mer) et [guide marine de Météo-France](https://meteofrance.fr/sites/meteofrance.fr/files/files/editorial/Guide_Marine_juin2022.pdf#page=31) | Distinction entre houle, mer du vent et état de mer. | Illustrer passage de la mesure au large à la lecture côtière sans promettre une hauteur au déferlement. |
| [Cerema CANDHIS](https://candhis.cerema.fr/doc/01_UtilisationFR.pdf), [NOAA/NDBC – calcul des paramètres](https://www.ndbc.noaa.gov/faq/wavecalc.shtml) et [séparation spectrale](https://www.ndbc.noaa.gov/waveobs.shtml) | Instrumentation, définitions, spectres et périodes. | Rendre la distinction Hm0, H1/3, hauteur maximale, Tp, Tm et Te compréhensible depuis une fiche de bouée réelle. |
| [ECMWF](https://www.ecmwf.int/en/about/media-centre/focus/2026/ocean-wave-forecasting), [Ifremer MARC](https://marc.ifremer.fr/) et [Open-Meteo](https://open-meteo.com/en/docs/marine-weather-api) | Description des modèles, produits ou variables calculées. | Expliquer la chaîne effectivement utilisée, puis apparier une échéance locale à une mesure dans l’archive de Houlalah. |
| [Shom marées](https://maree.shom.fr/), [REFMAR](https://data.shom.fr/donnees/refmar/download) et [catalogue bathymétrique Shom/Ifremer](https://services.data.shom.fr/geonetwork/WS/api/records/BATHYMETRIE_MBAN_MANCHEGASC_1000_01_R.xml) | Prédiction par port, niveaux observés et produit bathymétrique régional. | Expliquer comment croiser une marée donnée pour un port avec l’orientation du rivage, et pourquoi une grille régionale ne décrit pas un banc de sable. |

La [publication de Soukissian et Karathanasi](https://doi.org/10.3390/pr9030460) fournit une référence pour le flux en eau profonde avec période énergétique. La [NOAA](https://www.weather.gov/okx/marinedef) documente également la terminologie marine. L’exemple Houlalah repose sur la série ECMWF archivée le 30 novembre 2026 à 01 h, échéance 24 h, et le relevé Gascogne du 1er décembre à 01 h, en heure de Paris. Les valeurs sont 2,58 m prévus et 3,00 m relevés, soit un écart prévision moins observation de −0,42 m. La période manque dans cette paire. L’écart décrit une seule échéance. [Prévision archivée](https://github.com/sharpeye64/meteo-surf/blob/10d2945c55f593bed0406f32d7474fa4d3917aed/runs/2026-11.jsonl#L323) · [Observations archivées](https://github.com/sharpeye64/meteo-surf/blob/10d2945c55f593bed0406f32d7474fa4d3917aed/obs/2026-12.json)

## Architecture et priorités

`/guide/` oriente vers quatre intentions stables. Les guides expliquent les paramètres. `/comment-ca-marche/` porte les décisions de calcul et de présentation propres à Houlalah. Les fiches bouées présentent les observations et leur fraîcheur, les spots la prévision d’un lieu précis, les destinations comparent plusieurs spots d’une ville et les régions donnent une vue par secteur. Un même terme peut apparaître avec une fonction distincte. Une éventuelle cannibalisation se vérifie sur les paires requête–URL en Search Console.

| Questions et intention | Page responsable | Priorité et justification |
|---|---|---|
| Houle, vagues, mer du vent | Comprendre la houle | Haute, définition accessible et distincte de l’instrumentation. Guide existant consolidé. |
| Période, direction, énergie et flux | Comprendre la houle | Haute, confusion entre puissance et énergie fréquente dans les formulations rencontrées. Comparateur maintenu et périmètre physique précisé. |
| Hs, Hm0, hauteur maximale, lecture de houlographe, Tp et Tm | Lire une bouée | Haute, données existantes directement vérifiables. Fiche Anglet et Cavaliers comme mise en pratique. |
| Bathymétrie, réfraction et déferlement | Comprendre la houle | Haute pour clarifier le passage large–côte. Schémas maintenus. La lecture vent–marée reprend les limites utiles et renvoie à l’explication physique. |
| Offshore, onshore, cross-shore et influence des marées | Vent et marée pour le surf | Haute, lacune distincte du guide physique et des horaires de marée par spot. Nouveau guide, exercices Anglet, Biarritz et Hossegor. |
| Modèles météo et modèles de vagues, prévision contre observation, incertitude | Modèles météo surf, puis méthode Houlalah | Haute, différenciation étayée par la méthode et une paire réelle. Guide renforcé. |
| Particularités du golfe de Gascogne | Guides houle et modèles, en lien avec la bouée et les régions | À approfondir à partir d’une étude régionale et de séries vérifiées. Le cas actuel établit un exemple archivé local. Une climatologie autonome demanderait une analyse de couverture, de saisonnalité et des sources supplémentaires. |
| Précision par modèle ou par plage | Méthode et documentation des archives | À différer avant publication de résultats. Il faut une série représentative, des paires filtrées, des échéances homogènes et des métriques documentées. |

## Changements et contrôles

- Index, trois guides et méthode remaniés, repère éditorial daté et attribué sur l’index et les guides. Les guides publiés le 27 novembre conservent cette date. Le nouveau guide porte la date de révision du 1er décembre, avec sa première publication à renseigner lorsqu’elle aura effectivement lieu. `Article` et `BreadcrumbList` décrivent le contenu visible. Les références scientifiques restent des liens HTML.
- Un nouveau guide `/guide/vent-maree-surf/`, relié aux trois destinations. Les 18 fiches prévues portent un lien retour, réparties 9 Anglet, 4 Biarritz, 5 Hossegor. Les URL existantes conservent leur canonique. Les contrôles hors ligne couvrent la présence du guide, les dates, les liens, le sitemap et le cas Gascogne sur un jeu de 214 spots.
- Le contrôle Chromium des neuf pages passe à 1440, 390 et 320 px sans JavaScript. Les cinq schémas sont présents. Avec JavaScript, le comparateur passe les cas du ratio initial, du doublement de hauteur, du champ vide, de la précision et des limites. Le navigateur a vérifié la page et les liens internes sur les routes de la branche.
- `robots.txt` est identique à la version publique auditée. Le sitemap donne un `lastmod` fixe aux guides lorsqu’une révision éditoriale est établie, sans faire varier ces dates à chaque actualisation des prévisions. Les pages éditoriales sans date vérifiée omettent `lastmod`. Les canoniques, le maillage HTML, l’accessibilité de l’information et les dates authentiques sont des pratiques SEO établies. [Google Search Central, sitemaps](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap)
- `llms.txt` ajoute le guide et les destinations effectivement générées. Le fichier est un index éditorial expérimental. Les réponses et citations des assistants seront mesurées à part. [Google Search Central, fonctionnalités IA](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)

[Protocole de suivi SEO/GEO à J+7, J+14 et J+28](suivi-seo-geo-guides.md).
