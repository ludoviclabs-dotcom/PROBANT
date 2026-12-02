/**
 * Écart d'impôt sur les sociétés expliqué — dossier Altiverre SAS 2026.
 *
 * Rendu seul : les lignes, montants formatés et statuts viennent de
 * `projeterEcartImpot` (lib/tax/demo/altiverre.ts), qui lit le rapprochement du
 * moteur d'IS et les montants comptabilisés. Aucun calcul ici.
 */
import p from "@/components/charte/page.module.css";
import { SectionHead } from "@/components/charte/InstrumentPage";
import type { EcartImpotProjection } from "@/lib/tax/demo/altiverre";
import x from "./fiscalite.module.css";

function EcartTable({ projection, captionId }: { projection: EcartImpotProjection; captionId: string }) {
  return (
    <div role="region" aria-labelledby={captionId} tabIndex={0} className={p.scrollX}>
      <table className={`${p.register} ${x.ecartTable}`}>
        <caption id={captionId} className={x.ecartCaption}>
          {projection.titre}
        </caption>
        <thead>
          <tr>
            <th scope="col">Poste</th>
            <th scope="col">Référence</th>
            <th scope="col" className={p.num}>
              Montant
            </th>
          </tr>
        </thead>
        <tbody>
          {projection.lignes.map((ligne) => (
            <tr key={ligne.id} data-nature={ligne.nature}>
              <th scope="row">{ligne.libelle}</th>
              <td className={p.soft}>{ligne.reference ?? "—"}</td>
              <td className={`${p.num} ${p.mono}`}>{ligne.montant}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function TaxDifferenceExplained({
  audite,
  presente,
}: {
  audite: EcartImpotProjection;
  presente: EcartImpotProjection;
}) {
  return (
    <section aria-labelledby="ecart-impot-title" className={`${p.section} ${x.ecart}`}>
      <SectionHead
        id="ecart-impot-title"
        title={`Écart d'impôt sur les sociétés : ${audite.ecart}, expliqué`}
        note={audite.entierementExplique ? "aucun écart non expliqué" : `écart non expliqué : ${audite.ecartNonExplique}`}
      />
      <p className={x.ecartLead}>
        Le moteur liquide l&apos;impôt au taux normal ; la contribution sociale et les réductions d&apos;impôt sont hors de son
        périmètre. L&apos;écart avec la charge comptabilisée est donc attendu : il est expliqué par les deux montants que la société a
        comptabilisés, repris des comptes sans recalcul.
      </p>
      <EcartTable projection={audite} captionId="ecart-impot-audite" />
      <details className={x.ecartDetails}>
        <summary>Même rapprochement sur les comptes présentés ({presente.ecart})</summary>
        <EcartTable projection={presente} captionId="ecart-impot-presente" />
      </details>
      <p className={`${p.faint} ${x.ecartMethod}`}>Moteur : {audite.moteur}.</p>
    </section>
  );
}
