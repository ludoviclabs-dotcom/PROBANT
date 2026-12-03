/**
 * Parcours démonstratif d'audit du dossier Altiverre SAS 2026, en quatre étapes :
 * comptes présentés → contrôles et anomalies A1 à A17 → écritures d'ajustement →
 * comptes audités et synthèse de simulation.
 *
 * Projection pure du paquet `dossier-fil-rouge/1` : chaque montant affiché est lu
 * dans le paquet ou en dérive par une somme ou une différence de montants du
 * paquet. Aucun chiffre n'est écrit ici. Chaque point renvoie à l'écran où le
 * moteur réel le trouve (contrôle du FEC, rapprochement de cycle, seuils, impôt),
 * avec le contexte du dossier Altiverre pour que l'écran l'ouvre quel que soit le
 * dossier de la session.
 *
 * Qualifications de présentation, reprises de la documentation du dossier
 * (lib/demo/fil-rouge/README.md, « Limites ») :
 * - A17 (reclassement de la plus-value de cession) n'est détecté par aucune règle :
 *   c'est un point de jugement ;
 * - la « matérialité indicative » de R-IN-002 est un indicateur brut du fichier,
 *   pas un seuil : seuls les seuils du paquet sont des seuils d'audit.
 */
import { cycleById } from "@/lib/rapprochement/catalog";
import { ALTIVERRE_CONTEXT, CYCLE_DU_CATALOGUE } from "./identite";

export const SCHEMA_ATTENDU = "dossier-fil-rouge/1";
/** Point de jugement : aucune règle ne le détecte (README du dossier, « Limites »). */
export const POINT_DE_JUGEMENT = "A17";
/** Règle dont la « matérialité indicative » est un indicateur brut, pas un seuil. */
export const REGLE_INDICATEUR_BRUT = "R-IN-002";

/* ── Forme du paquet lue par le parcours ─────────────────────────────────── */

interface Ligne { compte: string; aux?: string; debit: number; credit: number }
interface Ecriture { point: string; journal: string; date: string; piece: string; libelle: string; lignes: Ligne[] }
interface Point { id: string; cycle: string; constat: string; effetResultat: number; sort: string; pieces: string[] }
interface Comptes {
  compteDeResultat: Record<string, number>;
  bilan: Record<string, number>;
  totaux: Record<string, number>;
}
interface Impot {
  impotLiquide: number; chargeComptabilisee: number; ecart: number; ecartNonExplique: number;
  explication: { libelle: string; reference: string; montant: number }[];
}
export interface PaquetParcours {
  schema: string;
  societe: { denomination: string; siren: string; formeJuridique: string; fictive: boolean };
  avertissement: string;
  exercices: { "2026": { presente: Comptes; audite: Comptes } };
  seuils: { base: string; baseMontant: number; signification: number; planification: number; remontee: number };
  pointsAudit: Point[];
  journalAjustement: Ecriture[];
  anomaliesNonCorrigees: { id: string; montant: number }[];
  engagementsHorsBilan: { libelle: string; montant: number; point: string }[];
  passageValorisation: {
    detteNetteAjustee: { detteBrute: number; tresorerie: number; detteNette: number; ajustements: { libelle: string; montant: number; point: string }[]; detteNetteAjustee: number };
  };
  fichierDesEcritures: { nom: string; etat: string; ecritures: number; lignes: number; empreinte: string };
  controlesProbant: {
    fichierDesEcritures: { lignesLues: number; erreursDeLecture: number; admissible: boolean; observations: { regle: string; gravite: string; titre: string; lignes: number }[] };
    rapprochements: { cycle: keyof typeof CYCLE_DU_CATALOGUE; ecart: number; groupesEnEcart: number; points: string[] }[];
    impot: { presente: Impot; audite: Impot };
  };
  empreinte: string;
}

/* ── Formats ─────────────────────────────────────────────────────────────── */

const nombre = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
export const eur = (v: number) => `${nombre.format(v)} €`;
/** Montant signé : signe plus, ou moins typographique, devant le montant absolu ; zéro sans signe. */
export const eurSigne = (v: number) => (v === 0 ? eur(0) : `${v > 0 ? "+" : "−"} ${eur(Math.abs(v))}`);

