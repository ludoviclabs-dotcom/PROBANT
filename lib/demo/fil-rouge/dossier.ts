/**
 * Dossier par défaut « Altiverre SAS, exercice 2026 », construit par le
 * pipeline d'un import réel.
 *
 * 1. Le générateur du dossier fil rouge écrit le FEC des comptes présentés.
 * 2. Le fichier passe par le lecteur en flux du service d'ingestion
 *    (`parseFecStream`, mêmes limites), puis par le cœur d'analyse partagé
 *    (`lib/ingestion/fec-analysis.ts`) : règles d'admissibilité, règles de revue,
 *    snapshot. L'empreinte est celle du lecteur.
 * 3. Chaque cycle entre par le chemin du dépôt de pièces (`CycleUploadPanel`) :
 *    `buildRapprochementDepuisDepot`, puis `addRapprochementToSnapshot` avec une
 *    qualification confirmée (entité, période, tolérance nulle).
 *
 * Écart assumé avec un dépôt de l'interface : les pièces de cycle sont fournies
 * au moteur sous leur forme lue (`DocumentSource`), sans passer par la lecture
 * d'un tableur ; leur empreinte est celle d'une sérialisation CSV stable.
 *
 * Le snapshot est ensuite marqué comme dossier de démonstration en lecture
 * seule (`demoMode`, `sourceKind: "demo"`) : une modification ouvre un dossier
 * de session, comme pour DEMO SA. Rien n'est recopié à la main : constats,
 * rapprochements et seuils sortent des moteurs.
 */
import "server-only";

import { createHash } from "node:crypto";
import type { FecEntry } from "@/lib/canonical-model";
import { addRapprochementToSnapshot } from "@/lib/dossier/snapshot-builder";
import { computeDossierSnapshotHash } from "@/lib/dossier/snapshot-state";
import type { DossierSnapshot } from "@/lib/dossier/types";
import type { ParsedFec } from "@/lib/fec/parser";
import { parseFecStream } from "@/lib/fec/stream-parser";
import { buildFecDepotSnapshot, runFecDepotRules } from "@/lib/ingestion/fec-analysis";
import { fecLimitsOrSessionDefaults } from "@/lib/ingestion/limits";
import { buildRapprochementDepuisDepot } from "@/lib/rapprochement/build-from-upload";
import type { DocumentSource } from "@/lib/rapprochement/types";
import type { UploadDocument, UploadQualification } from "@/lib/rapprochement/upload-contract";
import { REFERENTIEL_VERSION } from "@/lib/referentiel/edition";
import { versFec } from "./fec";
import { ALTIVERRE_DOSSIER_ID, ALTIVERRE_RAISON_SOCIALE } from "./identite";
import { NOM_FEC, genererLivres } from "./ledger";
import { construireModele, type ModeleFilRouge } from "./model";
import { DATE_REFERENCE, construireCycles, type CycleFilRouge } from "./pieces";

/** Horodatage figé de l'import (celui de la liasse du dossier) : mêmes entrées, même snapshot, même empreinte. */
export const ALTIVERRE_IMPORTED_AT = "2027-03-31T09:00:00.000Z";

/** Cycle du dossier fil rouge → cycle du catalogue de dépôt. */
export const CYCLE_DU_CATALOGUE: Record<CycleFilRouge["cycle"], string> = {
  clients: "clients",
  fournisseurs: "fournisseurs",
  stocks: "stocks",
  immobilisations: "immobilisations",
  tresorerie: "tresorerie",
  paie: "paie",
  capitaux: "capitaux-propres",
  fiscal: "impots-taxes",
};

/** Qualification saisie pour chaque cycle, comme dans le panneau de dépôt. */
export const ALTIVERRE_QUALIFICATION: UploadQualification = {
  entity: ALTIVERRE_RAISON_SOCIALE,
  // Date de revue : celle de la liasse du dossier (`impot.ts`), postérieure à la clôture.
  period: { startDate: "2026-01-01", closingDate: "2026-12-31", asOfDate: "2027-03-31", currency: "EUR", validation: "confirmed" },
  comparisonBasisConfirmed: true,
  technicalToleranceEur: 0,
  selection: "all_imported_rows",
  // Comme un dépôt de l'interface : aucun seuil de signification hérité dans la comparaison.
  materialityAmount: null,
};

/** Note portée par le dossier : les seuils d'audit ne se lisent pas dans la règle R-IN-002. */
export const NOTE_SEUILS_ALTIVERRE =
  "Seuils d'audit du dossier : signification, planification et remontée calculées sur le chiffre d'affaires présenté (taux du paramétrage PROBANT, lib/audit/materiality). La règle R-IN-002 affiche une matérialité indicative sur les débits de bilan : c'est un indicateur brut, pas un seuil d'audit.";

