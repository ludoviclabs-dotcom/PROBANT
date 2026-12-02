import { expect, test, type Page } from "@playwright/test";
import { withDemoSa } from "./dossier-demo-sa";

/**
 * PR A — Altiverre SAS 2026 par défaut.
 *
 * - l'application s'ouvre sur Altiverre SAS 2026, construit par le pipeline d'import réel ;
 * - le cockpit Fiscalité lit sa liasse dans le moteur d'IS réel et explique l'écart de 32 506 € ;
 * - les cycles et la Cartographie lisent ses rapprochements et ses seuils d'audit, distincts de R-IN-002 ;
 * - DEMO SA et les scénarios restent dans le sélecteur ;
 * - les écrans tiennent sans défilement horizontal de page à 390, 1024 et 1440 px.
 *
 * Chaque lecture attend le titre de la route : le dossier se résout côté client (écran de chargement avant).
 */

const NBSP = "[\\s\\u00a0\\u202f]";
const euros = (value: string) => new RegExp(value.replaceAll(" ", NBSP));

/** Raison sociale du dossier actif : titre de la région « Dossier » du ruban, une fois le dossier résolu. */
async function dossierTitle(page: Page, name: string | RegExp) {
  await expect(page.getByRole("region", { name: "Dossier", exact: true }).getByRole("heading", { level: 2, name })).toBeVisible();
}

const ECART_IS = /impôt sur les sociétés :/u;

test.describe("dossier par défaut Altiverre SAS 2026", () => {
  test("l'application s'ouvre sur Altiverre SAS 2026, dossier de démonstration", async ({ page }) => {
    await page.goto("/dashboard/synthese");
    await expect(page.getByRole("heading", { level: 1, name: "Synthèse" })).toBeVisible();
    await dossierTitle(page, /^Altiverre SAS$/u);
    await expect(page.getByText(/Lecture du dossier sélectionné/u)).toHaveCount(0);
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/2026/u);
    expect(body).not.toMatch(/DEMO SA · 2024/u);
  });

  test("Fiscalité : moteur d'IS sur la liasse d'Altiverre, écart de 32 506 € expliqué", async ({ page }, testInfo) => {
    await page.goto("/dashboard/fiscalite");
    await expect(page.getByRole("heading", { name: "Couverture des contrôles et lignes à traiter", level: 2 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Feuilles de travail fiscales" })).toContainText("Dossier Altiverre SAS 2026");

    const ecart = page.getByRole("region", { name: ECART_IS });
    await expect(ecart).toBeVisible();
    await expect(ecart.getByRole("heading", { level: 2 })).toHaveText(euros("32 506,00 €"));
    await expect(ecart).toContainText("aucun écart non expliqué");
    const audite = ecart.getByRole("table", { name: /Comptes audités/u });
    await expect(audite).toContainText(euros("2 475 295,00 €"));
    await expect(audite).toContainText(euros("2 507 801,00 €"));
    await expect(audite).toContainText("CGI, art. 235 ter ZC");
    await expect(audite).toContainText(euros("56 506,00 €"));
    await expect(audite).toContainText("CGI, art. 238 bis");
    await expect(audite).toContainText(euros("-24 000,00 €"));

    // TVA et CFE : aucune pièce au dossier, rien n'est inventé.
    const body = await page.locator("body").innerText();
    expect(body).not.toMatch(/24[\s  ]?850,00/u);
    await testInfo.attach("fiscalite-altiverre", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
  });

  test("Fiscalité : un lien vers DEMO SA garde le jeu fiscal synthétique", async ({ page }) => {
    await page.goto(withDemoSa("/dashboard/fiscalite"));
    await expect(page.getByRole("heading", { name: "Couverture des contrôles et lignes à traiter", level: 2 })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Feuilles de travail fiscales" })).toContainText("Dossier synthétique");
    await expect(page.getByRole("region", { name: ECART_IS })).toHaveCount(0);
  });

  test("Cartographie : seuils d'audit du dossier, distincts de l'indicateur brut R-IN-002", async ({ page }) => {
    await page.goto("/dashboard/risques");
    await expect(page.getByRole("heading", { level: 1, name: "Cartographie des risques" })).toBeVisible();
    const seuil = page.locator("dt", { hasText: "Seuil ISA 320" }).locator("..");
    await expect(seuil).toContainText(euros("428 060 €"));
    await expect(seuil).toContainText("R-IN-002 n'en est qu'un indicateur brut");
  });

  test("Synthèse : les cycles lisent les constats et rapprochements d'Altiverre", async ({ page }) => {
    await page.goto("/dashboard/synthese");
    await dossierTitle(page, /Altiverre SAS/u);
    const body = await page.locator("body").innerText();
    expect(body).toMatch(/constat\(s\) Altiverre SAS · revue par cloison/u);
    expect(body).not.toMatch(/constat\(s\) DEMO SA/u);
  });

  test("le sélecteur propose Altiverre par défaut, puis DEMO SA et les scénarios", async ({ page }) => {
    await page.goto("/dashboard/depot");
    await expect(page.getByRole("heading", { name: "Dépôt & ingestion", level: 1 })).toBeVisible();
    await page.getByRole("tab", { name: /Simulation/u }).click();
    const titles = page.getByRole("heading", { level: 3 }).filter({ hasText: /ALTIVERRE SAS|DEMO SA|STARTUP TECH|PME NÉGOCE|HOLDING|CLINIQUE SANTÉ/u });
    await expect(titles.first()).toContainText("ALTIVERRE SAS");
    await expect(titles.first()).toContainText("par défaut");
    await expect(titles).toHaveCount(6);

    const demo = page.getByRole("heading", { level: 3, name: /^DEMO SA/u }).locator("xpath=ancestor::li[1]");
    await demo.getByRole("button").click();
    await expect(page).toHaveURL(/organizationId=demo&dossierId=demo-sa-2024/u);
    await dossierTitle(page, /^DEMO SA$/u);
  });

  for (const width of [390, 1024, 1440]) {
    test(`largeur ${width} px : Synthèse, Cloisons et Fiscalité sans défilement horizontal de page`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      const routes: [string, () => Promise<void>][] = [
        ["/dashboard/synthese", () => dossierTitle(page, /Altiverre SAS/u)],
        ["/dashboard/cloisons", () => expect(page.getByRole("heading", { level: 1, name: "Revue par cloison" })).toBeVisible()],
        ["/dashboard/fiscalite", () => expect(page.getByRole("region", { name: ECART_IS })).toBeVisible()],
      ];
      for (const [route, ready] of routes) {
        await page.goto(route);
        await ready();
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${route} à ${width} px`).toBeLessThanOrEqual(0);
        await testInfo.attach(`${route.replaceAll("/", "_")}-${width}`, { body: await page.screenshot(), contentType: "image/png" });
      }
    });
  }
});