/* ── Écrans où le moteur réel trouve un point ────────────────────────────── */

const contexte = new URLSearchParams({ organizationId: ALTIVERRE_CONTEXT.organizationId, dossierId: ALTIVERRE_CONTEXT.dossierId }).toString();
/** Lien vers un écran, ouvert sur le dossier Altiverre. */
export function ecran(route: string, ancre?: string): string {
  return `${route}${route.includes("?") ? "&" : "?"}${contexte}${ancre ? `#${ancre}` : ""}`;
}

export interface Renvoi {
  /** Nature de la source : moteur de rapprochement, contrôle du FEC, seuils, impôt. */
  moteur: "rapprochement" | "fec" | "seuils" | "impot";
  libelle: string;
  lecture: string;
  href: string;
}

const SORTS: Record<string, string> = {
  corrige: "Corrigé",
  non_corrige: "Non corrigé",
  reclassement: "Reclassement",
  justifie: "Justifié",
  information: "Information en annexe",
  aucun_ecart: "Sans écart",
  observation: "Observation",
};

function renvoiRapprochement(r: PaquetParcours["controlesProbant"]["rapprochements"][number]): Renvoi {
  const cycle = cycleById(CYCLE_DU_CATALOGUE[r.cycle]);
  const nom = cycle?.nom ?? r.cycle;
  return {
    moteur: "rapprochement",
    libelle: `Rapprochement ${nom}`,
    lecture: r.ecart === 0
      ? "écart 0 €, aucun groupe en écart"
      : `écart ${eurSigne(r.ecart)}, ${r.groupesEnEcart} groupe${r.groupesEnEcart > 1 ? "s" : ""} en écart`,
    // Le dépôt par cycle affiche le résultat complet de la comparaison enregistrée (groupes, sources, lignes).
    href: ecran(`/dashboard/depot?cycle=${encodeURIComponent(CYCLE_DU_CATALOGUE[r.cycle])}`),
  };
}

/* ── Projection ──────────────────────────────────────────────────────────── */

export interface LigneComptes { id: string; libelle: string; presente: string; audite: string; variation: string; variationBrute: number }
export interface PointProjete {
  id: string;
  cycle: string;
  constat: string;
  effet: string;
  effetBrut: number;
  sort: string;
  pieces: string[];
  nature: "moteur" | "jugement" | "revue";
  /** Phrase qui dit d'où vient le point, sans conclure. */
  provenance: string;
  renvois: Renvoi[];
}
export interface EcritureProjetee {
  piece: string;
  libelle: string;
  lignes: { compte: string; aux: string | null; debit: string; credit: string }[];
  totalDebit: string;
  totalCredit: string;
  equilibree: boolean;
  effetResultat: string;
  effetResultatBrut: number;
}
export interface GroupeEcritures { point: string; titre: string; ecritures: EcritureProjetee[]; effet: string; effetBrut: number; concordeAvecPoint: boolean | null }

export interface Parcours {
  societe: string;
  avertissement: string;
  empreinte: { valeur: string; verifiee: boolean | null };
  etape1: {
    fec: { nom: string; etat: string; ecritures: string; lignes: string; empreinte: string; admissible: boolean; observations: { regle: string; titre: string; gravite: string; indicateurBrut: boolean }[] };
    comptes: { id: string; libelle: string; montant: string }[];
    renvois: Renvoi[];
  };
  etape2: { points: PointProjete[]; compte: { moteur: number; jugement: number; revue: number } };
  etape3: { groupes: GroupeEcritures[]; nonCorriges: { id: string; constat: string; montant: string }[]; engagements: { point: string; libelle: string; montant: string; constat: string }[] };
  etape4: {
    comptes: LigneComptes[];
    passage: { libelle: string; montant: string }[];
    bouclage: { ecart: string; ecartBrut: number };
    simulation: {
      cumulNonCorriges: string;
      cumulBrut: number;
      seuils: { libelle: string; montant: string; montantBrut: number }[];
      base: string;
      lecture: string[];
      indicateurBrut: string;
    };
    impot: { ecart: string; explication: { libelle: string; reference: string; montant: string }[]; nonExplique: string; href: string };
    /** Passerelle vers la valorisation : de la dette nette du bilan audité à la dette nette ajustée, telle que le paquet la transmet. */
    detteNette: {
      lignes: { libelle: string; point: string | null; montant: string; total: boolean }[];
      ajustee: string;
      ajusteeBrut: number;
      bouclage: { ecart: string; ecartBrut: number };
    };
  };
}

