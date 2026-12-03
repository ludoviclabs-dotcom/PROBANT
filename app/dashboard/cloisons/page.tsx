import { InstrumentPage, PageIntro } from "@/components/charte/InstrumentPage";
import { ActiveCloisons } from "@/components/probant/ActiveCloisons";
import { CloisonsViewLive } from "@/components/probant/CloisonsViewLive";
import { CommentaireAltiverre } from "@/components/parcours/CommentaireAltiverre";
import paquet from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { redigerAnalyses } from "@/lib/demo/fil-rouge/analyses";
import type { PaquetParcours } from "@/lib/demo/fil-rouge/parcours";

export default async function CloisonsPage({
  searchParams,
}: {
  searchParams: Promise<{ scenario?: string; mode?: string }>;
}) {
  const params = await searchParams;
  if (params.mode === "live") {
    return (
      <InstrumentPage>
        <PageIntro
          index="04"
          title="Revue par cloison"
          eyebrowNote="FEC direct"
          lead="Constats issus de l'analyse de votre FEC — groupés par cloison comptable. Les états reconstruits ne sont pas disponibles en mode FEC direct."
        />
        <CloisonsViewLive />
      </InstrumentPage>
    );
  }
  // Le commentaire du contrôle du FEC ne s'affiche que sur le dossier Altiverre SAS 2026 (CommentaireAltiverre).
  const fec = redigerAnalyses(paquet as unknown as PaquetParcours).ecrans.fec;
  return <ActiveCloisons commentaires={{ journaux: <CommentaireAltiverre analyse={fec} portee="contrôle du fichier des écritures · Altiverre SAS 2026" /> }} />;
}
