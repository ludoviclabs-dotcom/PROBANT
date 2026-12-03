import { charteFonts } from "./fonts";
import { loadAllCycles } from "@/lib/audit-cycles/loader";
import { decrireReferentiel, REFERENTIEL_VERSION } from "@/lib/referentiel/edition";
import { SYNTHESIS_ENGINE_VERSION } from "@/lib/synthesis/versions";
import paquet from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { decrireVitrine, type PaquetVitrine } from "@/lib/demo/fil-rouge/vitrine";
import { CloisonReplay } from "@/components/landing/CloisonReplay";
import { Deliverables } from "@/components/landing/Deliverables";
import { DemoStrip } from "@/components/landing/DemoStrip";
import { DossierContext } from "@/components/landing/DossierContext";
import { EvidenceChain } from "@/components/landing/EvidenceChain";
import { Hero } from "@/components/landing/Hero";
import { LandingFooter } from "@/components/landing/LandingFooter";
import { LandingHeader } from "@/components/landing/LandingHeader";
import { LayerFrieze } from "@/components/landing/LayerFrieze";
import { NormativeIndex } from "@/components/landing/NormativeIndex";
import { buildNormativeIndex } from "@/components/landing/normative-index";
import s from "@/components/landing/landing.module.css";

/**
 * Landing — refonte « Le grand livre rendu vivant » (ambiance papier de la charte).
 * Le contenu chiffré (versions, nombre de cycles, index normatif) vient du code et des fichiers du dépôt,
 * pas d'un texte figé : le moteur, l'édition du référentiel et les cycles d'audit sont lus à la génération.
 *
 * Cadrage de démonstration : bandeau « Dossier de démonstration, société fictive », puis contexte du dossier
 * Altiverre SAS (01), méthodologie (02 à 05) et livrables (06). Le contexte et les livrables sont projetés depuis
 * le paquet du dossier par `decrireVitrine` ; la page ne calcule rien.
 */
export default async function Home() {
  const cycles = await loadAllCycles();
  const families = buildNormativeIndex(cycles);
  const vitrine = decrireVitrine(paquet as unknown as PaquetVitrine);

  return (
    <div data-ambiance="papier" data-document-surface className={`${charteFonts} ${s.root}`}>
      <DemoStrip dossier={vitrine.dossier} href={vitrine.parcoursHref} />
      <LandingHeader />
      <Hero dossier={vitrine.dossier} />
      <DossierContext vitrine={vitrine} />
      <LayerFrieze />
      <CloisonReplay />
      <EvidenceChain />
      <NormativeIndex families={families} total={cycles.length} />
      <Deliverables vitrine={vitrine} />
      <LandingFooter
        dossier={vitrine.dossier}
        engineVersion={SYNTHESIS_ENGINE_VERSION}
        referentiel={decrireReferentiel(REFERENTIEL_VERSION).libelle}
        cycles={cycles.length}
      />
    </div>
  );
}
