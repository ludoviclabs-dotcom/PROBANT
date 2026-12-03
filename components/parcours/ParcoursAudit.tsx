/**
 * Parcours d'audit du dossier Altiverre SAS 2026 — rendu seul.
 *
 * Toutes les valeurs arrivent projetées et formatées par `projeterParcours`
 * (lib/demo/fil-rouge/parcours.ts), lues dans le paquet `dossier-fil-rouge/1`.
 * Aucun calcul ici ; aucun état : les détails se déplient avec <details>.
 * Les commentaires d'auditeur arrivent rédigés par `redigerAnalyses` (lib/demo/fil-rouge/analyses.ts).
 */
import Link from "next/link";
import { SectionHead } from "@/components/charte/InstrumentPage";
import p from "@/components/charte/page.module.css";
import { FINVAL_PARCOURS_URL } from "@/lib/config/finval";
import type { Analyses } from "@/lib/demo/fil-rouge/analyses";
import type { Parcours, PointProjete, Renvoi } from "@/lib/demo/fil-rouge/parcours";
import { CommentaireAuditeur, CommentaireAuditeurReplie } from "./CommentaireAuditeur";
import x from "./parcours.module.css";

const ETAPES = [
  { id: "etape-1", titre: "Comptes présentés" },
  { id: "etape-2", titre: "Contrôles et anomalies A1 à A17" },
  { id: "etape-3", titre: "Écritures d'ajustement" },
  { id: "etape-4", titre: "Comptes audités et synthèse de simulation" },
] as const;

const MOTEUR: Record<Renvoi["moteur"], string> = {
  rapprochement: "Cycle",
  fec: "Contrôle FEC",
  seuils: "Seuils",
  impot: "Impôt",
};

const NATURE: Record<PointProjete["nature"], string> = {
  moteur: "Moteur",
  jugement: "Point de jugement",
  revue: "Revue documentaire",
};

function Renvois({ renvois }: { renvois: Renvoi[] }) {
  if (!renvois.length) return null;
  return (
    <ul className={x.renvois} aria-label="Où le moteur le trouve">
      {renvois.map((r) => (
        <li key={r.href}>
          <span className={p.key}>{MOTEUR[r.moteur]}</span>
          <Link href={r.href} className={x.lien}>
            {r.libelle}
          </Link>
          <span className={p.soft}> · {r.lecture}</span>
        </li>
      ))}
    </ul>
  );
}

