/**
 * Distinction entre l'indicateur brut de la règle R-IN-002 et les seuils d'audit du dossier.
 *
 * R-IN-002 (registre interne) affiche une « matérialité indicative » calculée sur les débits de bilan du FEC :
 * c'est un repère de hiérarchisation, pas un seuil d'audit. Les seuils d'audit du dossier (signification,
 * planification, remontée) se lisent sur la base déclarée par le dossier (`calculationContext.materialityBasis`).
 * Un dossier sans base déclarée n'a pas de seuil d'audit : il reste inconnu, jamais remplacé par l'indicateur.
 */
import { computeMateriality, type MaterialityBasis } from "./materiality";

export const RAW_MATERIALITY_INDICATOR_RULE = "R-IN-002";

const BASE_LABELS: Record<string, string> = {
  chiffre_affaires: "chiffre d'affaires",
  total_bilan: "total du bilan",
  total_produits: "total des produits",
  total_charges: "total des charges",
  resultat_net: "résultat net",
};

const eur = (value: number) => `${Math.round(value).toLocaleString("fr-FR")} €`;

export interface MaterialityDistinction {
  readonly indicatorRule: typeof RAW_MATERIALITY_INDICATOR_RULE;
  /** Seuils d'audit du dossier, formatés ; `null` quand le dossier ne déclare aucune base. */
  readonly auditThresholds: {
    readonly signification: string;
    readonly planification: string;
    readonly remontee: string;
    readonly base: string;
  } | null;
  /** Phrase prête à afficher à côté de l'indicateur ou des seuils. */
  readonly text: string;
}

export function materialityDistinction(basis: MaterialityBasis | undefined): MaterialityDistinction {
  const thresholds = basis ? computeMateriality(basis) : null;
  if (!thresholds) {
    return {
      indicatorRule: RAW_MATERIALITY_INDICATOR_RULE,
      auditThresholds: null,
      text: "Indicateur brut de la règle R-IN-002, calculé sur les débits de bilan : ce n'est pas un seuil d'audit. Aucun seuil d'audit n'est défini pour ce dossier.",
    };
  }
  const auditThresholds = {
    signification: eur(thresholds.significativite),
    planification: eur(thresholds.performance),
    remontee: eur(thresholds.trivialite),
    base: `${BASE_LABELS[thresholds.base] ?? thresholds.base} ${eur(thresholds.baseMontant)}`,
  };
  return {
    indicatorRule: RAW_MATERIALITY_INDICATOR_RULE,
    auditThresholds,
    text: `Indicateur brut de la règle R-IN-002, calculé sur les débits de bilan : il ne remplace pas les seuils d'audit du dossier (signification ${auditThresholds.signification}, planification ${auditThresholds.planification}, remontée ${auditThresholds.remontee} ; base : ${auditThresholds.base}).`,
  };
}
