# Anglet 06402 · origine des 303 heures manquantes

Analyse sur le même [instantané history du 2 décembre 2026](https://github.com/sharpeye64/meteo-surf/tree/7e9e7184e87cb3979105a1ae3e1824c141c3a4f5) que l’audit. Les heures de cette page sont en heure de Paris (+01:00), sauf mention UTC. Sur 599 heures entre la première et la dernière observation Hs, 296 ont une hauteur et 303 manquent. Elles forment onze coupures. La recherche porte sur une heure sans **Hs archivée**, non sur toutes les demi-heures ni toutes les variables.

| Dernier relevé avant le trou | Premier relevé après le trou | Heures sans Hs | Cap Ferret / Saint-Jean-de-Luz présents |
|---|---|---:|---:|
| 12 nov. 07 h | 12 nov. 14 h | 6 | 6 / 6 |
| 13 nov. 01 h | 13 nov. 13 h | 11 | 11 / 11 |
| 13 nov. 19 h | 14 nov. 00 h | 4 | 4 / 4 |
| 14 nov. 04 h | 14 nov. 06 h | 1 | 1 / 1 |
| 14 nov. 10 h | 14 nov. 15 h | 4 | 4 / 4 |
| 14 nov. 17 h | 14 nov. 21 h | 3 | 3 / 3 |
| 15 nov. 12 h | 16 nov. 05 h | 16 | 16 / 16 |
| 16 nov. 06 h | 16 nov. 08 h | 1 | 1 / 1 |
| 16 nov. 15 h | 17 nov. 05 h | 13 | 13 / 13 |
| 17 nov. 06 h | 18 nov. 00 h | 17 | 17 / 17 |
| 18 nov. 00 h | 27 nov. 12 h | 227 | 227 / 226 |

### Ce que les preuves permettent d’attribuer

**227 heures · interruption de disponibilité côté source probable.** Les notes contemporaines indiquent une station figée au 18 novembre et rapportent les mêmes trous sur la source CANDHIS. Des versions Git du 18, du 21 et du 26 novembre contiennent exactement 177 heures à Anglet avec la même dernière observation. Les stations témoins progressent sur les mêmes instantanés. Un build de production réussi le 19 novembre consulte CANDHIS et termine sans erreur signalée, compatible avec une page source répondant mais ne livrant pas de nouvelles hauteurs à Anglet. La première observation à la reprise est celle du 27 novembre à 12 h, ajoutée au commit de 15:13:32 UTC. Cela ne permet pas de trancher entre la transmission de la bouée, le transfert et la publication par le réseau. [Notes historiques](archives-bouees-potentiel.md) · [Git au 18 novembre](https://github.com/sharpeye64/meteo-surf/tree/9c2980d0f9c514fd7583378d39ff5f7b89ae7324) · [Git au 26 novembre](https://github.com/sharpeye64/meteo-surf/tree/f5a04d1999ff639ef1c85d5e9071cd36741c8354) · [Build du 19 novembre](https://github.com/sharpeye64/meteo-surf/actions/runs/44638280059/job/135962396515) · [Premier archivage de la reprise](https://github.com/sharpeye64/meteo-surf/commit/ba2607ec3d1aaa208598869a316fc7b2838b7d99)

**76 heures · cause indéterminée.** Cap Ferret et Saint-Jean-de-Luz ont 76/76 heures archivées sur ces créneaux. Cela écarte une panne générale prolongée qui aurait fait disparaître toutes les mesures de ce réseau. Des délais d’ingestion existent : le relevé d’Anglet du 13 novembre à 13 h apparaît en Git le 15 à 12:19 UTC, soit 48 h 19 après le début de l’heure de mesure. Le flux peut avoir fourni des données retardées ou incomplètes, une lecture ou un parseur peut avoir manqué des heures propres à Anglet, ou le rattrapage peut avoir dépassé la fenêtre du flux accessible. Aucun de ces mécanismes n’est prouvé pour une heure précise de ce groupe. [Premier archivage de ce relevé](https://github.com/sharpeye64/meteo-surf/commit/1ac405407c80dd86d9105ae41194ad279bb1c88e)

**Aucune suppression observée.** La relecture des 299 versions Git du fichier de novembre ne trouve aucune des 303 hauteurs dans une version antérieure. Cela exclut une perte par réécriture après un premier enregistrement visible dans cette branche. Cela ne détecte pas un prélèvement jamais effectué, un filtre avant écriture ou une tentative de push non aboutie. Une station peut rester présente dans les prévisions côtières grâce au repli historique lorsque le flux ne fournit rien de récent. Sa présence dans ces prévisions ne prouve donc pas la collecte du relevé. [Repli du producteur](../pipeline/build.py)

Le relevé direct du 2 décembre renvoyait 97 lignes du 30 novembre à 11 h au 2 décembre à 11 h, soit une fenêtre de 48 h. Il ne couvre pas les coupures historiques. L’accès à l’API officielle demande une clé et le lot n’a demandé aucun accès. La réconciliation heure par heure avec un export historique autorisé et, si disponibles, les traces source de disponibilité reste la bonne façon de lever les 76 heures indéterminées. [Page station](https://candhis.cerema.fr/_public_/campagne.php?Y2FtcD0wNjQwMg==) · [API CANDHIS](https://candhis.cerema.fr/doc/04_Candhis_API_v1_Utilisateur.pdf)

Reproduction depuis le worktree de l’archive épinglée, sans appel au fournisseur :

```sh
python -m tools.forecast_accuracy_anglet ../history-audit > anglet-gaps.json
```
