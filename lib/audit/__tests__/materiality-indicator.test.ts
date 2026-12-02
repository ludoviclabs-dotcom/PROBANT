import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { RAW_MATERIALITY_INDICATOR_RULE, materialityDistinction } from "../materiality-indicator";

const paquet = JSON.parse(readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8"));
const digits = (value: string) => Number(value.replace(/\D/gu, ""));

describe("indicateur brut R-IN-002 et seuils d'audit du dossier", () => {
  it("donne les seuils d'audit du dossier Altiverre, ceux du paquet, en les distinguant de l'indicateur", () => {
    const distinction = materialityDistinction({ chiffreAffaires: paquet.seuils.baseMontant });
    expect(distinction.indicatorRule).toBe(RAW_MATERIALITY_INDICATOR_RULE);
    expect(digits(distinction.auditThresholds!.signification)).toBe(paquet.seuils.signification);
    expect(digits(distinction.auditThresholds!.planification)).toBe(paquet.seuils.planification);
    expect(digits(distinction.auditThresholds!.remontee)).toBe(paquet.seuils.remontee);
    expect(distinction.text).toMatch(/ne remplace pas les seuils d'audit du dossier/u);
    expect(distinction.text).toMatch(/chiffre d'affaires/u);
  });

  it("laisse les seuils inconnus quand le dossier ne déclare aucune base, sans reprendre l'indicateur", () => {
    for (const basis of [undefined, {}, { chiffreAffaires: 0 }]) {
      const distinction = materialityDistinction(basis);
      expect(distinction.auditThresholds).toBeNull();
      expect(distinction.text).toMatch(/Aucun seuil d'audit n'est défini pour ce dossier/u);
    }
  });
});
