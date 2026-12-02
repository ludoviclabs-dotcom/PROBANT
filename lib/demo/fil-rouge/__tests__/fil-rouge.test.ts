import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { computeMateriality } from "@/lib/audit/materiality";
import { parseFec } from "@/lib/fec/parser";
import { rapprocher } from "@/lib/rapprochement";
import { hasBlockingIngestionFinding, runRules } from "@/lib/rules-engine";
import {
  DATE_REFERENCE, NOM_FEC, SIREN_FICTIF, balance, construireCycles, construireModele, construirePaquet, controleImpot,
  empreinteDe, genererLivres, journalAjustement, lireComptes, serialiserPaquet, verifierBouclages, versFec,
} from "..";

/**
 * Les valeurs attendues ci-dessous ne viennent pas de ce code : elles sont
 * recopiées de la spécification du dossier, produite par un modèle écrit à part.
 */
const modele = construireModele();
const livres = genererLivres(modele);
const fec = versFec(livres.ecritures);
/** Matérialité indicative (information), écritures d'inventaire du 31 décembre, absence de compte 418. */
const EXPECTED_RULES = ["R-IN-002", "R-ME-001", "R-ME-003"];

describe("dossier fil rouge Altiverre 2026 — modèle", () => {
  it("passe ses propres bouclages", () => {
    expect(verifierBouclages(modele)).toBe(26);
  });

  it("retrouve les comptes de la spécification, à l'euro", () => {
    const lu = (k: "2024" | "2025" | "2026_presente" | "2026_audite") => {
      const { cr, tot, bilan, flux, fiscal } = modele[k];
      return [cr.ca, cr.ebe, cr.re, cr.participation, cr.forfait, cr.is_charge, cr.rn, tot.actif, tot.equity, bilan.cash, flux.cfo, fiscal.rf, fiscal.csb];
    };
    expect(lu("2024")).toEqual([78_600_000, 14_648_569, 10_558_569, 1_057_153, 211_431, 2_068_101, 6_031_315, 65_118_000, 16_451_315, 2_978_000, 9_438_000, 8_198_569, 42_459]);
    expect(lu("2025")).toEqual([81_800_000, 15_729_569, 11_412_569, 1_152_156, 230_431, 2_307_976, 6_632_437, 67_166_214, 19_083_752, 3_196_214, 10_578_214, 9_127_416, 50_122]);
    expect(lu("2026_presente")).toEqual([85_612_000, 17_419_192, 12_807_192, 1_314_039, 262_808, 2_715_913, 7_737_240, 68_685_776, 21_620_992, 3_744_776, 12_288_562, 10_707_036, 63_154]);
    expect(lu("2026_audite")).toEqual([85_000_000, 17_158_337, 12_201_337, 1_208_316, 241_663, 2_507_801, 7_245_220, 69_118_776, 21_128_972, 3_798_776, 12_342_562, 9_901_181, 56_506]);
  });

  it("donne à PROBANT les seuils annoncés", () => {
    const th = computeMateriality({ chiffreAffaires: modele["2026_presente"].cr.ca });
    expect(th && [Math.round(th.significativite), Math.round(th.performance), Math.round(th.trivialite)]).toEqual([428_060, 321_045, 21_403]);
  });
});

describe("dossier fil rouge Altiverre 2026 — livres", () => {
  it("équilibre chaque écriture, en euros entiers positifs", () => {
    for (const e of livres.ecritures) {
      expect(e.lignes.reduce((s, l) => s + l.debit - l.credit, 0), e.piece).toBe(0);
      for (const l of e.lignes) expect(Number.isInteger(l.debit) && Number.isInteger(l.credit) && l.debit >= 0 && l.credit >= 0, e.piece).toBe(true);
    }
  });

  it("reprend en à-nouveaux le bilan 2025", () => {
    const an = lireComptes(balance(livres.ecritures.filter((e) => e.journal === "AN"))).bilan;
    const b25 = modele["2025"].bilan;
    // Le résultat 2025 est repris au compte 120, lu ici avec les réserves.
    expect({ ...an, reserves_ran: an.reserves_ran - b25.resultat }).toEqual({ ...b25, resultat: undefined });
  });

  it("retombe sur les comptes présentés du modèle, compte par compte", () => {
    const lu = lireComptes(balance(livres.ecritures));
    const pre = modele["2026_presente"];
    expect(lu.bilan).toEqual({ ...pre.bilan, resultat: undefined });
    for (const [k, v] of Object.entries(lu.cr)) expect(v + 0, k).toBe(pre.cr[k as keyof typeof pre.cr]);
  });

  it("garde une trésorerie positive tous les jours de l'exercice", () => {
    let solde = 0;
    let min = Infinity;
    for (const e of livres.ecritures) for (const l of e.lignes) if (l.compte === "512000") { solde += l.debit - l.credit; min = Math.min(min, solde); }
    expect(min).toBeGreaterThan(0);
    expect(solde).toBe(3_744_776);
  });

  it("produit les comptes audités quand on applique le journal d'ajustement", () => {
    const lu = lireComptes(balance([...livres.ecritures, ...journalAjustement(modele)]));
    const aud = modele["2026_audite"];
    expect(lu.bilan).toEqual({ ...aud.bilan, resultat: undefined });
    for (const [k, v] of Object.entries(lu.cr)) expect(v + 0, k).toBe(aud.cr[k as keyof typeof aud.cr]);
    expect(journalAjustement(modele)).toHaveLength(14);
  });
});

