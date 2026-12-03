import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import paquetJson from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { AUDIT_CYCLES } from "@/lib/rapprochement/catalog";
import { redigerAnalyses, type Analyse } from "../analyses";
import type { PaquetParcours } from "../parcours";

/**
 * Analyses métier pré-rédigées (PR C). Les attendus sont établis ici à partir du paquet, sans passer par
 * l'implémentation ; la garde des montants est écrite ici aussi, indépendamment du code qui rédige.
 */
const paquet = paquetJson as unknown as PaquetParcours;
const analyses = redigerAnalyses(paquet);

/* ── Garde : un montant cité doit figurer dans le paquet ─────────────────── */

const SEP = "[\\s\\u00a0\\u202f]";
const MONTANT = new RegExp(`(\\d{1,3}(?:${SEP}\\d{3})*)(?:,\\d+)?${SEP}*€`, "gu");
const valeur = (brut: string) => Number(brut.replace(/[\s  ]/gu, ""));

/** Montants cités dans un texte : nombres suivis du signe euro, en valeur absolue. */
function montantsCites(texte: string): number[] {
  return [...texte.matchAll(MONTANT)].map((m) => valeur(m[1]));
}

/** Tous les montants du paquet : ses nombres, et les montants écrits dans ses textes (constats, libellés). */
function montantsDuPaquet(noeud: unknown, acc = new Set<number>()): Set<number> {
  if (typeof noeud === "number") acc.add(Math.abs(noeud));
  else if (typeof noeud === "string") for (const m of montantsCites(noeud)) acc.add(m);
  else if (Array.isArray(noeud)) for (const n of noeud) montantsDuPaquet(n, acc);
  else if (noeud && typeof noeud === "object") for (const n of Object.values(noeud)) montantsDuPaquet(n, acc);
  return acc;
}
const DU_PAQUET = montantsDuPaquet(paquetJson);

function horsPaquet(textes: readonly string[]): { texte: string; montant: number }[] {
  return textes.flatMap((texte) => montantsCites(texte).filter((m) => !DU_PAQUET.has(m)).map((montant) => ({ texte, montant })));
}

const textesDe = (a: Analyse) => [a.constat, a.risque, a.incidence, a.recommandation];
const tousLesTextes = [
  ...Object.values(analyses.etapes).flatMap(textesDe),
  ...analyses.points.flatMap(textesDe),
  ...Object.values(analyses.ecrans.cycles).flatMap(textesDe),
  ...textesDe(analyses.ecrans.fec),
  ...textesDe(analyses.ecrans.seuils),
  ...textesDe(analyses.ecrans.impot),
];
const pointAnalyse = (id: string) => {
  const a = analyses.points.find((p) => p.id === id);
  if (!a) throw new Error(`analyse ${id} absente`);
  return a;
};
const montantFr = (v: number) => new RegExp(`${new Intl.NumberFormat("fr-FR").format(Math.abs(v)).replace(/[\s  ]/gu, SEP)}${SEP}€`, "u");

