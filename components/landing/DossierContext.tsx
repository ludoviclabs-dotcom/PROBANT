import type { Vitrine } from "@/lib/demo/fil-rouge/vitrine";
import s from "./landing.module.css";

/**
 * 01 · Contexte du dossier : qui est la société de la démonstration et sur quoi porte la revue. Une liste de
 * faits à filets continus, sans carte ; chaque valeur est lue dans le paquet du dossier (lib/demo/fil-rouge/vitrine).
 */
export function DossierContext({ vitrine }: { vitrine: Vitrine }) {
  return (
    <section id="contexte" aria-labelledby="contexte-t" className={`${s.section} ${s.sectionFirst}`}>
      <div className={s.sectionHead}>
        <span className={s.sectionNum}>01 · contexte</span>
        <h2 id="contexte-t" className={s.h2}>Contexte du dossier</h2>
      </div>
      <p className={s.sectionLead}>{vitrine.chapeau}</p>
      <dl className={s.facts}>
        {vitrine.faits.map((fait) => (
          <div key={fait.libelle} className={s.fact}>
            <dt className={s.factLabel}>{fait.libelle}</dt>
            <dd className={s.factValue}>{fait.valeur}</dd>
            <dd className={s.factNote}>{fait.note}</dd>
          </div>
        ))}
      </dl>
      <p className={s.simulation}>{vitrine.avertissement}</p>
    </section>
  );
}