function Registre({ caption, children, head }: { caption: string; head: React.ReactNode; children: React.ReactNode }) {
  return (
    <div role="region" aria-label={caption} tabIndex={0} className={`${p.scrollX} ${x.registre}`}>
      <table className={p.register}>
        <caption className={x.caption}>{caption}</caption>
        <thead>{head}</thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}

export function ParcoursAudit({ parcours, analyses }: { parcours: Parcours; analyses: Analyses }) {
  const { etape1, etape2, etape3, etape4 } = parcours;
  const analyseDuPoint = new Map(analyses.points.map((a) => [a.id, a]));
  return (
    <div className={x.parcours}>
      <p className={x.provenance}>
        <span className={p.key}>{parcours.societe}</span> {parcours.avertissement} Montants lus dans le paquet de comptes
        audités <span className={p.mono}>dossier-fil-rouge/1</span>, empreinte{" "}
        <span className={`${p.mono} ${x.empreinte}`}>{parcours.empreinte.valeur.slice(0, 19)}…</span>
        {parcours.empreinte.verifiee === true ? " vérifiée à l'affichage." : parcours.empreinte.verifiee === false ? " NON CONFORME au contenu lu." : "."}
      </p>

      <nav aria-label="Étapes du parcours" className={x.etapes}>
        <ol>
          {ETAPES.map((e, i) => (
            <li key={e.id}>
              <a href={`#${e.id}`} className={x.etape}>
                <span className={x.etapeIndex}>{String(i + 1).padStart(2, "0")}</span>
                <span>{e.titre}</span>
              </a>
            </li>
          ))}
        </ol>
      </nav>

      {/* ── 01 Comptes présentés ── */}
      <section id="etape-1" aria-labelledby="etape-1-titre" className={`${p.section} ${x.section}`}>
        <SectionHead id="etape-1-titre" numeral="01" title="Comptes présentés" note={`FEC ${etape1.fec.etat}`} />
        <p className={x.texte}>
          Le fichier des écritures <span className={p.mono}>{etape1.fec.nom}</span> porte {etape1.fec.ecritures} écritures et{" "}
          {etape1.fec.lignes} lignes. Il est lu par le pipeline d&apos;import réel : {etape1.fec.admissible ? "fichier admissible" : "fichier non admissible"}.
        </p>
        <Registre caption="Comptes présentés 2026" head={<tr><th scope="col">Poste</th><th scope="col" className={p.num}>Présenté</th></tr>}>
          {etape1.comptes.map((c) => (
            <tr key={c.id}>
              <th scope="row">{c.libelle}</th>
              <td className={`${p.num} ${p.mono}`}>{c.montant}</td>
            </tr>
          ))}
        </Registre>
        <ul className={x.observations} aria-label="Observations des règles du FEC">
          {etape1.fec.observations.map((o) => (
            <li key={o.regle} data-indicateur-brut={o.indicateurBrut ? "" : undefined}>
              <span className={p.mono}>{o.regle}</span> · {o.titre} <span className={p.soft}>({o.gravite})</span>
              {o.indicateurBrut && (
                <span className={x.nuance}> — indicateur brut du fichier, calculé sur les débits de bilan : ce n&apos;est pas un seuil.</span>
              )}
            </li>
          ))}
        </ul>
        <Renvois renvois={etape1.renvois} />
        <CommentaireAuditeur analyse={analyses.etapes["etape-1"]} portee="étape 1 · comptes présentés" />
      </section>

      {/* ── 02 Contrôles et anomalies ── */}
      <section id="etape-2" aria-labelledby="etape-2-titre" className={`${p.section} ${x.section}`}>
        <SectionHead
          id="etape-2-titre"
          numeral="02"
          title="Contrôles et anomalies A1 à A17"
          note={`${etape2.compte.moteur} trouvés par le moteur · ${etape2.compte.jugement} de jugement · ${etape2.compte.revue} en revue documentaire`}
        />
        <ol className={x.points}>
          {etape2.points.map((pt) => (
            <li key={pt.id} id={`point-${pt.id}`} className={x.point} data-nature={pt.nature}>
              <p className={x.pointTete}>
                <span className={x.pointId}>{pt.id}</span>
                <span>{pt.cycle}</span>
                <span className={p.key}>{NATURE[pt.nature]}</span>
                <span className={p.soft}>{pt.sort}</span>
                <span className={`${p.mono} ${x.pointEffet}`}>effet sur le résultat {pt.effet}</span>
              </p>
              <p className={x.texte}>{pt.constat}</p>
              <p className={`${x.provenanceLigne} ${p.soft}`}>{pt.provenance}</p>
              <Renvois renvois={pt.renvois} />
              <p className={`${p.faint} ${x.pieces}`}>Pièces : {pt.pieces.join(" · ")}</p>
              {analyseDuPoint.has(pt.id) && <CommentaireAuditeurReplie analyse={analyseDuPoint.get(pt.id)!} portee={pt.id} />}
            </li>
          ))}
        </ol>
        <CommentaireAuditeur analyse={analyses.etapes["etape-2"]} portee="étape 2 · contrôles et anomalies" />
      </section>

      {/* ── 03 Écritures d'ajustement ── */}
      <section id="etape-3" aria-labelledby="etape-3-titre" className={`${p.section} ${x.section}`}>
        <SectionHead id="etape-3-titre" numeral="03" title="Écritures d'ajustement" note={`${etape3.groupes.reduce((n, g) => n + g.ecritures.length, 0)} écritures, journal OD au 31/12/2026`} />
        <ol className={x.groupes}>
          {etape3.groupes.map((g) => (
            <li key={g.point} className={x.groupe}>
              <details>
                <summary className={x.groupeTete}>
                  <span className={x.pointId}>{g.titre}</span>
                  <span className={`${p.mono} ${x.pointEffet}`}>effet {g.effet}</span>
                  {g.concordeAvecPoint === true && <span className={p.soft}>· concorde avec le point</span>}
                  {g.concordeAvecPoint === false && <span className={x.alerte}>· ne concorde pas avec le point</span>}
                </summary>
                {g.ecritures.map((e) => (
                  <Registre
                    key={e.piece}
                    caption={`${e.piece} — ${e.libelle}`}
                    head={<tr><th scope="col">Compte</th><th scope="col" className={p.num}>Débit</th><th scope="col" className={p.num}>Crédit</th></tr>}
                  >
                    {e.lignes.map((l, i) => (
                      <tr key={`${l.compte}-${i}`}>
                        <th scope="row" className={p.mono}>{l.compte}{l.aux ? ` · ${l.aux}` : ""}</th>
                        <td className={`${p.num} ${p.mono}`}>{l.debit}</td>
                        <td className={`${p.num} ${p.mono}`}>{l.credit}</td>
                      </tr>
                    ))}
                    <tr className={x.total}>
                      <th scope="row">Total {e.equilibree ? "· équilibrée" : "· déséquilibrée"}</th>
                      <td className={`${p.num} ${p.mono}`}>{e.totalDebit}</td>
                      <td className={`${p.num} ${p.mono}`}>{e.totalCredit}</td>
                    </tr>
                  </Registre>
                ))}
              </details>
            </li>
          ))}
        </ol>
        <div className={x.deuxColonnes}>
          <div>
            <h3 className={x.sousTitre}>Anomalies laissées non corrigées</h3>
            <ul className={x.liste}>
              {etape3.nonCorriges.map((a) => (
                <li key={a.id}><span className={x.pointId}>{a.id}</span> <span className={p.mono}>{a.montant}</span> <span className={p.soft}>— {a.constat}</span></li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className={x.sousTitre}>Engagements hors bilan, sans écriture : état de l&apos;annexe selon chaque constat</h3>
            <ul className={x.liste}>
              {etape3.engagements.map((e) => (
                <li key={e.point}><span className={x.pointId}>{e.point}</span> <span className={p.mono}>{e.montant}</span> <span className={p.soft}>— {e.libelle}.</span> {e.constat}</li>
              ))}
            </ul>
          </div>
        </div>
        <CommentaireAuditeur analyse={analyses.etapes["etape-3"]} portee="étape 3 · écritures d'ajustement" />
      </section>

      {/* ── 04 Comptes audités et synthèse de simulation ── */}
      <section id="etape-4" aria-labelledby="etape-4-titre" className={`${p.section} ${x.section}`}>
        <SectionHead id="etape-4-titre" numeral="04" title="Comptes audités et synthèse de simulation" note="simulation sur une société fictive" />
        {/* Sous 600 px, chaque ligne s'empile (poste, puis trois montants étiquetés) : rôles explicites pour garder la lecture en tableau. */}
        <div role="region" aria-label="Comptes présentés et comptes audités 2026" tabIndex={0} className={`${p.scrollX} ${x.registre}`}>
          <table role="table" className={`${p.register} ${x.empile}`}>
            <caption className={x.caption}>Comptes présentés et comptes audités 2026</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">Poste</th>
                <th role="columnheader" scope="col" className={p.num}>Présenté</th>
                <th role="columnheader" scope="col" className={p.num}>Audité</th>
                <th role="columnheader" scope="col" className={p.num}>Variation</th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {etape4.comptes.map((c) => (
                <tr key={c.id} role="row" data-variation={c.variationBrute === 0 ? "nulle" : undefined}>
                  <th role="rowheader" scope="row">{c.libelle}</th>
                  <td role="cell" data-label="Présenté" className={`${p.num} ${p.mono}`}>{c.presente}</td>
                  <td role="cell" data-label="Audité" className={`${p.num} ${p.mono}`}>{c.audite}</td>
                  <td role="cell" data-label="Variation" className={`${p.num} ${p.mono}`}>{c.variation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Registre caption={`Du résultat présenté au résultat audité (écart de bouclage ${etape4.bouclage.ecart})`} head={<tr><th scope="col">Étape</th><th scope="col" className={p.num}>Montant</th></tr>}>
          {etape4.passage.map((l, i) => (
            <tr key={`${l.libelle}-${i}`} className={i === 0 || i === etape4.passage.length - 1 ? x.total : undefined}>
              <th scope="row">{l.libelle}</th>
              <td className={`${p.num} ${p.mono}`}>{l.montant}</td>
            </tr>
          ))}
        </Registre>
        <div className={x.deuxColonnes}>
          <div>
            <h3 className={x.sousTitre}>Anomalies non corrigées et seuils du dossier</h3>
            <dl className={x.seuils}>
              <div><dt>Cumul non corrigé</dt><dd className={p.mono}>{etape4.simulation.cumulNonCorriges}</dd></div>
              {etape4.simulation.seuils.map((s) => (
                <div key={s.libelle}><dt>{s.libelle}</dt><dd className={p.mono}>{s.montant}</dd></div>
              ))}
            </dl>
            <p className={`${p.faint} ${x.pieces}`}>Base des seuils : {etape4.simulation.base}.</p>
            <ul className={x.liste}>
              {etape4.simulation.lecture.map((l) => <li key={l}>{l}</li>)}
            </ul>
            <p role="note" className={x.nuance} data-indicateur-brut="">{etape4.simulation.indicateurBrut}</p>
          </div>
          <div>
            <h3 className={x.sousTitre}>Impôt sur les sociétés</h3>
            <p className={x.texte}>
              Écart entre la charge comptabilisée et l&apos;impôt liquidé par le moteur : <span className={p.mono}>{etape4.impot.ecart}</span>,
              écart non expliqué : <span className={p.mono}>{etape4.impot.nonExplique}</span>.
            </p>
            <ul className={x.liste}>
              {etape4.impot.explication.map((e) => (
                <li key={e.reference}>{e.libelle} <span className={p.soft}>({e.reference})</span> <span className={p.mono}>{e.montant}</span></li>
              ))}
            </ul>
            <p className={x.renvoiSeul}>
              <span className={p.key}>Impôt</span>{" "}
              <Link href={etape4.impot.href} className={x.lien}>Cockpit Fiscalité — moteur d&apos;IS sur la liasse</Link>
            </p>
          </div>
        </div>
        <CommentaireAuditeur analyse={analyses.etapes["etape-4"]} portee="étape 4 · comptes audités et synthèse" />
        {/* Passerelle vers la valorisation : la dette nette ajustée que le paquet transmet à FinVal Studio. */}
        <div className={x.passerelle} data-testid="parcours-dette-nette-ajustee">
          <h3 className={x.sousTitre}>Passerelle vers la valorisation : dette nette ajustée</h3>
          <p className={x.texte}>
            Le paquet transmet à FinVal Studio une dette nette ajustée de <span className={p.mono}>{etape4.detteNette.ajustee}</span> :
            la dette nette du bilan audité, complétée par les dettes que l&apos;audit a mises au jour. C&apos;est elle qui fait passer
            de la valeur d&apos;entreprise à la valeur des titres.
          </p>
          <Registre caption={`De la dette nette du bilan à la dette nette ajustée (écart de bouclage ${etape4.detteNette.bouclage.ecart})`} head={<tr><th scope="col">Poste</th><th scope="col" className={p.num}>Montant</th></tr>}>
            {etape4.detteNette.lignes.map((l) => (
              <tr key={l.libelle} className={l.total ? x.total : undefined}>
                <th scope="row">
                  {l.libelle}
                  {l.point ? <> <a href={`#point-${l.point}`} className={x.lien}>{l.point}</a></> : null}
                </th>
                <td className={`${p.num} ${p.mono}`}>{l.montant}</td>
              </tr>
            ))}
          </Registre>
        </div>
      </section>

      {/* ── Suite : la valorisation, sur le site FinVal Studio (adresse dans lib/config/finval.ts) ── */}
      <nav aria-label="Suite du parcours" className={x.suite} data-testid="parcours-suite-finval">
        <p className={x.texte}>
          FinVal Studio reprend ces comptes audités pour valoriser Altiverre SAS, des hypothèses à la fourchette de valeur.
        </p>
        <p className={x.renvoiSeul}>
          <span className={p.key}>Valorisation</span>{" "}
          <a href={FINVAL_PARCOURS_URL} target="_blank" rel="noopener noreferrer" className={x.lien}>
            Suite : la valorisation dans FinVal Studio
            <span aria-hidden="true"> ↗</span>
            <span className={x.horsEcran}> (site FinVal Studio, nouvel onglet)</span>
          </a>
          <span className={p.soft} aria-hidden="true"> · site FinVal Studio, nouvel onglet</span>
        </p>
      </nav>
    </div>
  );
}
