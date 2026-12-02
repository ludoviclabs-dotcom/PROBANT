import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TAX_COCKPIT_SCOPES, buildTaxCockpitDatasets } from "@/lib/tax/cockpit";
import { buildAltiverreTaxCockpit } from "../altiverre";

/**
 * Attendus du paquet versionné (impôt figé par `controleImpot`, établi à part) et de la spécification du dossier
 * (README : 2 475 295 € liquidés, 2 507 801 € comptabilisés, écart 32 506 € = 56 506 € − 24 000 €).
 */
const paquet = JSON.parse(readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8"));
const audite = paquet.controlesProbant.impot.audite;
const euros = (value: string) => Number(value.replace(/[^\d,-]/gu, "").replace(",", "."));

describe("cockpit Fiscalité — dossier Altiverre SAS 2026", () => {
  const cockpit = buildAltiverreTaxCockpit();
  const { source } = cockpit;

  it("lit la liasse d'Altiverre dans le moteur d'IS réel, sans TVA ni CFE inventées", () => {
    expect(source.entityName).toBe("Altiverre SAS");
    expect(source.fiscalYear).toBe(2026);
    expect(source.corporateTax?.snapshot.engineVersion).toBe(audite.moteur);
    expect(source.corporateTax?.snapshot.outcome).toBe(audite.issue);
    expect(source.corporateTax?.snapshot.liquidatedTaxCents).toBe(audite.impotLiquide * 100);
    expect(source.corporateTax?.snapshot.taxResultBeforeDeficitsCents).toBe(audite.resultatFiscal * 100);
    expect(source.vat).toBeNull();
    expect(source.cfe).toBeNull();
    expect(source.documentSnapshots.map((d) => d.formNumber)).toEqual(["2058-A-SD", "2065-SD"]);
  });

  it("montre l'écart de 32 506 € entre charge comptabilisée et impôt liquidé, tel que le moteur le rapproche", () => {
    const ligne = source.corporateTax?.reconciliationLines.find((l) => l.lineKey === "accounted_tax_charge");
    // Convention du moteur : impôt liquidé − charge comptabilisée.
    expect(ligne?.differenceAmountCents).toBe(-32_506 * 100);
    expect(audite.ecart).toBe(32_506);
  });

  it("explique l'écart à l'euro par les montants comptabilisés, sans reste", () => {
    const { ecartAudite } = cockpit;
    expect(euros(ecartAudite.ecart)).toBe(32_506);
    expect(ecartAudite.entierementExplique).toBe(true);
    expect(euros(ecartAudite.ecartNonExplique)).toBe(0);
    const explications = ecartAudite.lignes.filter((l) => l.nature === "explication");
    expect(explications.map((l) => l.reference)).toEqual(["CGI, art. 235 ter ZC", "CGI, art. 238 bis"]);
    expect(explications.map((l) => euros(l.montant))).toEqual([56_506, -24_000]);
    expect(euros(ecartAudite.lignes.find((l) => l.id === "impot-liquide")!.montant)).toBe(2_475_295);
    expect(euros(ecartAudite.lignes.find((l) => l.id === "charge-comptabilisee")!.montant)).toBe(2_507_801);
  });

  it("donne aussi le rapprochement des comptes présentés, ceux du FEC", () => {
    expect(euros(cockpit.ecartPresente.ecart)).toBe(paquet.controlesProbant.impot.presente.ecart);
    expect(cockpit.ecartPresente.entierementExplique).toBe(true);
  });

  it("se projette dans chaque périmètre du cockpit, TVA et CFE non disponibles", () => {
    for (const scope of TAX_COCKPIT_SCOPES) {
      const datasets = buildTaxCockpitDatasets(source, scope);
      expect(datasets.summary.entityName).toBe("Altiverre SAS");
    }
    const all = buildTaxCockpitDatasets(source, "all");
    expect(all.vatReconciliation.bars).toEqual([]);
    expect(all.corporateReconciliation.bars.length).toBeGreaterThan(0);
  });
});
