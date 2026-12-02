import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeMateriality } from "@/lib/audit/materiality";
import { computeDossierSnapshotHash } from "@/lib/dossier/snapshot-state";
import { ALTIVERRE_DOSSIER_ID, ALTIVERRE_RAISON_SOCIALE } from "../identite";
import { CYCLE_DU_CATALOGUE, NOTE_SEUILS_ALTIVERRE, construireDossierAltiverre, getDossierAltiverre } from "../dossier";

/**
 * Attendus établis hors de l'implémentation : le paquet versionné est produit par
 * `moteurs.ts`, qui appelle directement le lecteur de FEC, toutes les règles en une
 * passe et le moteur de rapprochement, sans le chemin d'import testé ici.
 */
const paquet = JSON.parse(readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8"));

describe("dossier par défaut Altiverre SAS 2026 — pipeline d'import réel", async () => {
  const snapshot = await getDossierAltiverre();

  it("porte l'identité de la société fictive et l'exercice 2026", () => {
    expect(snapshot.dossier.id).toBe(ALTIVERRE_DOSSIER_ID);
    expect(snapshot.dossier.societe).toEqual({ raisonSociale: ALTIVERRE_RAISON_SOCIALE, siren: paquet.societe.siren, exercice: "2026", dateCloture: "20261231" });
    expect(snapshot.dossier.period).toMatchObject({ startDate: "2026-01-01", closingDate: "2026-12-31", validation: "confirmed" });
  });

  it("est un dossier de démonstration en lecture seule", () => {
    expect(snapshot.dossier.demoMode).toBe(true);
    expect(snapshot.sourceKind).toBe("demo");
    expect(snapshot.sourceDocuments.every((doc) => doc.location?.provider === "demo")).toBe(true);
  });

  it("lit le FEC des comptes présentés : même empreinte et même nombre de lignes que le paquet", () => {
    const fec = snapshot.sourceDocuments.find((doc) => doc.documentType === "fec");
    expect(fec?.fileName).toBe(paquet.fichierDesEcritures.nom);
    expect(`sha256:${snapshot.dossier.fecFingerprint}`).toBe(paquet.fichierDesEcritures.empreinte);
    expect(fec?.lineCount).toBe(paquet.fichierDesEcritures.lignes);
    expect(snapshot.calculationContext.entriesTotal).toBe(paquet.fichierDesEcritures.lignes);
  });

  it("retient les constats des règles du FEC que le paquet a figés, sans alerte d'admissibilité", () => {
    expect(paquet.controlesProbant.fichierDesEcritures.admissible).toBe(true);
    expect(snapshot.admissibilityFindings).toEqual([]);
    const regles = snapshot.findings.filter((f) => !f.id.includes(":v")).map((f) => f.ruleId).sort();
    expect(regles).toEqual(paquet.controlesProbant.fichierDesEcritures.observations.map((o: { regle: string }) => o.regle));
  });

  it("rapproche les huit cycles avec l'écart et les groupes en écart du paquet", () => {
    const actifs = (snapshot.uploadExecutions ?? []).filter((run) => run.state === "active");
    expect(actifs).toHaveLength(8);
    for (const attendu of paquet.controlesProbant.rapprochements as { cycle: keyof typeof CYCLE_DU_CATALOGUE; ecart: number; groupesEnEcart: number }[]) {
      const run = actifs.find((r) => r.cycleId === CYCLE_DU_CATALOGUE[attendu.cycle]);
      expect(run, attendu.cycle).toBeDefined();
      expect(run!.issues, attendu.cycle).toEqual([]);
      expect(run!.silo.rapprochement?.ecartGlobal, attendu.cycle).toBe(attendu.ecart);
      expect(run!.silo.rapprochement?.groupes.filter((g) => g.statut === "ecart").length, attendu.cycle).toBe(attendu.groupesEnEcart);
    }
  });

  it("présente les seuils d'audit du dossier, distincts de l'indicateur brut R-IN-002", () => {
    const seuils = computeMateriality(snapshot.calculationContext.materialityBasis ?? {});
    expect(seuils).toMatchObject({
      baseMontant: paquet.seuils.baseMontant,
      significativite: paquet.seuils.signification,
      performance: paquet.seuils.planification,
      trivialite: paquet.seuils.remontee,
    });
    const indicateur = snapshot.findings.find((f) => f.ruleId === "R-IN-002");
    expect(indicateur?.severity).toBe("informatif");
    expect(indicateur?.mesure.constate).not.toBe(paquet.seuils.signification);
    expect(snapshot.calculationContext.notes).toContain(NOTE_SEUILS_ALTIVERRE);
  });

  it("est déterministe et porte une empreinte de snapshot vérifiable", async () => {
    const encore = await construireDossierAltiverre();
    expect(encore.snapshotHash).toBe(snapshot.snapshotHash);
    expect(computeDossierSnapshotHash(snapshot)).toBe(snapshot.snapshotHash);
  });
});
