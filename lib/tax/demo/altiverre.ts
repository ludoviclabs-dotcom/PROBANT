/**
 * Cockpit fiscalité du dossier par défaut « Altiverre SAS 2026 ».
 *
 * Le moteur d'IS réel (TAX-05) lit la liasse 2058-A et la déclaration 2065 du
 * dossier fil rouge, établies sur les comptes audités, et les compare à la
 * charge d'impôt comptabilisée. Le planificateur TAX-04 reçoit les pièces
 * effectivement au dossier : FEC, liasse, 2065. Aucune déclaration de TVA ni
 * aucun avis de CFE n'existe au dossier : ces volets restent non disponibles,
 * jamais remplacés par un zéro.
 *
 * L'écart entre la charge comptabilisée et l'impôt liquidé (32 506 € sur les
 * comptes audités) n'est pas recalculé ici : `controleImpot` le lit dans la
 * ligne de rapprochement du moteur et l'explique par les deux montants que la
 * société a comptabilisés hors du périmètre du moteur (contribution sociale,
 * réduction mécénat). Ce module ne fait que projeter ces résultats en lignes
 * d'affichage formatées.
 */
import { ALTIVERRE_DOSSIER_ID, ALTIVERRE_RAISON_SOCIALE } from "@/lib/demo/fil-rouge/identite";
import { HORODATAGE_LIASSE, PERIMETRE_IMPOT, controleImpot, executerImpot, type ControleImpot } from "@/lib/demo/fil-rouge/impot";
import { construireModele } from "@/lib/demo/fil-rouge/model";
import { formatCents } from "@/lib/synthesis/money";
import { TAX_CONTROL_DEFINITIONS } from "../control-catalog";
import { buildTaxCapabilityMatrix } from "../control-planner";
import type { TaxCockpitSource } from "../cockpit/types";
import { PLANNER_VERSION, assembleTaxCockpitSource, plannerDocumentFor } from "./demo-dossier";

export interface EcartImpotLigne {
  readonly id: string;
  readonly libelle: string;
  readonly reference: string | null;
  readonly montant: string;
  readonly nature: "moteur" | "comptes" | "ecart" | "explication" | "reste";
}

export interface EcartImpotProjection {
  readonly titre: string;
  readonly ecart: string;
  readonly ecartNonExplique: string;
  readonly entierementExplique: boolean;
  readonly moteur: string;
  readonly lignes: readonly EcartImpotLigne[];
}

export interface AltiverreTaxCockpit {
  readonly source: TaxCockpitSource;
  /** Liasse déposée (comptes audités) : écart lu dans le cockpit. */
  readonly ecartAudite: EcartImpotProjection;
  /** Même rapprochement sur les comptes présentés, ceux du FEC du dossier. */
  readonly ecartPresente: EcartImpotProjection;
}

const eur = (euros: number) => formatCents(euros * 100);

/** Projection d'affichage du rapprochement charge comptabilisée / impôt liquidé ; aucun calcul nouveau. */
export function projeterEcartImpot(controle: ControleImpot, titre: string): EcartImpotProjection {
  return {
    titre,
    ecart: eur(controle.ecart),
    ecartNonExplique: eur(controle.ecartNonExplique),
    entierementExplique: controle.ecartNonExplique === 0,
    moteur: `${controle.moteur} · calcul ${controle.versionDeCalcul} · barème ${controle.bareme}`,
    lignes: [
      { id: "impot-liquide", libelle: "Impôt liquidé par le moteur (taux normal)", reference: null, montant: eur(controle.impotLiquide), nature: "moteur" },
      { id: "charge-comptabilisee", libelle: "Charge d'impôt comptabilisée", reference: null, montant: eur(controle.chargeComptabilisee), nature: "comptes" },
      { id: "ecart", libelle: "Écart : charge comptabilisée − impôt liquidé", reference: null, montant: eur(controle.ecart), nature: "ecart" },
      ...controle.explication.map((e, i) => ({ id: `explication-${i + 1}`, libelle: `dont ${e.libelle.charAt(0).toLowerCase()}${e.libelle.slice(1)}`, reference: e.reference, montant: eur(e.montant), nature: "explication" as const })),
      { id: "reste", libelle: "Écart non expliqué", reference: null, montant: eur(controle.ecartNonExplique), nature: "reste" },
    ],
  };
}

export function buildAltiverreTaxCockpit(): AltiverreTaxCockpit {
  const m = construireModele();
  const cle = "2026_audite" as const;
  const { profile, period, documents, result } = executerImpot(m, cle);
  const [liasse, declaration] = documents;
  const scope = PERIMETRE_IMPOT;
  const matrix = buildTaxCapabilityMatrix(
    {
      ...scope,
      profile,
      period,
      documents: [
        plannerDocumentFor(scope, { documentType: "fec", snapshotId: `fec-${ALTIVERRE_DOSSIER_ID}`, period }),
        plannerDocumentFor(scope, { documentType: "liasse_2050_2059", snapshotId: liasse.id, period }),
        plannerDocumentFor(scope, { documentType: "declaration_2065", snapshotId: declaration.id, period }),
      ],
      executionStates: [],
      plannerVersion: PLANNER_VERSION,
    },
    TAX_CONTROL_DEFINITIONS,
  );
  const source = assembleTaxCockpitSource({
    scope,
    entityName: ALTIVERRE_RAISON_SOCIALE,
    fiscalYear: 2026,
    generatedAt: HORODATAGE_LIASSE,
    synthesisId: "fiscal-synthesis-altiverre-2026",
    profile,
    periods: [period],
    documents,
    availableDocuments: [
      { documentType: "fec", formNumber: null, taxType: "corporate_income_tax", status: "active" },
      { documentType: "liasse_2050_2059", formNumber: "2058-A-SD", taxType: "corporate_income_tax", status: "active" },
      { documentType: "declaration_2065", formNumber: "2065-SD", taxType: "corporate_income_tax", status: "active" },
    ],
    matrices: [matrix],
    corporateTax: result,
    vat: null,
    cfe: null,
    executionIds: [`is-${cle}`],
  });
  return {
    source,
    ecartAudite: projeterEcartImpot(controleImpot(m, "2026_audite"), "Comptes audités — liasse 2026 lue par le moteur"),
    ecartPresente: projeterEcartImpot(controleImpot(m, "2026_presente"), "Comptes présentés — ceux du FEC du dossier"),
  };
}

let cached: AltiverreTaxCockpit | null = null;

/** Cockpit mémoïsé : moteurs déterministes, horloge figée. */
export function getAltiverreTaxCockpit(): AltiverreTaxCockpit {
  cached ??= buildAltiverreTaxCockpit();
  return cached;
}
