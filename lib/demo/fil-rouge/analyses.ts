/**
 * Analyses métier pré-rédigées du dossier Altiverre SAS 2026 : un commentaire d'auditeur en quatre temps
 * (constat, risque, incidence sur les comptes, recommandation) pour chaque étape du parcours, chaque point
 * A1 à A17, et les écrans où le moteur réel travaille (rapprochements de cycle, contrôle du FEC, seuils, impôt).
 *
 * Rédaction pure à partir du paquet `dossier-fil-rouge/1` :
 * - chaque montant cité est lu dans le paquet, jamais écrit ici ; aucun montant n'est dérivé (aucune somme ni
 *   différence citée) : un test refuse tout montant absent du paquet ;
 * - le constat d'un point est celui du paquet, repris tel quel ;
 * - les comparaisons aux seuils (au-dessus, en dessous) sont faites ici, sur les montants du paquet ; le rendu
 *   React n'en fait aucune ;
 * - A17 est présenté comme un point de jugement, la « matérialité indicative » de R-IN-002 comme un indicateur
 *   brut du fichier, jamais comme un seuil.
 *
 * Société fictive : ces commentaires illustrent un raisonnement d'audit, ils ne constituent aucune opinion.
 */
import { cycleById } from "@/lib/rapprochement/catalog";
import { CYCLE_DU_CATALOGUE } from "./identite";
import {
  POINT_DE_JUGEMENT,
  REGLE_INDICATEUR_BRUT,
  SCHEMA_ATTENDU,
  eur,
  eurSigne,
  projeterParcours,
  type PaquetParcours,
} from "./parcours";

/** Commentaire d'auditeur, toujours en quatre temps. */
export interface Analyse {
  constat: string;
  risque: string;
  incidence: string;
  recommandation: string;
}
export interface AnalysePoint extends Analyse {
  id: string;
  /** Point de jugement : aucune règle ne le détecte (A17). */
  jugement: boolean;
}
export type EtapeId = "etape-1" | "etape-2" | "etape-3" | "etape-4";
export type CleCycle = PaquetParcours["controlesProbant"]["rapprochements"][number]["cycle"];
export interface Analyses {
  etapes: Record<EtapeId, Analyse>;
  points: AnalysePoint[];
  ecrans: {
    /** Par identifiant de cycle du catalogue (celui de `/dashboard/depot?cycle=`). */
    cycles: Record<string, Analyse>;
    fec: Analyse;
    seuils: Analyse;
    impot: Analyse;
  };
}