describe("analyses métier du dossier Altiverre SAS 2026", () => {
  it("garde des montants : chaque montant cité figure dans le paquet", () => {
    expect(tousLesTextes.length).toBeGreaterThan(100);
    expect(tousLesTextes.flatMap(montantsCites).length).toBeGreaterThan(40);
    expect(horsPaquet(tousLesTextes)).toEqual([]);
  });

  it("la garde échoue sur un montant absent du paquet", () => {
    const fr = (v: number) => `${new Intl.NumberFormat("fr-FR").format(v)} €`;
    const invente = paquet.seuils.signification + 1;
    expect(DU_PAQUET.has(invente)).toBe(false);
    expect(horsPaquet([`Seuil décalé : ${fr(invente)}.`, "Montant inventé : 123 457 €."]).map((h) => h.montant)).toEqual([invente, 123457]);
    expect(horsPaquet([`Seuil : ${fr(paquet.seuils.signification)}.`])).toEqual([]);
  });

  it("aucun montant écrit dans le code qui rédige", () => {
    const source = readFileSync(path.join(process.cwd(), "lib/demo/fil-rouge/analyses.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//gu, "")
      .replace(/^\s*\/\/.*$/gmu, "")
      // Une référence d'article (« art. L. 227-10 ») n'est pas un montant.
      .replace(/art\. [LRD]\. \d+(?:-\d+)*/gu, "");
    // Seule la clé d'exercice du paquet (exercices["2026"]) s'écrit en chiffres.
    expect((source.match(/\d{3,}/gu) ?? []).filter((n) => n !== "2026")).toEqual([]);
    expect(source.match(/\d[\s  ]*€/gu) ?? []).toEqual([]);
  });

  it("chaque point A1 à A17 a son analyse en quatre temps, constat repris du paquet", () => {
    expect(analyses.points.map((a) => a.id)).toEqual(paquet.pointsAudit.map((p) => p.id));
    expect(analyses.points).toHaveLength(17);
    for (const a of analyses.points) {
      for (const t of textesDe(a)) expect(t.trim().length, `${a.id}`).toBeGreaterThan(20);
      expect(a.constat).toBe(paquet.pointsAudit.find((p) => p.id === a.id)?.constat);
    }
  });

  it("A17 est un point de jugement, les autres points non", () => {
    expect(analyses.points.filter((a) => a.jugement).map((a) => a.id)).toEqual(["A17"]);
    const a17 = pointAnalyse("A17");
    expect(a17.incidence).toContain("Point de jugement : aucune règle ne le détecte");
    expect(a17.incidence).toContain("Sans effet sur le résultat");
    expect(a17.incidence).toMatch(montantFr(paquet.exercices["2026"].presente.compteDeResultat.prix_exc));
  });

  it("A16 : en SAS à associé unique, mention au registre des décisions et non approbation (C. com., art. L. 227-10)", () => {
    expect(paquet.pointsAudit.find((p) => p.id === "A13")?.pieces).toContain("Décision de l'associé unique");
    const a16 = pointAnalyse("A16");
    expect(a16.recommandation).toContain("mentionnée au registre des décisions (Code de commerce, art. L. 227-10, dernier alinéa)");
    expect(a16.recommandation).not.toMatch(/procédure d'approbation/u);
  });

  it("A1 : effet du paquet et écart du rapprochement des stocks", () => {
    const a1 = pointAnalyse("A1");
    expect(a1.incidence).toMatch(new RegExp(`^Corrigé par écriture d'ajustement : −${SEP}214${SEP}000${SEP}€`, "u"));
    expect(a1.incidence).toMatch(/398[\s  ]000[\s  ]€/u);
  });

  it("anomalies non corrigées : A4 et A14 situées par rapport aux seuils du paquet, cumul non cité", () => {
    // Attendus établis à la main sur le paquet : 145 000 et 58 000 dépassent la remontée (21 403),
    // et leur cumul reste sous la signification (428 060).
    const { remontee, signification } = paquet.seuils;
    const nc = paquet.anomaliesNonCorrigees;
    expect(nc.map((a) => a.id)).toEqual(["A4", "A14"]);
    expect(nc.every((a) => a.montant > remontee)).toBe(true);
    expect(nc.reduce((s, a) => s + a.montant, 0) < signification).toBe(true);
    const seuils = analyses.ecrans.seuils.incidence;
    expect(seuils).toContain("chacune dépasse le seuil de remontée");
    expect(seuils).toContain("leur cumul reste sous le seuil de signification");
    for (const a of nc) expect(seuils).toMatch(montantFr(a.montant));
    expect(pointAnalyse("A4").incidence).toContain("au-dessus du seuil de remontée");
    expect(pointAnalyse("A14").incidence).toContain("sous le seuil de signification");
  });

  it("écart d'impôt : contribution sociale moins mécénat, rien de non expliqué", () => {
    const ia = paquet.controlesProbant.impot.audite;
    const contribution = ia.explication.find((e) => e.reference.includes("235 ter ZC"));
    const mecenat = ia.explication.find((e) => e.reference.includes("238 bis"));
    expect(contribution && mecenat).toBeTruthy();
    expect(contribution!.montant + mecenat!.montant).toBe(ia.ecart);
    expect(ia.ecart).toBe(32506);
    const impot = analyses.ecrans.impot;
    expect(impot.constat).toMatch(montantFr(ia.ecart));
    expect(impot.incidence).toMatch(/^Écart entièrement expliqué : contribution sociale/u);
    expect(impot.incidence).toContain(" moins réduction d'impôt mécénat");
    expect(impot.incidence).toMatch(montantFr(contribution!.montant));
    expect(impot.incidence).toMatch(montantFr(mecenat!.montant));
    expect(impot.incidence).toMatch(new RegExp(`Écart non expliqué : 0${SEP}€`, "u"));
  });

  it("R-IN-002 : toujours un indicateur brut, jamais un seuil", () => {
    const citent = tousLesTextes.filter((t) => t.includes("R-IN-002"));
    expect(citent.length).toBeGreaterThanOrEqual(4);
    for (const t of citent) {
      expect(t).toContain("indicateur brut");
      expect(t).toMatch(/pas un seuil/u);
    }
    expect(analyses.ecrans.seuils.risque).toContain("indicateur brut");
    expect(analyses.ecrans.fec.constat).not.toContain("R-IN-002");
  });

  it("un commentaire par rapprochement, sous l'identifiant de cycle du catalogue", () => {
    const ids = Object.keys(analyses.ecrans.cycles).sort();
    expect(ids).toHaveLength(paquet.controlesProbant.rapprochements.length);
    for (const id of ids) expect(AUDIT_CYCLES.some((c) => c.id === id), id).toBe(true);
    expect(analyses.ecrans.cycles.stocks.constat).toMatch(/398[\s  ]000[\s  ]€/u);
    expect(analyses.ecrans.cycles.stocks.incidence).toContain("A1");
    expect(analyses.ecrans.cycles.fournisseurs.incidence).toContain("Aucun point d'audit");
    expect(analyses.ecrans.cycles.immobilisations.incidence).toContain("A17 : point de jugement");
  });

  it("les quatre étapes du parcours ont leur commentaire", () => {
    expect(Object.keys(analyses.etapes)).toEqual(["etape-1", "etape-2", "etape-3", "etape-4"]);
    expect(analyses.etapes["etape-3"].incidence).toMatch(montantFr(paquet.exercices["2026"].presente.compteDeResultat.rn));
    expect(analyses.etapes["etape-3"].incidence).toMatch(montantFr(paquet.exercices["2026"].audite.compteDeResultat.rn));
    expect(analyses.etapes["etape-2"].constat).toContain("1 de jugement (A17)");
  });

  it("refuse un paquet d'un autre schéma", () => {
    expect(() => redigerAnalyses({ ...paquet, schema: "autre/1" })).toThrow(/dossier-fil-rouge\/1/u);
  });
});
