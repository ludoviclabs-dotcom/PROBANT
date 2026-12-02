/**
 * Dossier fil rouge — passage de la liasse dans le moteur d'impôt sur les
 * sociétés réel (TAX-05).
 *
 * Les entrées (profil, 2058-A, 2065, charge d'impôt comptabilisée) sont lues
 * dans le modèle ; le résultat fiscal et l'impôt viennent du moteur. Le moteur
 * liquide l'impôt au taux normal et laisse hors de son périmètre la
 * contribution sociale et les réductions d'impôt (voir l'en-tête de
 * `lib/tax/corporate-tax/engine.ts`) : sa ligne « charge d'impôt
 * comptabilisée » montre donc un écart. Ce module ne recalcule pas ces deux
 * éléments, il reprend les montants que la société fictive a comptabilisés et
 * vérifie qu'ils expliquent l'écart à l'euro.
 */
import type { TaxDocumentSnapshot } from "@/lib/canonical-model";
import { createTaxDeclarationField, createTaxDocumentSnapshot, createTaxPeriod, createTaxProfile } from "@/lib/tax/canonical";
import { computeCorporateTax } from "@/lib/tax/corporate-tax";
import type { ModeleFilRouge } from "./model";

const ORG = "demo-fil-rouge";
const DOSSIER = "altiverre-2026";
const ENTITE = "altiverre-sas";
/** Périmètre fiscal du dossier, partagé avec le cockpit Fiscalité (`lib/tax/demo/altiverre.ts`). */
export const PERIMETRE_IMPOT = { organizationId: ORG, dossierId: DOSSIER, entityId: ENTITE } as const;
/** Date de production fictive de la liasse : horloge figée, résultat reproductible. */
export const HORODATAGE_LIASSE = "2027-03-31T09:00:00.000Z";
const HORODATAGE = HORODATAGE_LIASSE;
const AUTEUR = "dossier-fil-rouge";
const EMPREINTE_SOURCE = "a".repeat(64);

const centimes = (euros: number) => euros * 100;
const euros = (c: number) => {
  if (c % 100 !== 0) throw new Error(`Montant non arrondi à l'euro : ${c} centimes`);
  return c / 100;
};

function formulaire(id: string, formNumber: string, documentType: string, cases: Record<string, number>): TaxDocumentSnapshot {
  return createTaxDocumentSnapshot({
    id, organizationId: ORG, dossierId: DOSSIER, entityId: ENTITE,
    logicalDocumentId: `logical-${id}`, sourceDocumentId: `source-${id}`,
    taxPeriodId: "periode-is-2026", taxPeriodVersion: "1", taxType: "corporate_income_tax",
    documentType, formNumber, formVintage: 2026, snapshotVersion: "1", schemaVersion: "2026.1",
    parserName: AUTEUR, parserVersion: "1", sourceHash: EMPREINTE_SOURCE,
    fields: Object.entries(cases).map(([fieldCode, montant]) => createTaxDeclarationField({
      id: `${id}:${fieldCode}`, organizationId: ORG, dossierId: DOSSIER, taxDocumentSnapshotId: id,
      formVintage: 2026, fieldCode, label: `Case ${fieldCode}`, dataType: "amount",
      rawValue: String(centimes(montant)), amountCents: centimes(montant), normalizedValue: null,
      percentageBasisPoints: null, unit: "cent", sign: "positive", documentHash: EMPREINTE_SOURCE,
      sourceLocation: { page: 1, sheet: null, cell: null, box: fieldCode, zone: `case-${fieldCode}`, structuredPath: null },
      extractionMethod: "structured", parserVersion: "1", confidence: 1, processingStatus: "accepted",
      usableForAutomatedCalculation: true, reviewStatus: "verified", warnings: [], evidenceStrength: "direct",
    })),
    warnings: [], limitationIds: [], supersedesSnapshotId: null, status: "active",
    createdAt: HORODATAGE, createdBy: AUTEUR,
  });
}

/**
 * Exécution complète du moteur d'IS sur l'exercice 2026, présenté ou audité : profil, période, liasse et
 * résultat du moteur. Le cockpit Fiscalité consomme ce résultat tel quel ; `controleImpot` en tire le résumé
 * figé dans le paquet.
 */