type Point = PaquetParcours["pointsAudit"][number];
type Rapprochement = PaquetParcours["controlesProbant"]["rapprochements"][number];

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const pluriel = (n: number, mot: string) => `${nombre.format(n)} ${mot}${n > 1 ? "s" : ""}`;
const liste = (items: readonly string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} et ${items[items.length - 1]}`;
const minuscule = (texte: string) => `${texte.charAt(0).toLowerCase()}${texte.slice(1)}`;

/* ── Risques et recommandations par cycle de rapprochement ──────────────── */

const RISQUES_CYCLE: Record<CleCycle, { risque: string; recommandation: string }> = {
  clients: {
    risque: "Existence et évaluation des créances : une créance sans contrepartie ou non dépréciée surévalue l'actif et le résultat.",
    recommandation: "Compléter la concordance des soldes par la revue de la balance âgée, des procédures collectives et du lettrage des encaissements de fin d'exercice.",
  },
  fournisseurs: {
    risque: "Exhaustivité des dettes : une facture absente des livres échappe à toute comparaison de soldes.",
    recommandation: "Compléter la concordance des soldes par une recherche de passifs non enregistrés sur les factures reçues après la clôture.",
  },
  stocks: {
    risque: "Existence, évaluation et séparation des exercices : un stock sorti pour une vente facturée d'avance, ou insuffisamment déprécié, fausse l'actif et la marge.",
    recommandation: "Rapprocher l'inventaire physique des sorties facturées en fin d'exercice et revoir la dépréciation des articles à rotation lente.",
  },
  immobilisations: {
    risque: "Évaluation et présentation des immobilisations : date de mise en service, plan d'amortissement, classement des cessions.",
    recommandation: "Contrôler la date de mise en service et le prorata de chaque acquisition ; documenter le classement des cessions, qui relève du jugement.",
  },
  tresorerie: {
    risque: "Exhaustivité et séparation des exercices des flux de trésorerie.",
    recommandation: "Établir le rapprochement bancaire au jour de la clôture et lettrer les encaissements des derniers jours.",
  },
  paie: {
    risque: "Exhaustivité des charges de personnel et des provisions associées : la concordance des soldes ne valide pas le calcul des provisions.",
    recommandation: "Recalculer la provision pour congés payés à partir des droits acquis au livre de paie.",
  },
  capitaux: {
    risque: "Conformité des mouvements de capitaux propres aux décisions de l'associé unique.",
    recommandation: "Conserver la décision et le tableau de variation au dossier.",
  },
  fiscal: {
    risque: "Concordance de la TVA déclarée et comptabilisée : un écart non justifié signalerait une erreur de déclaration.",
    recommandation: "Conserver l'état de rapprochement de la TVA déclarée et comptabilisée, avec la justification de chaque écart.",
  },
};

/* ── Rédaction ───────────────────────────────────────────────────────────── */

export function redigerAnalyses(paquet: PaquetParcours): Analyses {
  if (paquet.schema !== SCHEMA_ATTENDU) throw new Error(`Paquet ${paquet.schema} : les analyses lisent le schéma ${SCHEMA_ATTENDU}.`);
  const parcours = projeterParcours(paquet);
  const { presente, audite } = paquet.exercices["2026"];
  const s = paquet.seuils;
  const pc = paquet.controlesProbant;

  const point = (id: string): Point => {
    const p = paquet.pointsAudit.find((x) => x.id === id);
    if (!p) throw new Error(`Point ${id} absent du paquet.`);
    return p;
  };
  const rapprochement = (cle: CleCycle): Rapprochement => {
    const r = pc.rapprochements.find((x) => x.cycle === cle);
    if (!r) throw new Error(`Rapprochement ${cle} absent du paquet.`);
    return r;
  };
  const nomCycle = (cle: CleCycle) => cycleById(CYCLE_DU_CATALOGUE[cle])?.nom ?? cle;
  const lectureEcart = (r: Rapprochement) =>
    r.ecart === 0 ? "aucun écart" : `un écart de ${eur(Math.abs(r.ecart))} (${pluriel(r.groupesEnEcart, "groupe")} en écart)`;
  /** « présente un écart de … » ou « ne présente aucun écart ». */
  const presenteEcart = (r: Rapprochement) => (r.ecart === 0 ? "ne présente aucun écart" : `présente ${lectureEcart(r)}`);
  const engagement = (id: string) => {
    const e = paquet.engagementsHorsBilan.find((x) => x.point === id);
    if (!e) throw new Error(`Engagement du point ${id} absent du paquet.`);
    return e;
  };

  /** Situe un montant par rapport aux seuils du dossier, seuls seuils d'audit. */
  const situer = (montant: number) =>
    `${montant > s.remontee ? "au-dessus" : "en dessous"} du seuil de remontée (${eur(s.remontee)}) et ${montant < s.signification ? "sous le" : "au niveau ou au-dessus du"} seuil de signification (${eur(s.signification)})`;

  /** Incidence commune selon le sort du point, complétée par la rédaction propre au point. */
  const incidence = (p: Point, suite: string) => {
    const tete = p.sort === "corrige"
      ? `Corrigé par écriture d'ajustement : ${eurSigne(p.effetResultat)} sur le résultat.`
      : p.sort === "non_corrige"
        ? `Non corrigé : l'anomalie de ${eur(Math.abs(p.effetResultat))} reste dans les comptes, ${situer(Math.abs(p.effetResultat))}.`
        : "Sans effet sur le résultat net.";
    return `${tete} ${suite}`.trim();
  };

  /* Points A1 à A17 : risque, incidence propre, recommandation. Le constat est celui du paquet. */
  const REDACTIONS: Record<string, (p: Point) => Omit<Analyse, "constat">> = {
    A1: (p) => ({
      risque: "Séparation des exercices : chiffre d'affaires et marge surévalués, stock sous-évalué (réalité des ventes, rattachement à la période).",
      incidence: incidence(p, `Les ventes sont annulées et le stock sorti réintégré. Le rapprochement des stocks, qui cite ce point, ${presenteEcart(rapprochement("stocks"))}.`),
      recommandation: "Rattacher la facturation à la livraison effective : rapprocher les bons de livraison des derniers et des premiers jours d'exercice des factures émises avant la clôture.",
    }),
    A2: (p) => ({
      risque: "Exhaustivité des passifs : un litige probable non provisionné surévalue le résultat et les capitaux propres.",
      incidence: incidence(p, "Une provision pour risques est constituée à hauteur de l'estimation de l'avocat."),
      recommandation: "Recenser les litiges à la clôture par une demande d'information aux avocats et documenter l'estimation retenue.",
    }),
    A3: (p) => ({
      risque: "Évaluation des créances : une créance sur un client en procédure collective, non dépréciée, surévalue l'actif et le résultat.",
      incidence: incidence(p, "La dépréciation porte sur la base hors taxes de la créance."),
      recommandation: "Croiser la balance âgée avec les procédures collectives connues à la clôture et déprécier sur la base hors taxes.",
    }),
    A4: (p) => ({
      risque: "Évaluation des stocks : une dépréciation insuffisante des articles à rotation lente surévalue l'actif et le résultat.",
      incidence: incidence(p, "L'écart reste porté à la synthèse des anomalies non corrigées."),
      recommandation: "Demander la correction à la direction ; à défaut, l'inscrire à la synthèse des anomalies non corrigées et documenter l'appréciation de leur cumul au regard du seuil de signification.",
    }),
    A5: (p) => ({
      risque: "Rattachement des charges à l'exercice : une prime couvrant en partie l'exercice suivant sous-évalue le résultat.",
      incidence: incidence(p, "La part de la prime relative à l'exercice suivant est portée en charges constatées d'avance."),
      recommandation: "Revoir à la clôture les contrats à échéance annuelle qui chevauchent deux exercices.",
    }),
    A6: (p) => ({
      risque: "Évaluation des immobilisations : un amortissement calculé sans prorata temporis surévalue la dotation.",
      incidence: incidence(p, `La dotation est ramenée au prorata de la durée d'utilisation depuis la mise en service. Le rapprochement des immobilisations, qui cite ce point, ${presenteEcart(rapprochement("immobilisations"))}.`),
      recommandation: "Paramétrer dans le tableau des immobilisations la date de mise en service de chaque acquisition et contrôler le prorata de la première dotation.",
    }),
    A7: (p) => ({
      risque: "Exhaustivité des dettes : des factures non parvenues non comptabilisées sous-évaluent les charges.",
      incidence: incidence(p, `Des charges à payer sont comptabilisées. Le rapprochement des fournisseurs ${presenteEcart(rapprochement("fournisseurs"))} : il compare des soldes déjà enregistrés et ne peut pas révéler une facture absente des livres.`),
      recommandation: "Mener une recherche de passifs non enregistrés sur les factures reçues après la clôture.",
    }),
    A8: (p) => ({
      risque: "Présentation et exhaustivité de la trésorerie : un encaissement non enregistré laisse la créance au bilan et sous-évalue la banque.",
      incidence: incidence(p, `Reclassement entre créances clients et trésorerie. Le rapprochement de la trésorerie ${presenteEcart(rapprochement("tresorerie"))}.`),
      recommandation: "Établir le rapprochement bancaire au jour de la clôture et lettrer les encaissements des derniers jours.",
    }),
    A9: (p) => ({
      risque: "Concordance de la TVA déclarée et comptabilisée : un écart non justifié signalerait une erreur de déclaration.",
      incidence: incidence(p, `L'écart relevé par le rapprochement fiscal, ${eur(Math.abs(rapprochement("fiscal").ecart))}, est justifié par les prestations de pose non encaissées citées au constat.`),
      recommandation: "Conserver l'état de rapprochement de la TVA collectée déclarée et comptabilisée, avec la justification de chaque écart.",
    }),
    A10: (p) => ({
      risque: "Information de l'annexe : un engagement de crédit-bail omis prive le lecteur des comptes d'un engagement significatif.",
      incidence: incidence(p, `Aucune écriture : l'annexe doit mentionner les ${eur(engagement(p.id).montant)} de redevances restantes.`),
      recommandation: "Compléter l'annexe des engagements de crédit-bail.",
    }),
    A11: (p) => ({
      risque: "Information et permanence des méthodes : des engagements de retraite non provisionnés doivent être décrits en annexe, selon une méthode appliquée de façon constante.",
      incidence: incidence(p, `Aucune écriture : les ${eur(engagement(p.id).montant)} d'engagements figurent en annexe, comme le relève le constat.`),
      recommandation: "Vérifier les hypothèses de l'évaluation actuarielle et la constance de la méthode d'un exercice à l'autre.",
    }),
    A12: (p) => ({
      risque: "Sortie du bilan des créances cédées : une cession mal qualifiée maintiendrait ou retirerait à tort des créances.",
      incidence: incidence(p, `Aucune écriture : la cession sans recours de ${eur(engagement(p.id).montant)} de créances est confirmée par le factor ; l'information reste due en annexe.`),
      recommandation: "Rapprocher le relevé du factor du compte de créances cédées et des retenues de garantie.",
    }),
    A13: (p) => ({
      risque: "Conformité des mouvements de capitaux propres aux décisions de l'associé unique.",
      incidence: incidence(p, "Le tableau de variation concorde avec la décision."),
      recommandation: "Aucune action ; conserver la décision et le tableau de variation au dossier.",
    }),
    A14: (p) => ({
      risque: "Exhaustivité des charges de personnel : une provision pour congés payés sous-évaluée surévalue le résultat.",
      incidence: incidence(p, `Le rapprochement de la paie, qui cite ce point, ${presenteEcart(rapprochement("paie"))} : la sous-évaluation tient au calcul de la provision, pas à la concordance des soldes.`),
      recommandation: "Recalculer la provision à partir des droits acquis au livre de paie ; à défaut de correction, l'inscrire à la synthèse des anomalies non corrigées.",
    }),
    A15: (p) => ({
      risque: "Intégrité du fichier : des écritures manuelles tardives sur comptes de résultat sont un terrain d'ajustement de fin d'exercice.",
      incidence: incidence(p, `Le contrôle oriente les tests d'écritures. La « matérialité indicative » de ${REGLE_INDICATEUR_BRUT} est un indicateur brut du fichier, pas un seuil.`),
      recommandation: "Sélectionner les écritures manuelles tardives relevées pour un test sur pièces.",
    }),
    A16: (p) => ({
      risque: "Parties liées : un loyer versé à une société de la famille du dirigeant, éloigné de la valeur de marché, peut constituer une convention conclue par personne interposée avec le dirigeant ; non tracée, elle échappe à l'information de l'associé unique et de l'annexe.",
      incidence: incidence(p, "Aucune écriture : l'enjeu est l'information de l'associé et de l'annexe."),
      recommandation: "Société à associé unique (décision citée en A13) : aucune approbation sur rapport n'est prévue, la convention est seulement mentionnée au registre des décisions (Code de commerce, art. L. 227-10, dernier alinéa). Qualifier le lien avec la SCI, vérifier cette mention au registre et documenter l'écart avec la valeur de marché estimée.",
    }),
    A17: (p) => ({
      risque: "Présentation du compte de résultat : une cession classée en exceptionnel sous-évalue le résultat d'exploitation et fausse la lecture de la performance.",
      incidence: incidence(p, `Reclassement du résultat exceptionnel vers l'exploitation : prix de cession ${eur(presente.compteDeResultat.prix_exc)} et valeur nette comptable ${eur(presente.compteDeResultat.vnc_exc)}. Point de jugement : aucune règle ne le détecte ; le rapprochement des immobilisations le cite, mais il compare des soldes.`),
      recommandation: "Documenter l'analyse du classement au regard du règlement cité au constat et la faire valider par le signataire.",
    }),
  };

  const inconnus = Object.keys(REDACTIONS).filter((id) => !paquet.pointsAudit.some((p) => p.id === id));
  if (inconnus.length) throw new Error(`Analyses rédigées pour des points absents du paquet : ${inconnus.join(", ")}.`);
  const points: AnalysePoint[] = paquet.pointsAudit.map((p) => {
    const rediger = REDACTIONS[p.id];
    if (!rediger) throw new Error(`Point ${p.id} sans analyse rédigée.`);
    return { id: p.id, jugement: p.id === POINT_DE_JUGEMENT, constat: p.constat, ...rediger(p) };
  });

  /* Anomalies non corrigées : lues dans le paquet, situées une à une puis ensemble par rapport aux seuils ; le cumul n'est pas cité. */
  const nonCorriges = paquet.anomaliesNonCorrigees;
  const cumulSous = nonCorriges.reduce((t, a) => t + a.montant, 0) < s.signification;
  const lectureNonCorriges = nonCorriges.length === 0
    ? "Aucune anomalie non corrigée."
    : `${liste(nonCorriges.map((a) => `${a.id} (${eur(a.montant)})`))} ${nonCorriges.length > 1 ? "restent non corrigées" : "reste non corrigée"} ; ${nonCorriges.every((a) => a.montant > s.remontee) ? `${nonCorriges.length > 1 ? "chacune dépasse" : "elle dépasse"} le seuil de remontée` : "elles se situent de part et d'autre du seuil de remontée"} (${eur(s.remontee)}) et leur cumul reste ${cumulSous ? "sous le" : "au niveau ou au-dessus du"} seuil de signification (${eur(s.signification)}).`;

  /* FEC : observations du moteur, hors indicateur brut. */
  const fec = pc.fichierDesEcritures;
  const observations = fec.observations.filter((o) => o.regle !== REGLE_INDICATEUR_BRUT);
  const lectureObservations = observations.length === 0
    ? "aucune"
    : observations.map((o) => `${o.regle} (${o.gravite}${o.lignes ? `, ${pluriel(o.lignes, "ligne")}` : ""}) : ${minuscule(o.titre)}`).join(" ; ");
  const indicateurBrut = `La « matérialité indicative » de ${REGLE_INDICATEUR_BRUT} est un indicateur brut du fichier, calculé sur les débits de bilan : ce n'est pas un seuil d'audit.`;

  /* Impôt : écart expliqué ligne à ligne, tel que le moteur le porte. */
  const ia = pc.impot.audite;
  const explication = ia.explication
    .map((e, i) => `${i === 0 ? "" : e.montant < 0 ? " moins " : " plus "}${minuscule(e.libelle)} (${eur(Math.abs(e.montant))}, ${e.reference})`)
    .join("");

  /* Écrans de cycle : un commentaire par rapprochement du paquet. */
  const cycles: Record<string, Analyse> = {};
  for (const r of pc.rapprochements) {
    const cites = r.points.map(point);
    const effet = (p: Point) => p.id === POINT_DE_JUGEMENT
      ? "point de jugement sans effet sur le résultat net"
      : p.effetResultat === 0
        ? "sans effet sur le résultat"
        : `${eurSigne(p.effetResultat)} sur le résultat (${p.sort === "non_corrige" ? "non corrigé" : "corrigé"})`;
    cycles[CYCLE_DU_CATALOGUE[r.cycle]] = {
      constat: `Rapprochement ${nomCycle(r.cycle)} exécuté par le moteur sur les pièces du dossier : ${lectureEcart(r)}${cites.length ? ` ; ${cites.length > 1 ? "points cités" : "point cité"} : ${liste(cites.map((p) => p.id))}` : ""}. ${r.ecart === 0 ? "L'absence d'écart ne démontre pas l'exhaustivité." : "Chaque écart reste à justifier par les pièces."}`,
      risque: RISQUES_CYCLE[r.cycle].risque,
      incidence: cites.length === 0
        ? "Aucun point d'audit n'est rattaché à ce rapprochement : pas d'incidence relevée sur les comptes."
        : `${cites.map((p) => `${p.id} : ${effet(p)}`).join(" ; ")}.`,
      recommandation: RISQUES_CYCLE[r.cycle].recommandation,
    };
  }

  const compte = parcours.etape2.compte;
  const corriges = paquet.pointsAudit.filter((p) => p.sort === "corrige").length;
  const toutesEquilibrees = parcours.etape3.groupes.every((g) => g.ecritures.every((e) => e.equilibree));
  const toutesConcordent = parcours.etape3.groupes.every((g) => g.concordeAvecPoint !== false);

  return {
    etapes: {
      "etape-1": {
        constat: `Le fichier des écritures des comptes présentés est ${fec.admissible ? "admissible" : "non admissible"} : ${pluriel(fec.lignesLues, "ligne")} lues, ${fec.erreursDeLecture === 0 ? "aucune erreur de lecture" : `${pluriel(fec.erreursDeLecture, "erreur")} de lecture`}. Résultat net présenté : ${eur(presente.compteDeResultat.rn)}.`,
        risque: `Les comptes présentés peuvent contenir des anomalies que la lecture du fichier ne révèle pas. ${indicateurBrut}`,
        incidence: `Aucune à ce stade. Les seuils du dossier sont fixés sur le ${s.base} (${eur(s.baseMontant)}) : signification ${eur(s.signification)}.`,
        recommandation: "Fixer les seuils sur la base du dossier avant les contrôles, puis orienter les tests vers les écritures manuelles tardives relevées par le moteur.",
      },
      "etape-2": {
        constat: `${pluriel(paquet.pointsAudit.length, "point")} d'audit : ${compte.moteur} trouvés ou étayés par le moteur, ${compte.jugement} de jugement (${POINT_DE_JUGEMENT}), ${compte.revue} en revue documentaire.`,
        risque: "Les points de revue documentaire et de jugement ne sont détectés par aucune règle : ils reposent sur les pièces et sur l'appréciation de l'auditeur.",
        incidence: `${pluriel(corriges, "point")} corrigés par écriture, ${pluriel(nonCorriges.length, "anomalie")} laissées non corrigées (${liste(nonCorriges.map((a) => a.id))}), les autres sans effet sur le résultat.`,
        recommandation: "Pour chaque point, conserver la pièce citée et la conclusion ; présenter le point de jugement avec son analyse, jamais comme un résultat du moteur.",
      },
      "etape-3": {
        constat: `${pluriel(paquet.journalAjustement.length, "écriture")} d'ajustement, ${toutesEquilibrees ? "toutes équilibrées" : "dont certaines déséquilibrées"}, ${toutesConcordent ? "chacune concordante avec l'effet déclaré de son point" : "dont certaines discordantes avec leur point"}.`,
        risque: "Une écriture qui ne concorde pas avec son point, ou un recalcul oublié (participation, forfait social, impôt), fausserait le passage aux comptes audités.",
        incidence: `Le résultat net passe de ${eur(presente.compteDeResultat.rn)} présenté à ${eur(audite.compteDeResultat.rn)} audité. ${lectureNonCorriges}`,
        recommandation: "Faire valider le journal d'ajustement par la direction avant son intégration, et porter en annexe les engagements hors bilan selon chaque constat.",
      },
      "etape-4": {
        constat: `Comptes audités : résultat net ${eur(audite.compteDeResultat.rn)}, capitaux propres ${eur(audite.totaux.equity)}, total du bilan ${eur(audite.totaux.actif)}.`,
        risque: `Des anomalies non corrigées, prises ensemble, peuvent devenir significatives. ${indicateurBrut}`,
        incidence: `${lectureNonCorriges} Impôt : écart de ${eur(ia.ecart)} entre la charge comptabilisée et l'impôt liquidé, ${ia.ecartNonExplique === 0 ? "entièrement expliqué" : `dont ${eur(ia.ecartNonExplique)} non expliqués`}.`,
        recommandation: "Communiquer la synthèse des anomalies non corrigées à la direction et documenter l'appréciation de leur cumul. Simulation sur une société fictive : aucune opinion n'est générée.",
      },
    },
    points,
    ecrans: {
      cycles,
      fec: {
        constat: `Fichier ${paquet.fichierDesEcritures.nom} (${paquet.fichierDesEcritures.etat}) : ${pluriel(fec.lignesLues, "ligne")} lues, ${fec.admissible ? "fichier admissible" : "fichier non admissible"}. Observations : ${lectureObservations}.`,
        risque: `Les écritures manuelles tardives sur comptes de résultat sont un terrain d'ajustement de fin d'exercice. ${indicateurBrut}`,
        incidence: "Aucune sur les comptes : le contrôle du fichier oriente les tests d'écritures, il ne corrige rien.",
        recommandation: "Sélectionner les écritures manuelles tardives relevées pour un test sur pièces et vérifier la séparation des exercices des produits ; lire les seuils sur la Cartographie des risques, pas sur l'indicateur brut.",
      },
      seuils: {
        constat: `Seuils du dossier fixés sur le ${s.base} (${eur(s.baseMontant)}) : signification ${eur(s.signification)}, planification ${eur(s.planification)}, remontée ${eur(s.remontee)}.`,
        risque: `${indicateurBrut} Le prendre pour un seuil fausserait l'appréciation des anomalies.`,
        incidence: lectureNonCorriges,
        recommandation: "Apprécier les anomalies relevées au regard des seuils du dossier seulement, et documenter le choix de la base.",
      },
      impot: {
        constat: `Sur les comptes audités, le moteur liquide ${eur(ia.impotLiquide)} d'impôt sur les sociétés pour une charge comptabilisée de ${eur(ia.chargeComptabilisee)} : écart de ${eur(ia.ecart)}.`,
        risque: "Le moteur liquide l'impôt au taux normal ; la contribution sociale et les réductions d'impôt sont hors de son périmètre. Un écart non expliqué signalerait une erreur de charge d'impôt.",
        incidence: `${ia.ecartNonExplique === 0 ? "Écart entièrement expliqué" : "Écart en partie expliqué"} : ${explication}. Écart non expliqué : ${eur(ia.ecartNonExplique)}.`,
        recommandation: "Contrôler l'assiette de la contribution sociale et le justificatif du don ; les intégrer au moteur demanderait d'enregistrer ces textes au référentiel.",
      },
    },
  };
}
