/**
 * Choix du sélecteur de dossiers de démonstration : Altiverre SAS 2026 (par
 * défaut, construit par le pipeline d'import), puis DEMO SA et les scénarios
 * historiques, inchangés. Chaque choix ouvre son dossier par un contexte
 * explicite, jamais par le dossier « courant » de la session.
 */
import { ALTIVERRE_CHOICE, ALTIVERRE_CONTEXT } from "./fil-rouge/identite";
import { DEMO_DOSSIER } from "./dataset";
import { SCENARIOS } from "./scenarios";

export interface DossierChoice {
  id: string;
  label: string;
  secteur: string;
  forme: string;
  exercice: string;
  description: string;
  risquesDominants: readonly string[];
  /** Constats connus sans construire le dossier ; `null` quand ils sortent du pipeline à l'ouverture. */
  anomaliesCount: number | null;
  href: string;
  isDefault: boolean;
}

const contextHref = (organizationId: string, dossierId: string) =>
  `/dashboard/cloisons?${new URLSearchParams({ organizationId, dossierId })}`;

export const DOSSIER_CHOICES: readonly DossierChoice[] = [
  {
    ...ALTIVERRE_CHOICE,
    anomaliesCount: null,
    href: contextHref(ALTIVERRE_CONTEXT.organizationId, ALTIVERRE_CONTEXT.dossierId),
    isDefault: true,
  },
  ...SCENARIOS.map((scenario) => ({
    id: scenario.id,
    label: scenario.label,
    secteur: scenario.secteur,
    forme: scenario.forme,
    exercice: scenario.exercice,
    description: scenario.description,
    risquesDominants: scenario.risquesDominants,
    anomaliesCount: scenario.anomaliesCount,
    // DEMO SA n'est plus le dossier par défaut : son lien le nomme explicitement.
    href: scenario.id === "demo-sa" ? contextHref("demo", DEMO_DOSSIER.id) : `/dashboard/cloisons?scenario=${scenario.id}`,
    isDefault: false,
  })),
];