/** Effet d'une écriture sur le résultat : crédits moins débits des comptes de charges et de produits (classes 6 et 7). */
export function effetSurResultat(lignes: readonly Ligne[]): number {
  return lignes.filter((l) => /^[67]/u.test(l.compte)).reduce((s, l) => s + l.credit - l.debit, 0);
}

const LIGNES_COMPTES: { id: string; libelle: string; lire: (c: Comptes) => number }[] = [
  { id: "ca", libelle: "Chiffre d'affaires", lire: (c) => c.compteDeResultat.ca },
  { id: "re", libelle: "Résultat d'exploitation", lire: (c) => c.compteDeResultat.re },
  { id: "res_exc", libelle: "Résultat exceptionnel", lire: (c) => c.compteDeResultat.res_exc },
  { id: "participation", libelle: "Participation des salariés", lire: (c) => c.compteDeResultat.participation },
  { id: "is_charge", libelle: "Impôt sur les sociétés", lire: (c) => c.compteDeResultat.is_charge },
  { id: "rn", libelle: "Résultat net", lire: (c) => c.compteDeResultat.rn },
  { id: "provisions", libelle: "Provisions pour risques", lire: (c) => c.totaux.provisions },
  { id: "equity", libelle: "Capitaux propres", lire: (c) => c.totaux.equity },
  { id: "actif", libelle: "Total du bilan", lire: (c) => c.totaux.actif },
];

