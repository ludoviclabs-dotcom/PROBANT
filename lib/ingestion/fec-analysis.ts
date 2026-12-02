/**
 * Cœur de l'analyse d'un FEC importé, partagé par le service d'ingestion
 * (`processFecIngestion`) et par le dossier de démonstration Altiverre SAS 2026
 * (`lib/demo/fil-rouge/dossier.ts`) : un seul enchaînement, sans moteur parallèle.
 *
 * 1. Règles d'admissibilité du fichier d'abord ; si l'une bloque, les règles de
 *    revue ne s'exécutent pas.
 * 2. Snapshot construit par `buildSnapshotFromFecDepot`, avec un échantillon des
 *    écritures et le nombre total de lignes lues.
 *
 * Aucune dépendance serveur : la lecture du fichier (flux, empreinte) reste à
 * l'appelant.
 */
import type { ParsedFec } from "@/lib/fec/parser";
import {
  HARD_LAW_RULES,
  INTERNAL_RULES,
  METHODOLOGY_RULES,
  hasBlockingIngestionFinding,
  runRules,
  splitAdmissibilite,
} from "@/lib/rules-engine";
import { buildSnapshotFromFecDepot } from "@/lib/dossier/snapshot-builder";
import type { DossierSnapshot } from "@/lib/dossier/types";
import type { Finding } from "@/lib/canonical-model";

/** Nombre d'écritures conservées dans le snapshot ; le total lu reste compté à part. */
export const FEC_SNAPSHOT_ENTRY_SAMPLE = 1000;

/** SIREN lu dans le nom normalisé du fichier (`<SIREN>FEC<AAAAMMJJ>`), `null` s'il est absent. */
export function sirenFromFecFileName(fileName: string): string | null {
  return fileName.match(/^(\d{9})FEC/iu)?.[1] ?? null;
}

export interface FecDepotRulesResult {
  siren: string | null;
  admissibilite: Finding[];
  analyse: Finding[];
  /** Un constat d'admissibilité bloquant a empêché les règles de revue. */
  rejected: boolean;
  controlsEligible: number;
  controlsExecuted: number;
}

/** Étape « contrôles » de l'import : admissibilité, puis revue si le fichier est admissible. */
export function runFecDepotRules(input: {
  parsed: ParsedFec;
  fileName: string;
  referentielVersion: string;
}): FecDepotRulesResult {
  const siren = sirenFromFecFileName(input.fileName);
  const ruleContext = {
    parsed: input.parsed,
    entries: input.parsed.entries,
    nomFichier: input.fileName,
    siren,
    referentielVersion: input.referentielVersion,
  };
  const ingestionRules = HARD_LAW_RULES.filter((rule) => rule.controlStage === "ingestion_admissibility");
  const reviewRules = [
    ...HARD_LAW_RULES.filter((rule) => rule.controlStage !== "ingestion_admissibility"),
    ...METHODOLOGY_RULES,
    ...INTERNAL_RULES,
  ];
  const ingestionFindings = runRules(ruleContext, ingestionRules);
  const rejected = hasBlockingIngestionFinding(ingestionFindings);
  const reviewFindings = rejected ? [] : runRules(ruleContext, reviewRules);
  const { admissibilite, analyse } = splitAdmissibilite([...ingestionFindings, ...reviewFindings]);
  return {
    siren,
    admissibilite,
    analyse,
    rejected,
    controlsEligible: HARD_LAW_RULES.length + METHODOLOGY_RULES.length + INTERNAL_RULES.length,
    controlsExecuted: ingestionRules.length + (rejected ? 0 : reviewRules.length),
  };
}

/** Étape « snapshot » de l'import, à partir du fichier lu et du résultat des règles. */
export function buildFecDepotSnapshot(input: {
  parsed: ParsedFec;
  rules: FecDepotRulesResult;
  fileName: string;
  fingerprint: string;
  dossierId: string;
  referentielVersion: string;
  generatedAt?: string;
}): DossierSnapshot {
  const { parsed, rules } = input;
  return buildSnapshotFromFecDepot({
    dossierId: input.dossierId,
    nomFichier: input.fileName,
    fingerprint: input.fingerprint,
    siren: rules.siren,
    referentielVersion: input.referentielVersion,
    admissibilite: rules.admissibilite,
    analyse: rules.analyse,
    entries: parsed.entries.slice(0, FEC_SNAPSHOT_ENTRY_SAMPLE),
    entriesTruncated: parsed.entries.length > FEC_SNAPSHOT_ENTRY_SAMPLE,
    totalEntryCount: parsed.entries.length,
    controlsEligible: rules.controlsEligible,
    controlsExecuted: rules.controlsExecuted,
    controlsConcluded: rules.controlsExecuted,
    controlsNotConcluded: 0,
    generatedAt: input.generatedAt,
  });
}