describe("dossier fil rouge Altiverre 2026 — fichier des écritures dans les moteurs réels", () => {
  const parsed = parseFec(fec);
  const findings = runRules({ parsed, entries: parsed.entries, nomFichier: NOM_FEC, siren: SIREN_FICTIF, referentielVersion: "test" });

  it("est lu sans erreur et sans alerte bloquante d'admissibilité", () => {
    expect(parsed.parseErrors).toEqual([]);
    expect(parsed.variante).toBe("debit-credit");
    expect(parsed.entries).toHaveLength(16_250);
    expect(hasBlockingIngestionFinding(findings)).toBe(false);
    expect(findings.filter((f) => f.controlStage === "ingestion_admissibility")).toEqual([]);
  });

  it("ne déclenche que les observations prévues", () => {
    expect(findings.map((f) => f.ruleId).sort()).toEqual(EXPECTED_RULES);
  });

  it("équilibre le fichier lu par écriture, par journal et par mois", () => {
    const soldes = new Map<string, number>();
    for (const e of parsed.entries) {
      const c = Math.round(e.debit * 100) - Math.round(e.credit * 100);
      for (const cle of [`écriture ${e.journalCode} ${e.ecritureNum}`, `journal ${e.journalCode}`, `mois ${e.ecritureDate.slice(0, 6)}`]) {
        soldes.set(cle, (soldes.get(cle) ?? 0) + c);
      }
    }
    expect([...soldes].filter(([, solde]) => solde !== 0)).toEqual([]);
    expect([...soldes.keys()].filter((k) => k.startsWith("écriture ")).length).toBe(livres.ecritures.length);
    expect([...soldes.keys()].filter((k) => k.startsWith("mois ")).sort())
      .toEqual(Array.from({ length: 12 }, (_, i) => `mois 2026${String(i + 1).padStart(2, "0")}`));
  });
});

describe("dossier fil rouge Altiverre 2026 — moteur d'impôt sur les sociétés", () => {
  const audite = controleImpot(modele, "2026_audite");
  const presente = controleImpot(modele, "2026_presente");

  it("recalcule le résultat fiscal et l'impôt annoncés par la spécification", () => {
    expect(audite).toMatchObject({ resultatFiscal: 9_901_181, baseImposable: 9_901_181, impotLiquide: 2_475_295, declarationConcordante: true, bareme: "is-rate-schedule-2026" });
    expect(presente).toMatchObject({ resultatFiscal: 10_707_036, baseImposable: 10_707_036, impotLiquide: 2_676_759, declarationConcordante: true });
  });

  it("explique à l'euro l'écart avec la charge d'impôt comptabilisée", () => {
    // Contribution sociale et réduction mécénat sont hors du périmètre du moteur.
    expect(audite).toMatchObject({ issue: "reconciliation_difference", chargeComptabilisee: 2_507_801, ecart: 32_506, ecartNonExplique: 0 });
    expect(audite.explication.map((e) => e.montant)).toEqual([56_506, -24_000]);
    expect(presente).toMatchObject({ chargeComptabilisee: 2_715_913, ecart: 39_154, ecartNonExplique: 0 });
    expect(presente.explication.map((e) => e.montant)).toEqual([63_154, -24_000]);
  });
});