export function projeterParcours(paquet: PaquetParcours, empreinteCalculee?: string): Parcours {
  if (paquet.schema !== SCHEMA_ATTENDU) throw new Error(`Paquet ${paquet.schema} : le parcours lit le schéma ${SCHEMA_ATTENDU}.`);
  const { presente, audite } = paquet.exercices["2026"];
  const pc = paquet.controlesProbant;

  /* Étape 1 — comptes présentés, tels que le FEC les porte. */
  const pointFec = paquet.pointsAudit.find((p) => p.cycle === "Fichier des écritures");
  const renvoiFec: Renvoi = {
    moteur: "fec",
    libelle: "Contrôles du fichier des écritures",
    lecture: `${nombre.format(pc.fichierDesEcritures.lignesLues)} lignes lues, ${pc.fichierDesEcritures.admissible ? "fichier admissible" : "fichier non admissible"}, ${pc.fichierDesEcritures.observations.length} observation${pc.fichierDesEcritures.observations.length > 1 ? "s" : ""}`,
    href: ecran("/dashboard/cloisons", "silo-journaux"),
  };
  const etape1: Parcours["etape1"] = {
    fec: {
      nom: paquet.fichierDesEcritures.nom,
      etat: paquet.fichierDesEcritures.etat,
      ecritures: nombre.format(paquet.fichierDesEcritures.ecritures),
      lignes: nombre.format(paquet.fichierDesEcritures.lignes),
      empreinte: paquet.fichierDesEcritures.empreinte,
      admissible: pc.fichierDesEcritures.admissible,
      observations: pc.fichierDesEcritures.observations.map((o) => ({ regle: o.regle, titre: o.titre, gravite: o.gravite, indicateurBrut: o.regle === REGLE_INDICATEUR_BRUT })),
    },
    comptes: LIGNES_COMPTES.map((l) => ({ id: l.id, libelle: l.libelle, montant: eur(l.lire(presente)) })),
    renvois: [renvoiFec, { moteur: "seuils", libelle: "Seuils d'audit du dossier", lecture: `signification ${eur(paquet.seuils.signification)}`, href: ecran("/dashboard/risques") }],
  };

  /* Étape 2 — contrôles et anomalies : chaque point et l'écran où le moteur le trouve. */
  const points: PointProjete[] = paquet.pointsAudit.map((p) => {
    const rapprochements = pc.rapprochements.filter((r) => r.points.includes(p.id)).map(renvoiRapprochement);
    const renvois = [...rapprochements, ...(p.id === pointFec?.id ? [renvoiFec] : [])];
    const nature: PointProjete["nature"] = p.id === POINT_DE_JUGEMENT ? "jugement" : renvois.length ? "moteur" : "revue";
    const provenance = nature === "jugement"
      ? "Point de jugement : aucune règle ne le détecte. Le rapprochement des immobilisations le cite parmi ses points, mais il compare des soldes ; le classement de la cession relève d'une appréciation documentée."
      : nature === "moteur"
        ? "Trouvé ou étayé par le moteur réel sur ce dossier."
        : "Revue documentaire : aucun moteur de PROBANT ne le détecte sur ce dossier ; il repose sur les pièces citées.";
    return {
      id: p.id, cycle: p.cycle, constat: p.constat,
      effet: eurSigne(p.effetResultat), effetBrut: p.effetResultat,
      sort: SORTS[p.sort] ?? p.sort, pieces: p.pieces, nature, provenance,
      renvois: nature === "jugement" ? rapprochements : renvois,
    };
  });

  /* Étape 3 — écritures d'ajustement, regroupées par point ; recalculs à part. */
  const parPoint = new Map<string, Ecriture[]>();
  for (const e of paquet.journalAjustement) parPoint.set(e.point, [...(parPoint.get(e.point) ?? []), e]);
  const groupes: GroupeEcritures[] = [...parPoint].map(([point, ecritures]) => {
    const projetees = ecritures.map((e): EcritureProjetee => {
      const debit = e.lignes.reduce((s, l) => s + l.debit, 0);
      const credit = e.lignes.reduce((s, l) => s + l.credit, 0);
      const effet = effetSurResultat(e.lignes);
      return {
        piece: e.piece, libelle: e.libelle,
        lignes: e.lignes.map((l) => ({ compte: l.compte, aux: l.aux ?? null, debit: l.debit ? eur(l.debit) : "", credit: l.credit ? eur(l.credit) : "" })),
        totalDebit: eur(debit), totalCredit: eur(credit), equilibree: debit === credit,
        effetResultat: eurSigne(effet), effetResultatBrut: effet,
      };
    });
    const effetBrut = projetees.reduce((s, e) => s + e.effetResultatBrut, 0);
    const declare = paquet.pointsAudit.find((p) => p.id === point);
    return {
      point,
      titre: declare ? `${declare.id} · ${declare.cycle}` : "Recalculs après ajustements",
      ecritures: projetees,
      effet: eurSigne(effetBrut), effetBrut,
      concordeAvecPoint: declare ? declare.effetResultat === effetBrut : null,
    };
  });
  const etape3: Parcours["etape3"] = {
    groupes,
    nonCorriges: paquet.anomaliesNonCorrigees.map((a) => ({ id: a.id, constat: paquet.pointsAudit.find((p) => p.id === a.id)?.constat ?? "", montant: eur(a.montant) })),
    // L'état de l'annexe (mentionné, absent, confirmé) n'est porté que par le constat du point : il est repris tel quel.
    engagements: paquet.engagementsHorsBilan.map((e) => ({ point: e.point, libelle: e.libelle, montant: eur(e.montant), constat: paquet.pointsAudit.find((p) => p.id === e.point)?.constat ?? "" })),
  };

  /* Étape 4 — comptes audités et synthèse de simulation. */
  const comptes: LigneComptes[] = LIGNES_COMPTES.map((l) => {
    const v = l.lire(audite) - l.lire(presente);
    return { id: l.id, libelle: l.libelle, presente: eur(l.lire(presente)), audite: eur(l.lire(audite)), variation: eurSigne(v), variationBrute: v };
  });
  const corriges = groupes.filter((g) => g.point !== "RECALCUL" && g.effetBrut !== 0);
  const recalcul = groupes.find((g) => g.point === "RECALCUL");
  const rnPresente = presente.compteDeResultat.rn, rnAudite = audite.compteDeResultat.rn;
  const totalAjustements = groupes.reduce((s, g) => s + g.effetBrut, 0);
  const passage = [
    { libelle: "Résultat net présenté", montant: eur(rnPresente) },
    ...corriges.map((g) => ({ libelle: `Ajustement ${g.titre}`, montant: g.effet })),
    ...(recalcul ? [{ libelle: "Recalculs : participation, forfait social, impôt", montant: recalcul.effet }] : []),
    { libelle: "Résultat net audité", montant: eur(rnAudite) },
  ];
  const cumul = paquet.anomaliesNonCorrigees.reduce((s, a) => s + a.montant, 0);
  const s = paquet.seuils;
  const seuils = [
    { libelle: "Seuil de signification", montant: eur(s.signification), montantBrut: s.signification },
    { libelle: "Seuil de planification", montant: eur(s.planification), montantBrut: s.planification },
    { libelle: "Seuil de remontée", montant: eur(s.remontee), montantBrut: s.remontee },
  ];
  const lecture = [
    `Cumul des anomalies non corrigées : ${eur(cumul)}, ${cumul < s.signification ? "inférieur" : "supérieur ou égal"} au seuil de signification (${eur(s.signification)}).`,
    ...paquet.anomaliesNonCorrigees.map((a) => `${a.id} : ${eur(a.montant)}, ${a.montant > s.remontee ? "au-dessus" : "en dessous"} du seuil de remontée (${eur(s.remontee)}).`),
    "Lecture de simulation sur une société fictive : aucune opinion n'est générée.",
  ];
  const ia = pc.impot.audite;

  /* Passerelle vers la valorisation : dette nette du bilan, ajustements de l'audit, dette nette ajustée (lue, non recalculée). */
  const dn = paquet.passageValorisation.detteNetteAjustee;
  const bouclageDette = dn.detteBrute - dn.tresorerie + dn.ajustements.reduce((somme, a) => somme + a.montant, 0) - dn.detteNetteAjustee;
  const detteNette = {
    lignes: [
      { libelle: "Dette financière brute", point: null, montant: eur(dn.detteBrute), total: false },
      { libelle: "Trésorerie", point: null, montant: eurSigne(-dn.tresorerie), total: false },
      { libelle: "Dette nette du bilan audité", point: null, montant: eur(dn.detteNette), total: true },
      ...dn.ajustements.map((a) => ({ libelle: a.libelle, point: a.point, montant: eurSigne(a.montant), total: false })),
      { libelle: "Dette nette ajustée", point: null, montant: eur(dn.detteNetteAjustee), total: true },
    ],
    ajustee: eur(dn.detteNetteAjustee),
    ajusteeBrut: dn.detteNetteAjustee,
    bouclage: { ecart: eurSigne(bouclageDette), ecartBrut: bouclageDette },
  };

  return {
    societe: paquet.societe.denomination,
    avertissement: paquet.avertissement,
    empreinte: { valeur: paquet.empreinte, verifiee: empreinteCalculee === undefined ? null : empreinteCalculee === paquet.empreinte },
    etape1,
    etape2: { points, compte: { moteur: points.filter((p) => p.nature === "moteur").length, jugement: points.filter((p) => p.nature === "jugement").length, revue: points.filter((p) => p.nature === "revue").length } },
    etape3,
    etape4: {
      comptes,
      passage,
      bouclage: { ecart: eurSigne(rnPresente + totalAjustements - rnAudite), ecartBrut: rnPresente + totalAjustements - rnAudite },
      simulation: {
        cumulNonCorriges: eur(cumul), cumulBrut: cumul, seuils,
        base: `${s.base} : ${eur(s.baseMontant)}`,
        lecture,
        indicateurBrut: `La « matérialité indicative » de la règle ${REGLE_INDICATEUR_BRUT} est un indicateur brut du fichier, calculé sur les débits de bilan : ce n'est pas un seuil. Seuls les seuils ci-dessus sont des seuils d'audit du dossier.`,
      },
      impot: {
        ecart: eur(ia.ecart),
        explication: ia.explication.map((e) => ({ libelle: e.libelle, reference: e.reference, montant: eurSigne(e.montant) })),
        nonExplique: eur(ia.ecartNonExplique),
        href: ecran("/dashboard/fiscalite"),
      },
      detteNette,
    },
  };
}
