"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import p from "@/components/charte/page.module.css";
import { SeverityGlyph } from "@/components/charte/SeverityMark";
import type { DossierChoice } from "@/lib/demo/choices";
import { plural } from "@/lib/synthese-view/common";
import x from "./depot.module.css";

/**
 * Risque dominant d'un dossier. Le libellé vient du dossier ; seul un libellé qui se déclare lui-même bloquant
 * porte le glyphe de gravité « bloquant ». Aucune autre gravité n'est attribuée à l'écran : les teintes par libellé
 * qui le faisaient auparavant ne venaient d'aucun constat.
 */
function RiskItem({ label }: { label: string }) {
  const isBloquant = label.toLowerCase().includes("bloquant");
  return (
    <li>
      {isBloquant && <SeverityGlyph severity="bloquant" />}
      <span>{label}</span>
    </li>
  );
}

function ChoiceRow({
  choice,
  onSelect,
  loading,
}: {
  choice: DossierChoice;
  onSelect: (choice: DossierChoice) => void;
  loading: string | null;
}) {
  const titleId = useId();
  const isLoading = loading === choice.id;

  return (
    <li className={x.scenario}>
      <div className={x.scenarioMain}>
        <h3 id={titleId} className={x.scenarioTitle}>
          {choice.label}
          {choice.isDefault && <span className={p.key}>par défaut</span>}
        </h3>
        <p className={x.scenarioMeta}>
          {choice.forme} · {choice.secteur} · exercice {choice.exercice}
        </p>
        <p className={x.scenarioDesc}>{choice.description}</p>
        <ul className={x.risks} aria-label="Risques dominants">
          {choice.risquesDominants.map((r) => (
            <RiskItem key={r} label={r} />
          ))}
        </ul>
      </div>
      <div className={x.scenarioSide}>
        {choice.anomaliesCount === null ? (
          // Le nombre de constats sort du pipeline à l'ouverture : il n'est pas recopié ici.
          <span className={x.countUnit}>constats calculés à l&apos;ouverture</span>
        ) : (
          <span className={x.count}>
            {choice.anomaliesCount}
            <span className={x.countUnit}>{plural(choice.anomaliesCount, "constat")}</span>
          </span>
        )}
        <button
          type="button"
          onClick={() => onSelect(choice)}
          disabled={isLoading}
          aria-describedby={titleId}
          className={choice.isDefault ? p.btnPrimary : p.btnSecondary}
        >
          {isLoading ? "Chargement…" : choice.isDefault ? "Ouvrir ce dossier" : "Charger ce scénario"}
        </button>
      </div>
    </li>
  );
}

export function SimulationPanel({ choices }: { choices: readonly DossierChoice[] }) {
  const router = useRouter();
  const [loading, setLoading] = useState<string | null>(null);

  function handleSelect(choice: DossierChoice) {
    setLoading(choice.id);
    router.push(choice.href);
  }

  return (
    <div>
      <p className={x.text}>
        Altiverre SAS 2026 s&apos;ouvre par défaut : son FEC et ses pièces de cycle passent par le pipeline d&apos;import. DEMO SA et les
        scénarios historiques restent disponibles ; chacun simule un exercice fictif avec des anomalies réalistes. Sélectionnez un dossier
        pour parcourir la revue par cloison — comptes reconstruits, constats annotés, sources normatives et chaîne de preuve.
      </p>
      <ul className={x.scenarios}>
        {choices.map((choice) => (
          <ChoiceRow key={choice.id} choice={choice} onSelect={handleSelect} loading={loading} />
        ))}
      </ul>
    </div>
  );
}
