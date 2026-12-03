import { readFileSync } from "node:fs";
import path from "node:path";
import { expect, test, type Page } from "@playwright/test";

import { FINVAL_PARCOURS_URL } from "../lib/config/finval";

/**
 * PR B — parcours démonstratif d'audit, Altiverre SAS 2026 (/dashboard/parcours).
 *
 * Attendus lus dans le paquet versionné : la page n'écrit aucun montant, elle projette le paquet.
 */
const paquet = JSON.parse(readFileSync(path.join(process.cwd(), "data/demo/altiverre-2026/paquet-comptes-audites.json"), "utf8"));
const NBSP = "[\\s\\u00a0\\u202f]";
const montant = (v: number) => new RegExp(`${new Intl.NumberFormat("fr-FR").format(Math.abs(v)).replace(/[\s  ]/gu, NBSP)}${NBSP}€`, "u");

async function ouvrir(page: Page) {
  await page.goto("/dashboard/parcours");
  await expect(page.getByRole("heading", { level: 1, name: "Parcours d'audit" })).toBeVisible();
}

test.describe("parcours d'audit Altiverre SAS 2026", () => {
  test("quatre étapes, empreinte du paquet vérifiée, entrée du rail", async ({ page }) => {
    await ouvrir(page);
    const etapes = page.getByRole("navigation", { name: "Étapes du parcours" }).getByRole("link");
    await expect(etapes).toHaveText([/Comptes présentés/u, /Contrôles et anomalies A1 à A17/u, /Écritures d'ajustement/u, /Comptes audités et synthèse de simulation/u]);
    await expect(page.getByText(/vérifiée à l'affichage/u)).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Écrans du dossier" }).getByRole("link", { name: /Parcours d'audit/u })).toHaveAttribute("aria-current", "page");
  });

  test("étape 2 : dix-sept points, A17 point de jugement, R-IN-002 indicateur brut", async ({ page }) => {
    await ouvrir(page);
    await expect(page.locator("li[id^=point-]")).toHaveCount(paquet.pointsAudit.length);
    const a17 = page.locator("#point-A17");
    await expect(a17).toContainText("Point de jugement");
    await expect(a17).toContainText("aucune règle ne le détecte");
    await expect(page.locator("[data-indicateur-brut]").first()).toContainText("pas un seuil");
    await expect(page.locator("#etape-4 [data-indicateur-brut]")).toContainText("R-IN-002");
  });

  test("étape 4 : résultat présenté, ajustements, résultat audité ; seuils du paquet", async ({ page }) => {
    await ouvrir(page);
    const e4 = page.locator("#etape-4");
    await expect(e4).toContainText(montant(paquet.exercices["2026"].presente.compteDeResultat.rn));
    await expect(e4).toContainText(montant(paquet.exercices["2026"].audite.compteDeResultat.rn));
    await expect(e4).toContainText(/écart de bouclage 0[\s  ]€/u);
    await expect(e4).toContainText(montant(paquet.seuils.signification));
    await expect(e4).toContainText(montant(paquet.controlesProbant.impot.audite.ecart));
  });

  test("étape 4 : la passerelle vers la valorisation affiche la dette nette ajustée lue dans le paquet", async ({ page }) => {
    await ouvrir(page);
    const dn = paquet.passageValorisation.detteNetteAjustee;
    const passerelle = page.locator("#etape-4").getByTestId("parcours-dette-nette-ajustee");
    await expect(passerelle.getByRole("heading", { level: 3, name: /Passerelle vers la valorisation/u })).toBeVisible();
    await expect(passerelle).toContainText(montant(dn.detteNetteAjustee));
    await expect(passerelle).toContainText(montant(dn.detteNette));
    await expect(passerelle).toContainText(/écart de bouclage 0[\s  ]€/u);
    const registre = passerelle.getByRole("region", { name: /De la dette nette du bilan à la dette nette ajustée/u });
    const derniere = registre.locator("tbody tr").last();
    await expect(derniere).toContainText("Dette nette ajustée");
    await expect(derniere).toContainText(montant(dn.detteNetteAjustee));
    for (const ajustement of dn.ajustements) {
      await expect(registre.getByRole("link", { name: ajustement.point, exact: true })).toHaveAttribute("href", `#point-${ajustement.point}`);
    }
  });

  test("un renvoi ouvre l'écran du moteur sur le dossier Altiverre : rapprochement des stocks de A1", async ({ page }) => {
    await ouvrir(page);
    await page.locator("#point-A1").getByRole("link", { name: /Rapprochement/u }).click();
    await expect(page).toHaveURL(/\/dashboard\/depot\?cycle=stocks&organizationId=demo&dossierId=demo-altiverre-2026/u);
    const resultat = page.getByRole("region", { name: "Résultat de comparaison" });
    await expect(resultat).toContainText(/Altiverre SAS/u);
    await expect(resultat).toContainText(new RegExp(`398${NBSP}000,00${NBSP}€`, "u"));
  });

  test("fin du parcours : la suite mène au parcours de valorisation de FinVal Studio", async ({ page }) => {
    await ouvrir(page);
    const suite = page.getByRole("navigation", { name: "Suite du parcours" });
    // La suite vient après la quatrième étape, en fin de parcours.
    const ordre = await page.evaluate(() => {
      const etape4 = document.getElementById("etape-4");
      const suiteNav = document.querySelector('[data-testid="parcours-suite-finval"]');
      return etape4 && suiteNav ? etape4.compareDocumentPosition(suiteNav) & Node.DOCUMENT_POSITION_FOLLOWING : 0;
    });
    expect(ordre).toBeTruthy();
    const lien = suite.getByRole("link", { name: /^Suite : la valorisation dans FinVal Studio/u });
    await expect(lien).toHaveAttribute("href", FINVAL_PARCOURS_URL);
    // L'autre site s'ouvre dans un nouvel onglet, annoncé aux lecteurs d'écran.
    await expect(lien).toHaveAttribute("target", "_blank");
    await expect(lien).toHaveAttribute("rel", /noopener/u);
    await expect(lien).toHaveAccessibleName(/nouvel onglet/u);
    await expect(suite).toContainText("FinVal Studio reprend ces comptes audités");
  });

  for (const width of [390, 1024, 1440]) {
    test(`largeur ${width} px : aucun défilement horizontal de page, comparaison lisible sans défilement`, async ({ page }, testInfo) => {
      await page.setViewportSize({ width, height: 900 });
      await ouvrir(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      const comparaison = page.getByRole("region", { name: "Comptes présentés et comptes audités 2026" });
      const m = await comparaison.evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth }));
      expect(m.scroll, `comparaison à ${width} px`).toBeLessThanOrEqual(m.client + 1);
      await comparaison.scrollIntoViewIfNeeded();
      await testInfo.attach(`parcours-${width}`, { body: await page.screenshot(), contentType: "image/png" });
      // Le lien de suite reste dans la fenêtre, sans élargir la page.
      const lien = page.getByRole("link", { name: /^Suite : la valorisation dans FinVal Studio/u });
      await lien.scrollIntoViewIfNeeded();
      const boite = await lien.boundingBox();
      expect(boite!.x).toBeGreaterThanOrEqual(0);
      expect(boite!.x + boite!.width).toBeLessThanOrEqual(width + 0.5);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
      // La passerelle de la dette nette se lit sans défilement horizontal.
      const passerelle = page.getByRole("region", { name: /De la dette nette du bilan à la dette nette ajustée/u });
      const d = await passerelle.evaluate((el) => ({ client: el.clientWidth, scroll: el.scrollWidth }));
      expect(d.scroll, `passerelle à ${width} px`).toBeLessThanOrEqual(d.client + 1);
    });
  }
});
