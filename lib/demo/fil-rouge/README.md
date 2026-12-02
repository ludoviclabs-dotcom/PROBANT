# Dossier fil rouge « Altiverre SAS », exercice 2026

Société **fictive**. Données de démonstration, sans valeur de certification.

Ce dossier sert la surcouche démonstrative : il est audité dans PROBANT, puis
valorisé dans FinVal Studio à partir du paquet de comptes audités.

| Fichier | Rôle |
| :-- | :-- |
| `model.ts` | Trois exercices en euros entiers ; 2026 en deux versions, comptes présentés et comptes audités |
| `ledger.ts` | Livres 2026 (comptes présentés) : à-nouveaux, ventes, achats, paie, banque, inventaire |
| `fec.ts` | Sérialisation au format du fichier des écritures comptables |
| `adjustments.ts` | Dix-sept points d'audit et journal d'ajustement de quatorze écritures |
| `pieces.ts` | États externes et extractions des livres pour les huit cycles de rapprochement |
| `impot.ts` | Liasse 2058-A et 2065 passées dans le moteur d'impôt sur les sociétés réel, écart expliqué |
| `moteurs.ts` | Exécution des moteurs réels : règles du FEC, rapprochements, seuils, impôt |
| `paquet.ts` | Paquet de comptes audités, avec les résultats des moteurs et une empreinte SHA-256 |

## Régénérer

```
npx tsx scripts/demo/gen-fil-rouge.ts             # réécrit data/demo/altiverre-2026/paquet-comptes-audites.json
npx tsx scripts/demo/gen-fil-rouge.ts <dossier>   # écrit aussi le FEC (environ 16 000 lignes, non versionné)
```

Tout est déterministe : mêmes entrées, mêmes fichiers, même empreinte.

## Ce que les tests tiennent

- le modèle retombe à l'euro sur les valeurs de la spécification, établies par un modèle écrit à part ;
- chaque écriture est équilibrée, les à-nouveaux égalent le bilan 2025, les soldes égalent les comptes présentés ;
- le fichier relu est équilibré par écriture, par journal et par mois ;
- le journal d'ajustement appliqué aux comptes présentés redonne les comptes audités ;
- le FEC passe les règles réelles sans alerte bloquante, avec une liste d'observations figée ;
- chaque rapprochement, lancé dans le moteur réel, donne exactement l'écart prévu ;
- le moteur d'impôt recalcule le résultat fiscal annoncé (9 901 181 € audité, 10 707 036 € présenté) et l'écart
  avec la charge comptabilisée est entièrement expliqué ;
- le paquet versionné est identique au paquet régénéré, résultats des moteurs compris.

## Écart d'impôt

Le moteur liquide l'impôt au taux normal ; la contribution sociale et les réductions d'impôt sont hors de son
périmètre (en-tête de `lib/tax/corporate-tax/engine.ts`), et sa ligne de comparaison avec la charge comptabilisée
le signale. Sur les comptes audités, il liquide 2 475 295 € pour une charge comptabilisée de 2 507 801 € : l'écart de
32 506 € est la contribution sociale comptabilisée (56 506 €) moins la réduction mécénat comptabilisée (24 000 €).
`impot.ts` reprend ces deux montants du modèle, sans les recalculer, et vérifie qu'il ne reste aucun écart non
expliqué. Les intégrer au moteur demanderait d'enregistrer les textes (CGI art. 235 ter ZC et 238 bis) dans le
référentiel, d'ajouter des étapes au calcul et de faire évoluer l'empreinte de tous les calculs d'impôt : c'est un
chantier du moteur, pas de ce dossier.

## Limites

- Rien n'est branché à l'interface : le dossier de démonstration historique reste le dossier par défaut.
- La règle R-IN-002 du FEC affiche une matérialité indicative calculée sur les débits de bilan ; elle ne remplace pas
  les seuils du dossier (`seuils` du paquet), que l'interface devra seuls présenter comme seuils d'audit.
- Le reclassement de la plus-value de cession (point A17) n'est détecté par aucune règle du FEC : c'est un point de
  jugement, documenté dans les points d'audit.
- Les conventions de participation et de forfait social sont celles de la spécification et restent à faire confirmer.
- Les stocks sont comptabilisés à l'inventaire de fin d'exercice ; il n'y a pas encore de série mensuelle.
- Les balances 2024 et 2025 existent dans le modèle, pas sous forme de fichiers d'écritures.
