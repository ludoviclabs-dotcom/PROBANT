/**
 * Vitrine démonstrative de l'accueil : contexte du dossier Altiverre SAS et livrables de la démonstration.
 *
 * Fonction pure, exécutée au rendu serveur. Chaque nombre affiché est lu dans le paquet `dossier-fil-rouge/1` :
 * aucun chiffre n'est écrit ici et React ne calcule rien. Les montants passent par `eur`, comme le parcours ;
 * les liens ouvrent les écrans sur le dossier Altiverre (`ecran`).
 */
import { ecran, eur, SCHEMA_ATTENDU, type PaquetParcours } from "./parcours";

export type PaquetVitrine = PaquetParcours & { societe: PaquetParcours["societe"] & { naf: string } };

export interface Fait {
  libelle: string;
  valeur: string;
  note: string;
}

export interface Livrable {
  titre: string;
  texte: string;
  lien: string;
  href: string;
}

export interface Vitrine {
  /** « Altiverre SAS, exercice … » : le dossier nommé par le bandeau d'accueil. */
  dossier: string;
  societe: string;
  exercice: string;
  /** Avertissement du paquet, repris tel quel. */
  avertissement: string;
  chapeau: string;
  faits: Fait[];
  livrables: Livrable[];
  parcoursHref: string;
}

const entier = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 });
const accord = (n: number, singulier: string, pluriel: string) => `${entier.format(n)} ${n > 1 ? pluriel : singulier}`;

export function decrireVitrine(paquet: PaquetVitrine): Vitrine {
  if (paquet.schema !== SCHEMA_ATTENDU) throw new Error(`Paquet de schéma « ${paquet.schema} » : « ${SCHEMA_ATTENDU} » attendu.`);

  const { societe, seuils, fichierDesEcritures: fec, pointsAudit, journalAjustement, anomaliesNonCorrigees, engagementsHorsBilan } = paquet;
  const exercices = paquet.exercices as Record<string, PaquetParcours["exercices"][keyof PaquetParcours["exercices"]]>;
  const annees = Object.keys(exercices).sort();
  const exercice = annees[annees.length - 1];
  const comparatifs = annees.slice(0, -1);
  const { presente, audite } = exercices[exercice];
  const impot = paquet.controlesProbant.impot.audite;
  const corriges = pointsAudit.filter((p) => p.sort === "corrige").length;
  const parcoursHref = ecran("/dashboard/parcours");

  return {
    dossier: `${societe.denomination}, exercice ${exercice}`,
    societe: societe.denomination,
    exercice,
    avertissement: paquet.avertissement,
    chapeau: `${societe.denomination} est une société fictive. Ses comptes présentés de l’exercice ${exercice} sont revus à partir du fichier des écritures comptables ; la revue relève ${accord(pointsAudit.length, "point d’audit", "points d’audit")}, repris un à un dans le parcours.`,
    faits: [
      { libelle: "Société", valeur: societe.denomination, note: `${societe.formeJuridique} · NAF ${societe.naf} · société fictive` },
      {
        libelle: "Exercice",
        valeur: exercice,
        note: comparatifs.length ? `comparatifs ${comparatifs[0]} à ${comparatifs[comparatifs.length - 1]}` : "sans comparatif",
      },
      { libelle: "Chiffre d’affaires présenté", valeur: eur(presente.compteDeResultat.ca), note: "avant écritures d’ajustement" },
      { libelle: "Fichier des écritures", valeur: accord(fec.lignes, "ligne", "lignes"), note: `${accord(fec.ecritures, "écriture", "écritures")} · ${fec.nom}` },
      { libelle: "Seuil de signification", valeur: eur(seuils.signification), note: `base : ${seuils.base} · remontée dès ${eur(seuils.remontee)}` },
      {
        libelle: "Points d’audit",
        valeur: entier.format(pointsAudit.length),
        note: `${accord(corriges, "corrigé", "corrigés")} par écriture · ${accord(anomaliesNonCorrigees.length, "anomalie non corrigée", "anomalies non corrigées")}`,
      },
    ],
    livrables: [
      {
        titre: "Parcours d’audit",
        texte: "Des comptes présentés aux comptes audités, en quatre étapes. Chaque point renvoie à l’écran où le moteur le trouve.",
        lien: "Ouvrir le parcours",
        href: parcoursHref,
      },
      {
        titre: "Commentaires d’auditeur",
        texte: `Constat, risque, incidence sur les comptes et recommandation pour chacun des ${accord(pointsAudit.length, "point", "points")}.`,
        lien: "Lire les points",
        href: ecran("/dashboard/parcours", "etape-2"),
      },
      {
        titre: "Journal d’ajustement",
        texte: `${accord(journalAjustement.length, "écriture d’ajustement", "écritures d’ajustement")}, chacune rattachée à son point d’audit et à sa pièce.`,
        lien: "Voir les écritures",
        href: ecran("/dashboard/parcours", "etape-3"),
      },
      {
        titre: "Comptes audités et synthèse",
        texte: `Résultat net présenté ${eur(presente.compteDeResultat.rn)}, audité ${eur(audite.compteDeResultat.rn)} ; ${accord(anomaliesNonCorrigees.length, "anomalie non corrigée", "anomalies non corrigées")} et ${accord(engagementsHorsBilan.length, "engagement hors bilan", "engagements hors bilan")}.`,
        lien: "Voir la synthèse",
        href: ecran("/dashboard/parcours", "etape-4"),
      },
      {
        titre: "Écart d’impôt expliqué",
        texte: `Écart de ${eur(impot.ecart)} entre la charge comptabilisée et l’impôt liquidé par le moteur ; écart non expliqué : ${eur(impot.ecartNonExplique)}.`,
        lien: "Ouvrir la fiscalité",
        href: ecran("/dashboard/fiscalite"),
      },
      {
        titre: "Cartographie des risques",
        texte: "Les seuils du dossier et les anomalies situées par rapport à eux, cycle par cycle.",
        lien: "Ouvrir la cartographie",
        href: ecran("/dashboard/risques"),
      },
    ],
    parcoursHref,
  };
}