describe("dossier fil rouge Altiverre 2026 — rapprochements", () => {
  const cycles = construireCycles(modele, livres);

  it("couvre les huit cycles", () => {
    expect(cycles.map((c) => c.cycle)).toEqual(["clients", "fournisseurs", "stocks", "immobilisations", "tresorerie", "paie", "capitaux", "fiscal"]);
  });

  it.each(cycles.map((c) => [c.cycle, c] as const))("%s : le moteur trouve exactement l'écart prévu", (_nom, c) => {
    const r = rapprocher(c.source, c.cible, c.config, { dateReference: DATE_REFERENCE });
    expect(r.ecartGlobal).toBe(c.ecartAttendu);
    expect(r.groupes.filter((g) => g.statut === "ambigu" || g.statut === "non_testable")).toEqual([]);
    expect(r.groupes.filter((g) => g.statut === "ecart").reduce((s, g) => s + g.ecart, 0)).toBe(c.ecartAttendu);
  });

  it("donne les écarts annoncés par la spécification", () => {
    expect(Object.fromEntries(cycles.map((c) => [c.cycle, c.ecartAttendu]))).toEqual({
      clients: 0, fournisseurs: 0, stocks: 398_000, immobilisations: 90_000, tresorerie: 54_000, paie: 0, capitaux: 0, fiscal: -61_200,
    });
  });

  it("rapproche les états externes des soldes du bilan présenté", () => {
    const total = (i: number) => cycles[i].source.lignes.reduce((s, l) => s + l.montant, 0);
    expect(total(0)).toBe(14_819_000); // balance âgée clients
    expect(total(2)).toBe(5_730_000 + 4_380_000 + 630_000); // inventaire physique
    expect(total(3)).toBe(91_250_000 - 52_770_000); // tableau des immobilisations, amortissements recalculés
    expect(total(4)).toBe(3_798_776); // relevé bancaire
  });
});

describe("dossier fil rouge Altiverre 2026 — paquet de comptes audités", () => {
  const paquet = construirePaquet(modele);

  it("est identique au fichier versionné", () => {
    const fichier = readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8");
    expect(serialiserPaquet(paquet)).toBe(fichier);
    expect(empreinteDe(JSON.parse(fichier))).toBe(JSON.parse(fichier).empreinte);
  });

  it("porte les chiffres de la table de passage", () => {
    const v = paquet.passageValorisation;
    expect(v.postesFinVal["2026"]).toMatchObject({ revenue: 85_000_000, ebitda: 15_293_021, da: 4_300_000, ebit: 10_993_021, equity: 21_128_972, provisions: 1_280_000 });
    expect(v.ebitdaNormalise.map((e) => e.ebitdaNormalise)).toEqual([13_681_416, 15_000_413, 15_770_021]);
    expect(v.detteNetteAjustee).toMatchObject({ detteNette: 25_201_224, detteNetteAjustee: 29_670_417 });
    expect(paquet.seuils).toMatchObject({ signification: 428_060, planification: 321_045, remontee: 21_403 });
  });

  it("fige les résultats des moteurs réels", () => {
    const c = paquet.controlesProbant;
    expect(c.fichierDesEcritures).toMatchObject({ lignesLues: 16_250, erreursDeLecture: 0, admissible: true });
    expect(c.fichierDesEcritures.observations.map((o) => o.regle)).toEqual(EXPECTED_RULES);
    expect(Object.fromEntries(c.rapprochements.map((r) => [r.cycle, r.ecart]))).toEqual({
      clients: 0, fournisseurs: 0, stocks: 398_000, immobilisations: 90_000, tresorerie: 54_000, paie: 0, capitaux: 0, fiscal: -61_200,
    });
    expect(c.seuils).toMatchObject({ signification: 428_060, planification: 321_045, remontee: 21_403 });
    expect(paquet.seuils).toMatchObject({ baseMontant: c.seuils.baseMontant, signification: c.seuils.signification, planification: c.seuils.planification, remontee: c.seuils.remontee });
    expect(c.impot.audite).toMatchObject({ resultatFiscal: 9_901_181, impotLiquide: 2_475_295, ecart: 32_506, ecartNonExplique: 0 });
    expect(c.impot.audite.chargeComptabilisee).toBe(paquet.exercices["2026"].audite.compteDeResultat.is_charge);
  });

  it("explique le passage du résultat présenté au résultat audité", () => {
    const corriges = paquet.pointsAudit.filter((p) => p.sort === "corrige").reduce((s, p) => s + p.effetResultat, 0);
    const { presente, audite } = paquet.exercices["2026"];
    expect(corriges).toBe(-827_000);
    expect(audite.compteDeResultat.rn).toBe(
      presente.compteDeResultat.rn + corriges
      + (presente.compteDeResultat.participation - audite.compteDeResultat.participation)
      + (presente.compteDeResultat.forfait - audite.compteDeResultat.forfait)
      + (presente.compteDeResultat.is_charge - audite.compteDeResultat.is_charge),
    );
    expect(paquet.anomaliesNonCorrigees.reduce((s, a) => s + a.montant, 0)).toBe(203_000);
    expect(paquet.pointsAudit).toHaveLength(17);
  });
});

