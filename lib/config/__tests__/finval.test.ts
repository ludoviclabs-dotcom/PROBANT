import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { FINVAL_BASE_URL, FINVAL_PARCOURS_URL } from "../finval";

/** Recette finale : le lien vers FinVal Studio part d'une seule constante d'adresse de base. */

function sources(dossier: string): string[] {
  return readdirSync(dossier).flatMap((nom) => {
    const chemin = path.join(dossier, nom);
    if (nom === "node_modules" || nom.startsWith(".")) return [];
    if (statSync(chemin).isDirectory()) return sources(chemin);
    return /\.(tsx?|mjs)$/.test(nom) ? [chemin] : [];
  });
}

describe("adresse de FinVal Studio", () => {
  it("le parcours de valorisation est construit sur l'adresse de base, sans barre finale", () => {
    expect(FINVAL_BASE_URL).toMatch(/^https:\/\/[^/]+$/);
    expect(FINVAL_PARCOURS_URL).toBe(`${FINVAL_BASE_URL}/parcours`);
  });

  it("l'hôte de FinVal Studio n'est écrit qu'une fois, dans lib/config/finval.ts", () => {
    const hote = new URL(FINVAL_BASE_URL).host;
    const racine = process.cwd();
    const fichiers = ["app", "components", "lib"]
      .flatMap((dossier) => sources(path.join(racine, dossier)))
      .filter((chemin) => readFileSync(chemin, "utf8").includes(hote))
      .map((chemin) => path.relative(racine, chemin).split(path.sep).join("/"));
    expect(fichiers).toEqual(["lib/config/finval.ts"]);
  });
});
