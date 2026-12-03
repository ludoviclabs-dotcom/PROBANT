/**
 * Commentaire d'auditeur en quatre temps (constat, risque, incidence sur les comptes, recommandation) — rendu seul.
 *
 * Les textes arrivent rédigés par `redigerAnalyses` (lib/demo/fil-rouge/analyses.ts), montants lus dans le paquet
 * `dossier-fil-rouge/1`. Aucun calcul ici, aucun état : utilisable côté serveur comme côté client.
 */
import type { Analyse } from "@/lib/demo/fil-rouge/analyses";
import x from "./commentaire.module.css";

const TEMPS: { cle: keyof Analyse; libelle: string }[] = [
  { cle: "constat", libelle: "Constat" },
  { cle: "risque", libelle: "Risque" },
  { cle: "incidence", libelle: "Incidence sur les comptes" },
  { cle: "recommandation", libelle: "Recommandation" },
];

function Temps({ analyse }: { analyse: Analyse }) {
  return (
    <dl className={x.temps}>
      {TEMPS.map((t) => (
        <div key={t.cle} data-temps={t.cle}>
          <dt>{t.libelle}</dt>
          <dd>{analyse[t.cle]}</dd>
        </div>
      ))}
    </dl>
  );
}

export function CommentaireAuditeur({ analyse, portee }: { analyse: Analyse; /** Ce que le commentaire couvre, affiché en sous-titre. */ portee: string }) {
  return (
    <section className={x.commentaire} aria-label={`Commentaire d'auditeur : ${portee}`} data-commentaire-auditeur="">
      <p className={x.tete}>
        <span className={x.titre}>Commentaire d&apos;auditeur</span>
        <span className={x.portee}>{portee}</span>
      </p>
      <Temps analyse={analyse} />
    </section>
  );
}

/** Variante repliée, pour une ligne de point du parcours : déplier le commentaire à la demande. */
export function CommentaireAuditeurReplie({ analyse, portee }: { analyse: Analyse; portee: string }) {
  return (
    <details className={x.replie} data-commentaire-auditeur="">
      <summary aria-label={`Commentaire d'auditeur : ${portee}`}>Commentaire d&apos;auditeur</summary>
      <Temps analyse={analyse} />
    </details>
  );
}
