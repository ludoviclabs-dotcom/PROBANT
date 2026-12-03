import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { empreinteDe } from "../paquet";
import { POINT_DE_JUGEMENT, effetSurResultat, projeterParcours, type PaquetParcours } from "../parcours";

/**
 * Attendus établis hors de la projection : le paquet versionné (produit par le modèle et les moteurs), le README du
 * dossier (A17 point de jugement, R-IN-002 indicateur brut) et les constats des points eux-mêmes (A4 : 205 000 € de
 * dépréciation justifiés contre 60 000 € passés ; A14 : 58 000 €).
 */
const fichier = readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8");
const paquet = JSON.parse(fichier) as PaquetParcours;
const parcours = projeterParcours(paquet, empreinteDe(JSON.parse(fichier)));
const chiffres = (s: string) => Number(s.replace("−", "-").replace(/[^\d-]/gu, ""));

describe("parcours d'audit Altiverre SAS 2026 — projection du paquet dossier-fil-rouge/1", () => {
  it("refuse un autre schéma et vérifie l'empreinte du paquet lu", () => {
    expect(() => projeterParcours({ ...paquet, schema: "dossier-fil-rouge/2" })).toThrow(/dossier-fil-rouge\/1/u);
    expect(parcours.empreinte).toEqual({ valeur: paquet.empreinte, verifiee: true });
    expect(projeterParcours(paquet, "sha256:autre").empreinte.verifiee).toBe(false);
  });

  it("étape 1 : comptes présentés et FEC lu, R-IN-002 signalé comme indicateur brut", () => {
    expect(parcours.etape1.fec.nom).toBe(paquet.fichierDesEcritures.nom);
    expect(chiffres(parcours.etape1.comptes.find((c) => c.id === "rn")!.montant)).toBe(paquet.exercices["2026"].presente.compteDeResultat.rn);
    const indicateurs = parcours.etape1.fec.observations.filter((o) => o.indicateurBrut).map((o) => o.regle);
    expect(indicateurs).toEqual(["R-IN-002"]);
  });

  it("étape 2 : les dix-sept points, A17 en point de jugement, chacun relié à l'écran du moteur qui le trouve", () => {
    const { points, compte } = parcours.etape2;
    expect(points.map((p) => p.id)).toEqual(Array.from({ length: 17 }, (_, i) => `A${i + 1}`));
    expect(points.filter((p) => p.nature === "jugement").map((p) => p.id)).toEqual([POINT_DE_JUGEMENT]);
    // Points cités par un rapprochement du paquet, plus le point du fichier des écritures.
    const parMoteur = new Set([...paquet.controlesProbant.rapprochements.flatMap((r) => r.points), "A15"]);
    parMoteur.delete(POINT_DE_JUGEMENT);
    expect(points.filter((p) => p.nature === "moteur").map((p) => p.id).sort()).toEqual([...parMoteur].sort());
    expect(points.filter((p) => p.nature === "revue").map((p) => p.id)).toEqual(["A2", "A5", "A7", "A10", "A11", "A16"]);
    expect(compte).toEqual({ moteur: 10, jugement: 1, revue: 6 });
    // A1 et A4 : le rapprochement des stocks et son écart de 398 000 € (paquet), ouvert sur le dossier Altiverre.
    const a1 = points.find((p) => p.id === "A1")!;
    expect(a1.renvois[0]).toMatchObject({ moteur: "rapprochement", href: "/dashboard/depot?cycle=stocks&organizationId=demo&dossierId=demo-altiverre-2026" });
    expect(chiffres(a1.renvois[0].lecture.split(",")[0])).toBe(398_000);
    expect(points.find((p) => p.id === "A15")!.renvois.map((r) => r.moteur)).toEqual(["fec"]);
    expect(points.find((p) => p.id === "A17")!.provenance).toMatch(/aucune règle ne le détecte/u);
  });

  it("étape 3 : écritures équilibrées ; l'effet de chaque point, recalculé depuis ses lignes, concorde avec le point", () => {
    const { groupes } = parcours.etape3;
    expect(groupes.flatMap((g) => g.ecritures)).toHaveLength(paquet.journalAjustement.length);
    expect(groupes.flatMap((g) => g.ecritures).every((e) => e.equilibree)).toBe(true);
    for (const g of groupes.filter((x) => x.point !== "RECALCUL")) expect(g.concordeAvecPoint, g.point).toBe(true);
    // A1 : 612 000 € de ventes annulées, 398 000 € de stock réintégré (constat du point).
    expect(effetSurResultat(paquet.journalAjustement.filter((e) => e.point === "A1").flatMap((e) => e.lignes))).toBe(-612_000 + 398_000);
    expect(parcours.etape3.nonCorriges.map((a) => [a.id, chiffres(a.montant)])).toEqual([["A4", 205_000 - 60_000], ["A14", 58_000]]);
  });

  it("étape 4 : le passage du résultat présenté au résultat audité boucle à zéro ; anomalies non corrigées face aux seuils", () => {
    const e4 = parcours.etape4;
    expect(e4.bouclage.ecartBrut).toBe(0);
    const rn = e4.comptes.find((c) => c.id === "rn")!;
    expect(rn.variationBrute).toBe(paquet.exercices["2026"].audite.compteDeResultat.rn - paquet.exercices["2026"].presente.compteDeResultat.rn);
    expect(e4.simulation.cumulBrut).toBe(203_000);
    expect(e4.simulation.seuils.map((s) => s.montantBrut)).toEqual([paquet.seuils.signification, paquet.seuils.planification, paquet.seuils.remontee]);
    expect(e4.simulation.indicateurBrut).toMatch(/R-IN-002.*indicateur brut.*pas un seuil/u);
    expect(e4.simulation.lecture.at(-1)).toMatch(/aucune opinion/u);
    expect(chiffres(e4.impot.ecart)).toBe(32_506);
    expect(e4.impot.href).toBe("/dashboard/fiscalite?organizationId=demo&dossierId=demo-altiverre-2026");
  });

  it("étape 4 : la passerelle vers la valorisation reprend la dette nette ajustée du paquet, et boucle à zéro", () => {
    const dn = paquet.passageValorisation.detteNetteAjustee;
    const passerelle = parcours.etape4.detteNette;
    // Lue, pas recalculée : la valeur transmise à FinVal Studio est celle du paquet (29 670 417 €).
    expect(passerelle.ajusteeBrut).toBe(dn.detteNetteAjustee);
    expect(chiffres(passerelle.ajustee)).toBe(29_670_417);
    expect(passerelle.bouclage.ecartBrut).toBe(0);
    const lignes = passerelle.lignes;
    expect(lignes.map((l) => chiffres(l.montant))).toEqual([dn.detteBrute, -dn.tresorerie, dn.detteNette, ...dn.ajustements.map((a) => a.montant), dn.detteNetteAjustee]);
    expect(lignes.filter((l) => l.point).map((l) => l.point)).toEqual(["A10", "A11", "A12", "A2"]);
    expect(lignes.filter((l) => l.total).map((l) => l.libelle)).toEqual(["Dette nette du bilan audité", "Dette nette ajustée"]);
    // Chaque ajustement renvoie à un point d'audit de l'étape 2.
    for (const l of lignes.filter((ligne) => ligne.point)) expect(paquet.pointsAudit.some((pt) => pt.id === l.point)).toBe(true);
  });

  it("aucun montant écrit dans la projection : seuls l'exercice et le schéma y figurent en chiffres", () => {
    const source = readFileSync(path.join(process.cwd(), "lib/demo/fil-rouge/parcours.ts"), "utf8");
    const nombres = [...source.matchAll(/(?<![\w./-])\d{3,}(?![\w-])/gu)].map((m) => m[0]);
    expect([...new Set(nombres)]).toEqual(["2026"]);
  });
});

it("engagements hors bilan : l'état de l'annexe vient du constat du point, jamais présumé (A10 absent de l'annexe)", () => {
  const engagements = parcours.etape3.engagements;
  expect(engagements.map((e) => e.point)).toEqual(paquet.engagementsHorsBilan.map((e) => e.point));
  for (const e of engagements) expect(e.constat).toBe(paquet.pointsAudit.find((p) => p.id === e.point)!.constat);
  expect(engagements.find((e) => e.point === "A10")!.constat).toMatch(/absent de l'annexe/u);
});
