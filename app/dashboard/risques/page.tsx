import { loadAllCycles } from "@/lib/audit-cycles/loader";
import { RiskMappingView } from "@/components/probant/risk/RiskMappingView";
import { CommentaireAltiverre } from "@/components/parcours/CommentaireAltiverre";
import paquet from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { redigerAnalyses } from "@/lib/demo/fil-rouge/analyses";
import type { PaquetParcours } from "@/lib/demo/fil-rouge/parcours";

export const metadata = {
  title: "Cartographie des risques · PROBANT",
};

export default async function RisquesPage() {
  const cycles = await loadAllCycles();
  return (
    <RiskMappingView
      cycles={cycles}
      // Rendu seulement quand le dossier actif est Altiverre SAS 2026 (CommentaireAltiverre).
      commentaire={<CommentaireAltiverre analyse={redigerAnalyses(paquet as unknown as PaquetParcours).ecrans.seuils} portee="seuils du dossier · Altiverre SAS 2026" />}
    />
  );
}
