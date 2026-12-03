/**
 * /dashboard/parcours — parcours démonstratif d'audit du dossier Altiverre SAS 2026.
 *
 * Server component : le paquet de comptes audités `dossier-fil-rouge/1` est lu tel
 * qu'il est versionné, son empreinte est recalculée, puis `projeterParcours` le
 * projette en quatre étapes ; `redigerAnalyses` rédige le commentaire d'auditeur de chaque étape et de chaque
 * point. Le rendu ne calcule rien.
 */
import { InstrumentPage, PageIntro } from "@/components/charte/InstrumentPage";
import { ParcoursAudit } from "@/components/parcours/ParcoursAudit";
import paquet from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { empreinteDe } from "@/lib/demo/fil-rouge/paquet";
import { redigerAnalyses } from "@/lib/demo/fil-rouge/analyses";
import { projeterParcours, type PaquetParcours } from "@/lib/demo/fil-rouge/parcours";

export const metadata = {
  title: "Parcours d'audit — Altiverre SAS 2026 · PROBANT",
};

export default function ParcoursPage() {
  const parcours = projeterParcours(paquet as unknown as PaquetParcours, empreinteDe(paquet as Record<string, unknown>));
  const analyses = redigerAnalyses(paquet as unknown as PaquetParcours);
  return (
    <InstrumentPage>
      <PageIntro
        index="09"
        title="Parcours d'audit"
        eyebrowNote="démonstration"
        lead="Altiverre SAS 2026, société fictive : des comptes présentés aux comptes audités, en quatre étapes. Chaque point renvoie à l'écran où le moteur le trouve."
      />
      <ParcoursAudit parcours={parcours} analyses={analyses} />
    </InstrumentPage>
  );
}
