// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { SEVERITY_GLYPH } from "@/components/charte/severity";
import { DOSSIER_CHOICES } from "@/lib/demo/choices";
import { SCENARIOS } from "@/lib/demo/scenarios";
import { SimulationPanel } from "../SimulationPanel";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
afterEach(() => {
  cleanup();
  push.mockClear();
});

const holding = DOSSIER_CHOICES.find((choice) => choice.id === "holding-invest")!;

// HOLDING-CP-1 garde la gravité « bloquant » : son risque dominant doit s'afficher comme le risque bloquant
// voisin. Charte « instruments » : la gravité est portée par le glyphe dessiné (carré plein = bloquant) et le mot
// du libellé, jamais par une teinte codée en dur.
it("HOLDING : le risque capitaux propres porte le glyphe bloquant, comme la dépréciation de participation", () => {
  render(<SimulationPanel choices={[holding]} />);
  for (const label of ["Capitaux propres sous la moitié du capital — à examiner (bloquant)", "Dépréciation participation (bloquant)"]) {
    const item = screen.getByText(label).closest("li")!;
    const glyph = item.querySelector("svg path");
    expect(glyph?.getAttribute("d")).toBe(SEVERITY_GLYPH.bloquant.path);
    expect(item.getAttribute("style")).toBeNull();
  }
  const neutral = screen.getByText("Hors-bilan non déclaré").closest("li")!;
  expect(neutral.querySelector("svg")).toBeNull();
});

it("Altiverre SAS 2026 ouvre la liste par défaut ; DEMO SA et les scénarios historiques restent proposés", () => {
  expect(DOSSIER_CHOICES[0]).toMatchObject({ id: "altiverre-2026", isDefault: true, anomaliesCount: null });
  expect(DOSSIER_CHOICES.slice(1).map((choice) => choice.id)).toEqual(SCENARIOS.map((scenario) => scenario.id));
  expect(DOSSIER_CHOICES.filter((choice) => choice.isDefault)).toHaveLength(1);

  render(<SimulationPanel choices={DOSSIER_CHOICES} />);
  const rows = screen.getAllByRole("heading", { level: 3 });
  expect(rows[0].textContent).toContain("ALTIVERRE SAS");
  expect(within(rows[0]).getByText("par défaut")).toBeTruthy();
  expect(screen.getByText("constats calculés à l'ouverture")).toBeTruthy();
});

it("chaque choix ouvre son dossier par un contexte explicite, DEMO SA compris", () => {
  render(<SimulationPanel choices={DOSSIER_CHOICES} />);
  fireEvent.click(screen.getByRole("button", { name: /Ouvrir ce dossier/ }));
  expect(push).toHaveBeenLastCalledWith("/dashboard/cloisons?organizationId=demo&dossierId=demo-altiverre-2026");

  const demo = screen.getByRole("heading", { level: 3, name: /DEMO SA/ });
  fireEvent.click(within(demo.closest("li")!).getByRole("button"));
  expect(push).toHaveBeenLastCalledWith("/dashboard/cloisons?organizationId=demo&dossierId=demo-sa-2024");

  const startup = screen.getByRole("heading", { level: 3, name: /STARTUP TECH/ });
  fireEvent.click(within(startup.closest("li")!).getByRole("button"));
  expect(push).toHaveBeenLastCalledWith("/dashboard/cloisons?scenario=startup-tech");
});