const sha256 = (texte: string) => createHash("sha256").update(texte, "utf8").digest("hex");

function fluxDe(texte: string): ReadableStream<Uint8Array> {
  const octets = new TextEncoder().encode(texte);
  const morceau = 64 * 1024;
  return new ReadableStream({
    start(controller) {
      for (let i = 0; i < octets.length; i += morceau) controller.enqueue(octets.subarray(i, i + morceau));
      controller.close();
    },
  });
}

const COLONNES = ["piece", "tiers", "compte", "date", "echeance", "libelle", "montant"] as const;

/** Sérialisation CSV stable d'une pièce de cycle : base de son empreinte. */
export function pieceEnCsv(doc: DocumentSource): string {
  const cellule = (v: unknown) => {
    const s = v === undefined || v === null ? "" : String(v);
    return /[;"\n]/u.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  const lignes = doc.lignes.map((l) => COLONNES.map((c) => cellule((l as unknown as Record<string, unknown>)[c])).join(";"));
  return `${[COLONNES.join(";"), ...lignes].join("\n")}\n`;
}

function documentDeDepot(doc: DocumentSource): UploadDocument {
  return { id: doc.id, fileName: `${doc.id}.csv`, fingerprint: sha256(pieceEnCsv(doc)), lineCount: doc.lignes.length, parserVersion: "fil-rouge-pieces-1" };
}

/** Lecture du FEC généré par le lecteur en flux du service d'ingestion. */
async function lireFec(texte: string): Promise<{ parsed: ParsedFec; sha256: string }> {
  const entries: FecEntry[] = [];
  const lu = await parseFecStream(fluxDe(texte), {
    limits: fecLimitsOrSessionDefaults(),
    onBatch: async (batch) => {
      entries.push(...batch);
    },
  });
  return {
    parsed: { separateur: lu.separator, separateurNom: lu.separatorName, headerColumns: lu.headerColumns, variante: lu.variant, entries, parseErrors: [] },
    sha256: lu.sha256,
  };
}

export async function construireDossierAltiverre(m: ModeleFilRouge = construireModele()): Promise<DossierSnapshot> {
  const livres = genererLivres(m);
  const { parsed, sha256: empreinteFec } = await lireFec(versFec(livres.ecritures));

  const rules = runFecDepotRules({ parsed, fileName: NOM_FEC, referentielVersion: REFERENTIEL_VERSION });
  let snapshot = buildFecDepotSnapshot({
    parsed, rules, fileName: NOM_FEC, fingerprint: empreinteFec,
    dossierId: ALTIVERRE_DOSSIER_ID, referentielVersion: REFERENTIEL_VERSION, generatedAt: ALTIVERRE_IMPORTED_AT,
  });

  for (const cycle of construireCycles(m, livres)) {
    const cycleId = CYCLE_DU_CATALOGUE[cycle.cycle];
    const closing = ALTIVERRE_QUALIFICATION.period?.closingDate.replaceAll("-", "") ?? DATE_REFERENCE;
    const silo = buildRapprochementDepuisDepot(cycleId, cycle.source, cycle.cible, null, closing, ALTIVERRE_QUALIFICATION.technicalToleranceEur);
    snapshot = addRapprochementToSnapshot(snapshot, {
      cycleId, silo, qualification: ALTIVERRE_QUALIFICATION,
      documents: [cycle.source, cycle.cible].map(documentDeDepot),
      generatedAt: ALTIVERRE_IMPORTED_AT,
    });
  }

  const scelle: DossierSnapshot = {
    ...snapshot,
    dossier: { ...snapshot.dossier, demoMode: true },
    sourceKind: "demo",
    sourceDocuments: snapshot.sourceDocuments.map((doc) => ({ ...doc, location: { provider: "demo", key: `generated/fil-rouge/${doc.fileName}` } })),
    calculationContext: {
      ...snapshot.calculationContext,
      // Base des seuils d'audit du dossier : le chiffre d'affaires des comptes présentés (ceux du FEC).
      materialityBasis: { chiffreAffaires: m["2026_presente"].cr.ca },
      notes: [...snapshot.calculationContext.notes, NOTE_SEUILS_ALTIVERRE],
    },
    snapshotHash: "",
  };
  return { ...scelle, snapshotHash: computeDossierSnapshotHash(scelle) };
}

let enCours: Promise<DossierSnapshot> | null = null;

/** Snapshot mémoïsé par processus serveur : le pipeline s'exécute une fois, le résultat est déterministe. */
export function getDossierAltiverre(): Promise<DossierSnapshot> {
  enCours ??= construireDossierAltiverre().catch((error: unknown) => {
    enCours = null;
    throw error;
  });
  return enCours;
}
