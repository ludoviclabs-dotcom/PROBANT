import { DossierContextAnchor } from "@/components/probant/DossierContextLink";
import { OnboardingCta } from "@/components/probant/OnboardingCta";
/**
 * /dashboard/fiscalite — cockpit fiscalité (TAX-08), charte « instruments ».
 *
 * Server component : par défaut, le moteur d'IS réel (TAX-05) et le planner
 * TAX-04 lisent la liasse du dossier Altiverre SAS 2026 ; un lien qui désigne
 * DEMO SA, un scénario ou un dossier de session garde le dossier fiscal
 * synthétique (TAX-05/06/07). Les datasets sont pré-construits côté serveur
 * pour chaque périmètre d'impôt. Le client ne fait que sélectionner un paquet
 * et rendre — aucun calcul métier dans React.
 *
 * Filtres portés par l'URL : `?impot=corporate_income_tax|vat|cfe` et
 * `?statut=<outcome>` (Next 15 : `searchParams` asynchrone).
 */
import { InstrumentPage, PageIntro } from "@/components/charte/InstrumentPage";
import p from "@/components/charte/page.module.css";
import { TaxCockpitWorkspace } from "@/components/tax-cockpit/TaxCockpitWorkspace";
import x from "@/components/tax-cockpit/fiscalite.module.css";
import {
  buildTaxCockpitDatasets,
  TAX_COCKPIT_SCOPES,
  type TaxCockpitDatasets,
  type TaxCockpitScope,
} from "@/lib/tax/cockpit";
import { getDemoTaxCockpitSource } from "@/lib/tax/demo";
import { getAltiverreTaxCockpit } from "@/lib/tax/demo/altiverre";
import { ALTIVERRE_DOSSIER_ID } from "@/lib/demo/fil-rouge/identite";
import { TaxDifferenceExplained } from "@/components/tax-cockpit/TaxDifferenceExplained";
import { CommentaireAuditeur } from "@/components/parcours/CommentaireAuditeur";
import paquetAltiverre from "@/data/demo/altiverre-2026/paquet-comptes-audites.json";
import { redigerAnalyses } from "@/lib/demo/fil-rouge/analyses";
import type { PaquetParcours } from "@/lib/demo/fil-rouge/parcours";

export const metadata = {
  title: "Fiscalité — contrôles & réconciliations · PROBANT",
};

function parseScope(value: string | undefined): TaxCockpitScope {
  return (TAX_COCKPIT_SCOPES as readonly string[]).includes(value ?? "")
    ? (value as TaxCockpitScope)
    : "all";
}

interface FiscaliteParams {
  impot?: string;
  statut?: string;
  scenario?: string;
  dossierId?: string;
  dossier?: string;
}

/**
 * Le cockpit lit le dossier par défaut Altiverre SAS 2026, sauf lorsque le lien désigne explicitement un autre
 * dossier (DEMO SA, scénario, dossier de session) : il garde alors le jeu fiscal synthétique, signalé comme tel.
 */
function readsAltiverre(params: FiscaliteParams): boolean {
  if (params.scenario) return false;
  const dossierId = params.dossierId ?? params.dossier;
  return !dossierId || dossierId === ALTIVERRE_DOSSIER_ID;
}

export default async function FiscalitePage({
  searchParams,
}: {
  searchParams: Promise<FiscaliteParams>;
}) {
  const params = await searchParams;
  const altiverre = readsAltiverre(params) ? getAltiverreTaxCockpit() : null;
  // Commentaire d'auditeur sur l'écart d'impôt, rédigé à partir du paquet du dossier (montants lus, jamais écrits).
  const commentaireImpot = altiverre ? redigerAnalyses(paquetAltiverre as unknown as PaquetParcours).ecrans.impot : null;
  const source = altiverre?.source ?? getDemoTaxCockpitSource();
  const bundles = Object.fromEntries(
    TAX_COCKPIT_SCOPES.map((scope) => [scope, buildTaxCockpitDatasets(source, scope)]),
  ) as Record<TaxCockpitScope, TaxCockpitDatasets>;

  return (
    <InstrumentPage>
      <PageIntro
        index="05"
        title="Fiscalité"
        lead="Contrôles et réconciliations IS, TVA, CFE."
        aside={<OnboardingCta className={`${p.btnSecondary} ${x.introCta}`} />}
      />
      {/* Le cockpit reste une surface de démonstration ; les feuilles TVA d'un dossier réel vivent dans les procédures de mission (Mission 13). */}
      <nav aria-label="Feuilles de travail fiscales" className={x.synthetic}>
        {altiverre ? (
          <>
            <span className={p.key}>Dossier Altiverre SAS 2026</span>
            <span className={p.soft}>
              Société fictive. Le moteur d&apos;IS réel lit la liasse 2026, établie sur les comptes audités ; le FEC du
              dossier porte les comptes présentés. Aucune déclaration de TVA ni aucun avis de CFE au dossier : ces volets
              restent non disponibles.
            </span>
          </>
        ) : (
          <>
            <span className={p.key}>Dossier synthétique</span>
            <span className={p.soft}>
              Cockpit de démonstration : il lit un jeu fiscal synthétique (exercice {source.fiscalYear}), distinct du
              dossier affiché dans le ruban.
            </span>
          </>
        )}
        <span className={x.syntheticLinks}>
          Dossier réel en recette :{" "}
          <DossierContextAnchor href="/fiscal">feuilles de travail TVA par période</DossierContextAnchor> ·{" "}
          <DossierContextAnchor href="/fiscal/synthese">Synthèse fiscale</DossierContextAnchor>
        </span>
      </nav>
      <TaxCockpitWorkspace
        bundles={bundles}
        initialScope={parseScope(params.impot)}
        initialOutcome={params.statut ?? "tous"}
        evidenceSource={source}
        afterCalculation={
          altiverre ? (
            <>
              <TaxDifferenceExplained audite={altiverre.ecartAudite} presente={altiverre.ecartPresente} />
              {commentaireImpot && <CommentaireAuditeur analyse={commentaireImpot} portee="impôt sur les sociétés · Altiverre SAS 2026" />}
            </>
          ) : undefined
        }
      />
    </InstrumentPage>
  );
}
