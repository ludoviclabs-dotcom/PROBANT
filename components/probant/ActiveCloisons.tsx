"use client";

import { useMemo, type ReactNode } from "react";
import { useActiveDossierSnapshot } from "@/lib/dossier/client";
import { sirenRenseigne } from "@/lib/dossier/siren";
import { projectSnapshotExposure } from "@/lib/synthesis/exposure";
import { CloisonsWorkspace } from "./CloisonsWorkspace";

/** `commentaires` : contenu ajouté sous le corps d'un silo ouvert, par identifiant de silo (fourni par la page). */
export function ActiveCloisons({ commentaires }: { commentaires?: Partial<Record<string, ReactNode>> } = {}) {
  const snapshot = useActiveDossierSnapshot();
  const activeDossier = snapshot.dossier;
  // Identité et origine du dossier actif, comme le bandeau du tableau de bord.
  const meta = {
    label: activeDossier.societe.raisonSociale,
    exercice: activeDossier.societe.exercice,
    referentiel: activeDossier.referentielVersion,
    siren: sirenRenseigne(activeDossier.societe.siren),
    sourceKind: snapshot.sourceKind,
  };
  // Même projection des effets que la Synthèse et la cartographie des risques (C05).
  const exposure = useMemo(() => projectSnapshotExposure(snapshot).exposure, [snapshot]);

  return (
    <CloisonsWorkspace
      silos={activeDossier.silos}
      meta={meta}
      scenario={snapshot.calculationContext.scenarioMeta ?? null}
      exposure={exposure}
      horsCloison={activeDossier.admissibilite.length}
      commentaires={commentaires}
    />
  );
}
