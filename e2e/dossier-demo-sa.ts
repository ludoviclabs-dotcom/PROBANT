import type { Page } from "@playwright/test";

/**
 * Altiverre SAS 2026 est le dossier ouvert par défaut. Les parcours écrits sur les chiffres de DEMO SA le nomment
 * donc explicitement, de deux façons équivalentes :
 * - `DEMO_SA_QUERY` dans l'URL, indispensable pour les pages rendues côté serveur qui lisent le dossier du lien
 *   (cockpit Fiscalité) ;
 * - `pinDemoSa(page)`, qui sélectionne DEMO SA dans la session de l'onglet avant le premier rendu, sans écraser
 *   une sélection faite ensuite par le parcours (import, changement de dossier).
 */
export const DEMO_SA_CONTEXT = { organizationId: "demo", dossierId: "demo-sa-2024" } as const;
export const DEMO_SA_QUERY = new URLSearchParams(DEMO_SA_CONTEXT).toString();

/** Ajoute le contexte DEMO SA à une route (`/dashboard/fiscalite?impot=vat` → `…&organizationId=demo&…`). */
export function withDemoSa(route: string): string {
  return `${route}${route.includes("?") ? "&" : "?"}${DEMO_SA_QUERY}`;
}

export async function pinDemoSa(page: Page): Promise<void> {
  await page.addInitScript((context) => {
    const key = "probant:dossier:v1:selected-context";
    try {
      if (!window.sessionStorage.getItem(key)) window.sessionStorage.setItem(key, JSON.stringify(context));
    } catch {
      // Stockage indisponible : le parcours lira le dossier par défaut et échouera lisiblement.
    }
  }, DEMO_SA_CONTEXT);
}
