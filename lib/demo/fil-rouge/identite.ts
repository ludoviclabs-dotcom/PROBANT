/**
 * Identité du dossier par défaut « Altiverre SAS, exercice 2026 », sans le
 * générateur : ce module léger peut être importé côté navigateur (sélecteur,
 * résolution du dossier actif). Le dossier lui-même est construit côté serveur
 * par `lib/demo/fil-rouge/dossier.ts`, avec le pipeline d'un import réel.
 */
import type { DossierContext } from "@/lib/dossier/types";

export const ALTIVERRE_DOSSIER_ID = "demo-altiverre-2026";

/** Contexte du dossier par défaut : organisation « demo », lecture seule comme DEMO SA. */
export const ALTIVERRE_CONTEXT: DossierContext = { organizationId: "demo", dossierId: ALTIVERRE_DOSSIER_ID };

/** Route qui sert le snapshot construit côté serveur (statique, déterministe). */
export const ALTIVERRE_SNAPSHOT_ROUTE = "/api/demo/dossiers/altiverre-2026";

export const ALTIVERRE_RAISON_SOCIALE = "Altiverre SAS";

/** Fiche du sélecteur de dossiers ; les montants et constats sont lus dans le dossier construit, jamais écrits ici. */
export const ALTIVERRE_CHOICE = {
  id: "altiverre-2026",
  label: "ALTIVERRE SAS",
  secteur: "Transformation du verre plat (NAF 23.12Z)",
  forme: "SAS",
  exercice: "2026",
  description:
    "Dossier par défaut, société fictive. Le FEC de l'exercice 2026 (comptes présentés) passe par le pipeline d'import réel, puis les huit cycles sont rapprochés depuis leurs pièces ; l'impôt sur les sociétés est recalculé par le moteur réel sur la liasse.",
  risquesDominants: ["Stocks (inventaire)", "Amortissements", "Trésorerie", "TVA collectée", "Écart d'impôt expliqué"],
} as const;

/** Cycle du dossier fil rouge → cycle du catalogue de dépôt. */
export const CYCLE_DU_CATALOGUE: Record<"clients" | "fournisseurs" | "stocks" | "immobilisations" | "tresorerie" | "paie" | "capitaux" | "fiscal", string> = {
  clients: "clients",
  fournisseurs: "fournisseurs",
  stocks: "stocks",
  immobilisations: "immobilisations",
  tresorerie: "tresorerie",
  paie: "paie",
  capitaux: "capitaux-propres",
  fiscal: "impots-taxes",
};
