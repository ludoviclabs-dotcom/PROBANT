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
| `paquet.ts` | Paquet de comptes audités, avec empreinte SHA-256 |

## Régénérer

```
npx tsx scripts/demo/gen-fil-rouge.ts             # réécrit data/demo/altiverre-2026/paquet-comptes-audites.json
npx tsx scripts/demo/gen-fil-rouge.ts <dossier>   # écrit aussi le FEC (environ 16 000 lignes, non versionné)
```

Tout est déterministe : mêmes entrées, mêmes fichiers, même empreinte.

## Ce que les tests tiennent

- le modèle retombe à l'euro sur les valeurs de la spécification, établies par un modèle écrit à part ;
- chaque écriture est équilibrée, les à-nouveaux égalent le bilan 2025, les soldes égalent les comptes présentés ;
- le journal d'ajustement appliqué aux comptes présentés redonne les comptes audités ;
- le FEC passe les règles réelles sans alerte bloquante, avec une liste d'observations figée ;
- chaque rapprochement, lancé dans le moteur réel, donne exactement l'écart prévu ;
- le paquet versionné est identique au paquet régénéré.

## Limites

- Rien n'est branché à l'interface : le dossier de démonstration historique reste le dossier par défaut.
- Le moteur d'impôt n'est pas encore exécuté sur ce dossier. Les comptes portent la contribution sociale de 3,3 %
  et une réduction d'impôt pour mécénat que le moteur ne calcule pas aujourd'hui.
- Les conventions de participation et de forfait social sont celles de la spécification et restent à faire confirmer.
- Les stocks sont comptabilisés à l'inventaire de fin d'exercice ; il n'y a pas encore de série mensuelle.
- Les balances 2024 et 2025 existent dans le modèle, pas sous forme de fichiers d'écritures.