export function executerImpot(m: ModeleFilRouge, cle: "2026_presente" | "2026_audite") {
  const { cr, fiscal } = m[cle];
  const reintegrations = fiscal.is_charge + fiscal.reint_participation + fiscal.reint_fixes;
  const avantDeficits = cr.rn + reintegrations - fiscal.deduc_participation;
  if (avantDeficits <= 0) throw new Error("Le fil rouge suppose un bénéfice fiscal");
  const liasse = formulaire("liasse-2058-a", "2058-A-SD", "form_2058_a", {
    WA: cr.rn, WS: 0, WR: reintegrations, XH: fiscal.deduc_participation,
    XI: avantDeficits, XJ: 0, XL: 0, XN: avantDeficits, XO: 0,
  });
  const declaration = formulaire("declaration-2065", "2065-SD", "declaration_2065", {
    "C.RESULTAT_TAUX_NORMAL": avantDeficits, "C.RESULTAT_TAUX_REDUIT": 0, "C.RESULTAT_FISCAL_BENEFICE": avantDeficits,
  });
  const profile = createTaxProfile({
    id: "profil-fiscal", organizationId: ORG, dossierId: DOSSIER, entityId: ENTITE, version: "1",
    jurisdiction: "FR", status: "confirmed", corporateIncomeTaxRegime: "standard", vatRegime: "real_normal",
    accountingPeriod: { startDate: "2026-01-01", endDate: "2026-12-31" },
    corporateIncomeTaxGroupStatus: "none", vatGroupStatus: "none",
    turnoverAmountCents: centimes(cr.ca),
    capitalPaidStatus: "fully_paid", ownershipStatus: "unknown", qualifyingIndividualOwnershipBasisPoints: null,
    vatLiabilityRatioStatus: "unknown", vatLiabilityRatioBasisPoints: null,
    establishments: [], parameters: [],
    confirmedBy: AUTEUR, confirmedAt: HORODATAGE, createdAt: HORODATAGE,
  });
  const period = createTaxPeriod({
    id: "periode-is-2026", organizationId: ORG, dossierId: DOSSIER, entityId: ENTITE,
    taxType: "corporate_income_tax", startDate: "2026-01-01", endDate: "2026-12-31",
    fiscalYear: 2026, formVintage: 2026, frequency: "annual", accountingPeriodId: "exercice-2026",
    status: "filed", version: "1", sourceRefs: ["liasse-2026"], createdAt: HORODATAGE,
  });
  const result = computeCorporateTax({
    organizationId: ORG, dossierId: DOSSIER, entityId: ENTITE,
    executionId: `is-${cle}`, snapshotId: `is-${cle}`,
    profile, period,
    documentSnapshots: [liasse, declaration],
    accountedPositions: { chargeCents: centimes(fiscal.is_charge), liabilityCents: null, snapshotId: "comptes-2026", contentHash: EMPREINTE_SOURCE },
    createdAt: HORODATAGE, createdBy: AUTEUR,
  });
  return { profile, period, documents: [liasse, declaration], result };
}

/** Exécute le moteur d'IS sur l'exercice 2026, présenté ou audité. */
export function controleImpot(m: ModeleFilRouge, cle: "2026_presente" | "2026_audite") {
  const { fiscal } = m[cle];
  const { snapshot, reconciliationLines } = executerImpot(m, cle).result;
  if (snapshot.status !== "computed" || snapshot.liquidatedTaxCents === null) throw new Error(`Moteur d'IS bloqué : ${snapshot.outcome}`);
  const ligneCharge = reconciliationLines.find((l) => l.lineKey === "accounted_tax_charge");
  if (!ligneCharge) throw new Error("Le moteur n'a pas comparé la charge d'impôt comptabilisée");
  const declarees = reconciliationLines.filter((l) => l.lineKey.startsWith("declared_"));

  const impotLiquide = euros(snapshot.liquidatedTaxCents);
  // Convention du dossier : écart = charge comptabilisée − impôt liquidé par le moteur.
  const ecart = -euros(ligneCharge.differenceAmountCents ?? 0);
  const explication = [
    { libelle: "Contribution sociale sur l'impôt sur les sociétés comptabilisée", reference: "CGI, art. 235 ter ZC", montant: fiscal.csb },
    { libelle: "Réduction d'impôt mécénat comptabilisée", reference: "CGI, art. 238 bis", montant: -fiscal.reduc_mecenat },
  ];
  return {
    moteur: snapshot.engineVersion,
    versionDeCalcul: snapshot.calculationVersion,
    bareme: snapshot.rateScheduleId,
    issue: snapshot.outcome,
    resultatFiscal: euros(snapshot.taxResultBeforeDeficitsCents),
    baseImposable: euros(snapshot.taxableBaseCents),
    impotLiquide,
    declarationConcordante: declarees.length > 0 && declarees.every((l) => l.status === "matched"),
    chargeComptabilisee: fiscal.is_charge,
    ecart,
    explication,
    ecartNonExplique: ecart - explication.reduce((s, e) => s + e.montant, 0),
  };
}

export type ControleImpot = ReturnType<typeof controleImpot>;
