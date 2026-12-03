import Link from "next/link";
import type { Vitrine } from "@/lib/demo/fil-rouge/vitrine";
import s from "./landing.module.css";

/**
 * 06 · Livrables : ce que la démonstration produit sur le dossier, chaque ligne ouvrant l'écran réel. En dernière
 * ligne, l'import de ses propres fichiers reste proposé, en option secondaire.
 */
export function Deliverables({ vitrine }: { vitrine: Vitrine }) {
  return (
    <section id="livrables" aria-labelledby="livrables-t" className={s.section}>
      <div className={s.sectionHead}>
        <span className={s.sectionNum}>06 · livrables</span>
        <h2 id="livrables-t" className={s.h2}>Livrables de la démonstration</h2>
      </div>
      <p className={s.sectionLead}>
        Ce que la revue produit sur le dossier {vitrine.dossier}. Chaque ligne ouvre l’écran où le livrable se lit.
      </p>
      <ol className={s.deliverables}>
        {vitrine.livrables.map((livrable, i) => (
          <li key={livrable.titre} className={s.deliverable}>
            <span aria-hidden="true" className={s.itemNum}>{String(i + 1).padStart(2, "0")}</span>
            <h3 className={s.deliverableTitle}>{livrable.titre}</h3>
            <p className={s.deliverableText}>{livrable.texte}</p>
            <Link href={livrable.href} className={s.deliverableLink} aria-label={`${livrable.lien} : ${livrable.titre}`}>
              {livrable.lien} →
            </Link>
          </li>
        ))}
      </ol>
      <p className={s.ownData}>
        La démonstration porte sur une société fictive. L’import de vos propres fichiers reste possible, en option :{" "}
        <Link href="/onboarding" className={s.ownDataLink}>
          Tester avec vos données →
        </Link>
      </p>
    </section>
  );
}
