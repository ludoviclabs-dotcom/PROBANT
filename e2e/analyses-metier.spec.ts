import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { pinDemoSa, withDemoSa } from "./dossier-demo-sa";

/**
 * PR C — analyses métier pré-rédigées, dossier Altiverre SAS 2026 : commentaire d'auditeur (constat, risque,
 * incidence sur les comptes, recommandation) sur le parcours et sur les écrans cycles, FEC, seuils et impôt.
 *
 * Attendus lus dans le paquet versionné : les pages n'écrivent aucun montant.
 */
const paquet = JSON.parse(readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8"));
const NBSP = "[\\s\\u00a0\\u202f]";
const montant = (v: number) => new RegExp(`${new Intl.NumberFormat("fr-FR").format(Math.abs(v)).replace(/[\s  ]/gu, NBSP)}${NBSP}€`, "u");
const TEMPS = ["Constat", "Risque", "Incidence sur les comptes", "Recommandation"];
const commentaire = (page: Page, portee: string) => page.getByRole("region", { name: `Commentaire d'auditeur : ${portee}` });

async function quatreTemps(region: ReturnType<typeof commentaire>) {
  await expect(region.locator("dt")).toHaveText(TEMPS);
}

test.describe("analyses métier Altiverre SAS 2026", () => {
  test("parcours : un commentaire par étape, un commentaire replié par point, A17 en jugement", async ({ page }) => {
    await page.goto("/dashboard/parcours");
    await expect(page.getByRole("heading", { level: 1, name: "Parcours d'audit" })).toBeVisible();
    for (const [n, portee] of [
      [1, "étape 1 · comptes présentés"],
      [2, "étape 2 · contrôles et anomalies"],
      [3, "étape 3 · écritures d'ajustement"],
      [4, "étape 4 · comptes audités et synthèse"],
    ] as const) {
      const region = page.locator(`#etape-${n}`).getByRole("region", { name: `Commentaire d'auditeur : ${portee}` });
      await quatreTemps(region);
    }
    await expect(page.locator("li[id^=point-] details[data-commentaire-auditeur]")).toHaveCount(paquet.pointsAudit.length);

    const a17 = page.locator("#point-A17 details[data-commentaire-auditeur]");
    await a17.locator("summary").click();
    await expect(a17).toContainText("Point de jugement : aucune règle ne le détecte");
    await expect(a17.locator("dt")).toHaveText(TEMPS);

    await expect(page.locator("#etape-4 [data-commentaire-auditeur]")).toContainText(montant(paquet.exercices["2026"].audite.compteDeResultat.rn));
    await expect(page.locator("#etape-4 [data-commentaire-auditeur]")).toContainText("indicateur brut");
  });

  test("Fiscalité : l'écart d'impôt expliqué, contribution sociale moins mécénat", async ({ page }) => {
    await page.goto("/dashboard/fiscalite");
    await expect(page.getByRole("navigation", { name: "Feuilles de travail fiscales" })).toContainText("Dossier Altiverre SAS 2026");
    const region = commentaire(page, "impôt sur les sociétés · Altiverre SAS 2026");
    await quatreTemps(region);
    const ia = paquet.controlesProbant.impot.audite;
    await expect(region).toContainText(montant(ia.ecart));
    for (const e of ia.explication) await expect(region).toContainText(montant(e.montant));
    await expect(region).toContainText(/Écart entièrement expliqué : contribution sociale.* moins réduction d'impôt mécénat/u);
  });

  test("Fiscalité : un lien vers DEMO SA n'affiche aucun commentaire Altiverre", async ({ page }) => {
    await page.goto(withDemoSa("/dashboard/fiscalite"));
    await expect(page.getByRole("navigation", { name: "Feuilles de travail fiscales" })).toContainText("Dossier synthétique");
    await expect(page.locator("[data-commentaire-auditeur]")).toHaveCount(0);
  });

  test("Cartographie : seuils du dossier, R-IN-002 indicateur brut, anomalies non corrigées situées", async ({ page }) => {
    await page.goto("/dashboard/risques");
    await expect(page.getByRole("heading", { level: 1, name: "Cartographie des risques" })).toBeVisible();
    const region = commentaire(page, "seuils du dossier · Altiverre SAS 2026");
    await quatreTemps(region);
    await expect(region).toContainText(montant(paquet.seuils.signification));
    await expect(region).toContainText("R-IN-002 est un indicateur brut du fichier");
    for (const a of paquet.anomaliesNonCorrigees) await expect(region).toContainText(montant(a.montant));
  });

  test("Cartographie : sur DEMO SA, aucun commentaire Altiverre", async ({ page }) => {
    await pinDemoSa(page);
    await page.goto("/dashboard/risques");
    await expect(page.getByRole("heading", { level: 1, name: "Cartographie des risques" })).toBeVisible();
    await expect(page.getByText(/données fictives DEMO SA/u)).toBeVisible();
    await expect(page.locator("[data-commentaire-auditeur]")).toHaveCount(0);
  });

  test("Cloisons : commentaire du contrôle du FEC dans le silo Journaux & écritures", async ({ page }) => {
    await page.goto("/dashboard/cloisons");
    await expect(page.getByRole("heading", { level: 1, name: "Revue par cloison" })).toBeVisible();
    await page.locator('[data-silo-row="journaux"]').click();
    const region = page.locator("#silo-journaux").getByRole("region", { name: "Commentaire d'auditeur : contrôle du fichier des écritures · Altiverre SAS 2026" });
    await quatreTemps(region);
    await expect(region).toContainText(paquet.fichierDesEcritures.nom);
    await expect(region).toContainText("indicateur brut");
  });

  test("Dépôt par cycle : commentaire du rapprochement des stocks sous son résultat", async ({ page }) => {
    await page.goto("/dashboard/depot?cycle=stocks&organizationId=demo&dossierId=demo-altiverre-2026");
    await expect(page.getByRole("region", { name: "Résultat de comparaison" })).toContainText(/Altiverre SAS/u);
    // Nom du cycle tel que le catalogue le porte (lib/rapprochement/catalog.ts).
    const region = commentaire(page, "rapprochement Stocks & Inventaires · Altiverre SAS 2026");
    await quatreTemps(region);
    const stocks = paquet.controlesProbant.rapprochements.find((r: { cycle: string }) => r.cycle === "stocks");
    await expect(region).toContainText(montant(stocks.ecart));
    await expect(region).toContainText("A1");
  });

  for (const width of [390, 1024, 1440]) {
    test(`largeur ${width} px : commentaires lisibles sans défilement horizontal`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      for (const route of ["/dashboard/parcours", "/dashboard/fiscalite", "/dashboard/risques"]) {
        await page.goto(route);
        const premier = page.locator("[data-commentaire-auditeur]").first();
        await expect(premier).toBeVisible();
        // Tous les commentaires repliés s'ouvrent : le texte le plus long doit tenir dans la largeur.
        await page.evaluate(() => document.querySelectorAll("details[data-commentaire-auditeur]").forEach((d) => d.setAttribute("open", "")));
        expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), `${route} à ${width} px`).toBeLessThanOrEqual(0);
        const debords = await page.locator("[data-commentaire-auditeur]").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
        expect(debords, `${route} à ${width} px`).toBe(0);
        await premier.scrollIntoViewIfNeeded();
        await testInfo.attach(`analyses-${route.split("/").pop()}-${width}`, { body: await page.screenshot(), contentType: "image/png" });
      }
    });
  }
});
