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
| `identite.ts` | Identité du dossier par défaut (contexte, route, fiche du sélecteur), importable côté navigateur |
| `dossier.ts` | Dossier par défaut de l'application, construit côté serveur par le pipeline d'un import réel |
| `parcours.ts` | Parcours démonstratif d'audit en quatre étapes (`/dashboard/parcours`), projeté du paquet sans chiffre écrit |
| `analyses.ts` | Commentaires d'auditeur pré-rédigés (constat, risque, incidence, recommandation) : étapes, points A1 à A17, écrans cycles, FEC, seuils et impôt |
| `vitrine.ts` | Vitrine démonstrative de l’accueil : contexte du dossier et livrables, projetés depuis le paquet (aucun nombre écrit, test `__tests__/vitrine.test.ts`) |

## Dossier par défaut de l'application

Altiverre SAS 2026 s'ouvre par défaut (`DEFAULT_DOSSIER_CONTEXT`, `lib/dossier/repositories.ts`). Le snapshot est
servi par la route statique `/api/demo/dossiers/altiverre-2026` et construit par `dossier.ts` :

1. le FEC des comptes présentés est lu par le lecteur en flux du service d'ingestion (`parseFecStream`, mêmes
   limites), puis passe par le cœur d'analyse partagé avec ce service (`lib/ingestion/fec-analysis.ts`) :
   règles d'admissibilité, règles de revue, snapshot ;
2. chaque cycle entre par le chemin du dépôt de pièces : `buildRapprochementDepuisDepot`, puis
   `addRapprochementToSnapshot`, avec une qualification confirmée (entité, exercice, date de revue, tolérance nulle) ;
3. le snapshot est marqué dossier de démonstration en lecture seule ; ses seuils d'audit se lisent sur le chiffre
   d'affaires présenté (`calculationContext.materialityBasis`).

DEMO SA et les scénarios historiques restent dans le sélecteur (onglet « Simulation » du dépôt) et s'ouvrent par un
contexte explicite. Le cockpit Fiscalité lit la liasse d'Altiverre (comptes audités) par défaut et affiche l'écart
d'impôt expliqué ; un lien qui désigne DEMO SA, un scénario ou un dossier de session garde le jeu fiscal synthétique.

## Commentaires d'auditeur

`analyses.ts` rédige, à partir du paquet, un commentaire en quatre temps (constat, risque, incidence sur les
comptes, recommandation) pour chaque étape du parcours, chaque point A1 à A17 et quatre écrans : le résultat du
rapprochement de chaque cycle (Dépôt), le silo « Journaux & écritures » (Cloisons), la Cartographie des risques
(seuils) et le cockpit Fiscalité (écart d'impôt). Sur les écrans partagés, le commentaire ne s'affiche que lorsque
le dossier actif est Altiverre SAS 2026.

- Chaque montant cité est lu dans le paquet ; aucun n'est dérivé (aucune somme citée). Le test
  `__tests__/analyses.test.ts` refuse tout montant absent du paquet et tout montant écrit dans `analyses.ts`.
- Le constat d'un point est celui du paquet, repris tel quel ; A17 est présenté comme un point de jugement.
- La « matérialité indicative » de R-IN-002 est toujours présentée comme un indicateur brut, jamais comme un seuil.
- Les risques et recommandations sont des raisonnements d'audit génériques et ne constituent aucune opinion. Ils
  citent les articles du paquet (CGI, art. 235 ter ZC et 238 bis) et un seul texte lu en plus :
  - A16 : Code de commerce, art. L. 227-10, dernier alinéa (version issue de l'ordonnance n° 2017-747 du
    4 mai 2017, en vigueur depuis le 6 mai 2017, lue sur Légifrance le 3 décembre 2026). La société n'ayant qu'un
    associé (décision de l'associé unique, A13), une convention avec le dirigeant, directement ou par personne
    interposée, est seulement mentionnée au registre des décisions : la recommandation vise cette mention, pas une
    approbation sur rapport. Que la SCI familiale soit une personne interposée reste à qualifier par l'auditeur.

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

- Les pièces de cycle entrent dans le rapprochement sous leur forme lue (`DocumentSource`), sans passer par la lecture
  d'un tableur ; leur empreinte est celle d'une sérialisation CSV stable (`pieceEnCsv`).
- La règle R-IN-002 du FEC affiche une matérialité indicative calculée sur les débits de bilan ; elle ne remplace pas
  les seuils du dossier (`seuils` du paquet). L'interface présente seuls ces derniers comme seuils d'audit
  (`lib/audit/materiality-indicator.ts`, Cartographie des risques, détail du constat R-IN-002).
- TVA et CFE : aucune déclaration ni aucun avis au dossier ; le cockpit Fiscalité les laisse non disponibles.
- Le reclassement de la plus-value de cession (point A17) n'est détecté par aucune règle du FEC : c'est un point de
  jugement, documenté dans les points d'audit.
- Les conventions de participation et de forfait social sont celles de la spécification et restent à faire confirmer.
- Les stocks sont comptabilisés à l'inventaire de fin d'exercice ; il n'y a pas encore de série mensuelle.
- Les balances 2024 et 2025 existent dans le modèle, pas sous forme de fichiers d'écritures.
