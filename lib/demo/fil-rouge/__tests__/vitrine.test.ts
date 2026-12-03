import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import paquetJson from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { decrireVitrine, type PaquetVitrine } from "../vitrine";

/**
 * Vitrine démonstrative de l'accueil (PR D). Les attendus sont lus dans le paquet versionné, indépendamment du
 * code qui rédige : tout nombre affiché doit s'y trouver, et `vitrine.ts` n'en écrit aucun.
 */
const paquet = paquetJson as unknown as PaquetVitrine;
const vitrine = decrireVitrine(paquet);
const fr = (v: number) => new Intl.NumberFormat("fr-FR").format(v);
const normaliser = (t: string) => t.replace(/[  ]/gu, " ");

/** Tous les nombres du paquet : feuilles numériques, à tout niveau. */
function nombresDuPaquet(noeud: unknown, out = new Set<number>()): Set<number> {
  if (typeof noeud === "number") out.add(Math.abs(noeud));
  else if (Array.isArray(noeud)) noeud.forEach((n) => nombresDuPaquet(n, out));
  else if (noeud && typeof noeud === "object") Object.values(noeud).forEach((n) => nombresDuPaquet(n, out));
  return out;
}
const DU_PAQUET = nombresDuPaquet(paquetJson);
const montantsCites = (t: string) => [...normaliser(t).matchAll(/(\d[\d ]*) €/gu)].map((m) => Number(m[1].replace(/ /gu, "")));
const textes = [vitrine.chapeau, ...vitrine.faits.flatMap((f) => [f.valeur, f.note]), ...vitrine.livrables.map((l) => l.texte)];

describe("vitrine démonstrative de l'accueil, dossier Altiverre SAS", () => {
  it("nomme le dossier du paquet et reprend son avertissement tel quel", () => {
    const exercice = Object.keys(paquetJson.exercices).sort().at(-1);
    expect(vitrine.dossier).toBe(`${paquetJson.societe.denomination}, exercice ${exercice}`);
    expect(vitrine.avertissement).toBe(paquetJson.avertissement);
    expect(paquetJson.societe.fictive).toBe(true);
    expect(vitrine.chapeau).toContain("société fictive");
  });

  it("chaque montant cité est un nombre du paquet", () => {
    const cites = textes.flatMap(montantsCites);
    expect(cites.length).toBeGreaterThanOrEqual(6);
    expect(cites.filter((m) => !DU_PAQUET.has(m))).toEqual([]);
  });

  it("aucun nombre écrit dans le code qui rédige", () => {
    const source = readFileSync(path.join(process.cwd(), "lib/demo/fil-rouge/vitrine.ts"), "utf8")
      .replace(/\/\*[\s\S]*?\*\//gu, "")
      .replace(/^\s*\/\/.*$/gmu, "");
    // Les ancres d'étape (« etape-2 ») et les indices de liste n'ont qu'un chiffre : aucun nombre à deux chiffres ne reste.
    expect(source.match(/\d{2,}/gu) ?? []).toEqual([]);
    expect(source.match(/\d[\s  ]*€/gu) ?? []).toEqual([]);
  });

  it("contexte : les faits viennent du paquet", () => {
    const fait = (libelle: string) => vitrine.faits.find((f) => f.libelle === libelle)!;
    const exercice = Object.keys(paquetJson.exercices).sort().at(-1) as keyof typeof paquetJson.exercices;
    expect(fait("Société").note).toBe(`${paquetJson.societe.formeJuridique} · NAF ${paquetJson.societe.naf} · société fictive`);
    expect(fait("Exercice").valeur).toBe(exercice);
    expect(normaliser(fait("Chiffre d’affaires présenté").valeur)).toBe(`${normaliser(fr(paquet.exercices[exercice as "2026"].presente.compteDeResultat.ca))} €`);
    expect(normaliser(fait("Fichier des écritures").valeur)).toBe(`${normaliser(fr(paquetJson.fichierDesEcritures.lignes))} lignes`);
    expect(fait("Fichier des écritures").note).toContain(paquetJson.fichierDesEcritures.nom);
    expect(normaliser(fait("Seuil de signification").valeur)).toBe(`${normaliser(fr(paquetJson.seuils.signification))} €`);
    expect(fait("Points d’audit").valeur).toBe(String(paquetJson.pointsAudit.length));
    expect(fait("Points d’audit").note).toContain(`${paquetJson.pointsAudit.filter((p) => p.sort === "corrige").length} corrigés`);
    expect(fait("Points d’audit").note).toContain(`${paquetJson.anomaliesNonCorrigees.length} anomalies non corrigées`);
  });

  it("livrables : chaque ligne ouvre un écran réel sur le dossier Altiverre, le parcours en premier", () => {
    expect(vitrine.livrables[0].titre).toBe("Parcours d’audit");
    expect(vitrine.parcoursHref).toBe(vitrine.livrables[0].href);
    for (const l of vitrine.livrables) {
      expect(l.href, l.titre).toMatch(/^\/dashboard\/(parcours|fiscalite|risques)\?/u);
      expect(l.href, l.titre).toContain("dossierId=demo-altiverre-2026");
    }
    const texte = (titre: string) => normaliser(vitrine.livrables.find((l) => l.titre === titre)!.texte);
    expect(texte("Journal d’ajustement")).toContain(`${paquetJson.journalAjustement.length} écritures d’ajustement`);
    expect(texte("Comptes audités et synthèse")).toContain(`${paquetJson.engagementsHorsBilan.length} engagements hors bilan`);
    const impot = paquetJson.controlesProbant.impot.audite;
    expect(texte("Écart d’impôt expliqué")).toContain(`Écart de ${normaliser(fr(impot.ecart))} €`);
    expect(texte("Écart d’impôt expliqué")).toContain(`écart non expliqué : ${fr(impot.ecartNonExplique)} €`);
  });

  it("refuse un paquet d'un autre schéma", () => {
    expect(() => decrireVitrine({ ...paquet, schema: "autre/1" })).toThrow(/attendu/u);
  });
});
