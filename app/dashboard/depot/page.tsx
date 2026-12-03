import { InstrumentPage, PageIntro } from "@/components/charte/InstrumentPage";
import { DepotView } from "@/components/probant/DepotView";
import { CommentaireAltiverre } from "@/components/parcours/CommentaireAltiverre";
import paquet from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { redigerAnalyses } from "@/lib/demo/fil-rouge/analyses";
import type { PaquetParcours } from "@/lib/demo/fil-rouge/parcours";
import { cycleById } from "@/lib/rapprochement/catalog";

export default function DepotPage() {
  // Un commentaire d'auditeur par rapprochement de cycle du dossier Altiverre SAS 2026 ; rendu seulement sur ce dossier.
  const cycles = redigerAnalyses(paquet as unknown as PaquetParcours).ecrans.cycles;
  const commentairesCycles = Object.fromEntries(
    Object.entries(cycles).map(([cycleId, analyse]) => [cycleId, <CommentaireAltiverre key={cycleId} analyse={analyse} portee={`rapprochement ${cycleById(cycleId)?.nom ?? cycleId} · Altiverre SAS 2026`} />]),
  );
  return (
    <InstrumentPage>
      <PageIntro
        index="01"
        title="Dépôt & ingestion"
        lead="Le FEC passe par le moteur d’ingestion d’un dossier persistant autorisé ; balance, liasse et documents de cycle sont lus dans ce navigateur. Chaque résultat reste à qualifier et à revoir."
      />
      <DepotView commentairesCycles={commentairesCycles} />
    </InstrumentPage>
  );
}
