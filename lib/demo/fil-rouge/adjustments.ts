/**
 * Dossier fil rouge — plan d'anomalies de l'exercice 2026 et journal
 * d'ajustement. Appliqué aux comptes présentés, le journal redonne les comptes
 * audités du modèle à l'euro (vérifié par les tests).
 */
import type { ModeleFilRouge } from "./model";
import type { Ecriture, LigneEcriture } from "./ledger";

export type SortAnomalie = "corrige" | "non_corrige" | "reclassement" | "justifie" | "information" | "aucun_ecart" | "observation";

export interface PointAudit {
  id: string;
  cycle: string;
  constat: string;
  /** Effet sur le résultat avant participation et impôt, en euros. */
  effetResultat: number;
  sort: SortAnomalie;
  pieces: string[];
}

export const POINTS_AUDIT: PointAudit[] = [
  { id: "A1", cycle: "Ventes", constat: "Factures de fin décembre, 612 000 € hors taxes, pour des livraisons de janvier 2027. Le stock correspondant, 398 000 €, avait été sorti.", effetResultat: -214_000, sort: "corrige", pieces: ["Bons de livraison de janvier 2027", "Inventaire physique"] },
  { id: "A2", cycle: "Provisions", constat: "Réclamation sur le chantier de façade, risque estimé à 480 000 € par l'avocat, aucune provision.", effetResultat: -480_000, sort: "corrige", pieces: ["Lettre de l'avocat"] },
  { id: "A3", cycle: "Clients", constat: "Client en redressement judiciaire depuis octobre, créance de 186 000 € TTC non dépréciée, soit 155 000 € hors taxes.", effetResultat: -155_000, sort: "corrige", pieces: ["Balance âgée clients", "Jugement d'ouverture"] },
  { id: "A4", cycle: "Stocks", constat: "Stock à rotation lente de 410 000 € déprécié de 60 000 €, quand 205 000 € seraient justifiés.", effetResultat: -145_000, sort: "non_corrige", pieces: ["Inventaire physique"] },
  { id: "A5", cycle: "Charges externes", constat: "Prime d'assurance de 96 000 € payée le 1er octobre pour douze mois, passée entièrement en charge.", effetResultat: 72_000, sort: "corrige", pieces: ["Contrat d'assurance"] },
  { id: "A6", cycle: "Immobilisations", constat: "Ligne de trempe mise en service le 1er juillet et amortie sur douze mois : 180 000 € au lieu de 90 000 €.", effetResultat: 90_000, sort: "corrige", pieces: ["Tableau des immobilisations", "Procès-verbal de mise en service"] },
  { id: "A7", cycle: "Fournisseurs", constat: "Factures d'énergie de décembre non parvenues, 140 000 € hors taxes.", effetResultat: -140_000, sort: "corrige", pieces: ["Factures reçues en janvier 2027"] },
  { id: "A8", cycle: "Trésorerie", constat: "Virement client de 54 000 € reçu le 30 décembre, absent des livres.", effetResultat: 0, sort: "reclassement", pieces: ["Relevé bancaire de décembre"] },
  { id: "A9", cycle: "TVA", constat: "Écart de 61 200 € entre la déclaration de décembre et le compte de TVA collectée, expliqué par 306 000 € de prestations de pose non encaissées.", effetResultat: 0, sort: "justifie", pieces: ["Déclaration de TVA de décembre"] },
  { id: "A10", cycle: "Engagements", constat: "Crédit-bail absent de l'annexe : 2 100 000 € de redevances restantes.", effetResultat: 0, sort: "information", pieces: ["Contrat de crédit-bail"] },
  { id: "A11", cycle: "Engagements", constat: "Engagements de retraite de 1 240 000 € mentionnés en annexe et non provisionnés.", effetResultat: 0, sort: "information", pieces: ["Évaluation des engagements de retraite"] },
  { id: "A12", cycle: "Clients", constat: "Affacturage sans recours, 980 000 € de créances cédées, confirmé par le factor.", effetResultat: 0, sort: "information", pieces: ["Confirmation du factor"] },
  { id: "A13", cycle: "Capitaux propres", constat: "Dividende de 5 200 000 € conforme à la décision de l'associé unique, tableau de variation sans écart.", effetResultat: 0, sort: "aucun_ecart", pieces: ["Décision de l'associé unique", "Tableau de variation des capitaux propres"] },
  { id: "A14", cycle: "Personnel", constat: "Provision pour congés payés sous-évaluée de 58 000 €.", effetResultat: -58_000, sort: "non_corrige", pieces: ["Livre de paie"] },
  { id: "A15", cycle: "Fichier des écritures", constat: "Fichier admissible, observations de méthode sans alerte bloquante.", effetResultat: 0, sort: "observation", pieces: ["Fichier des écritures comptables"] },
  { id: "A16", cycle: "Parties liées", constat: "Loyer de 330 000 € versé à la SCI familiale pour une valeur de marché estimée à 440 000 €, et rémunération du président.", effetResultat: 0, sort: "information", pieces: ["Bail"] },
  { id: "A17", cycle: "Présentation", constat: "Cession de la plateforme classée en résultat exceptionnel, alors qu'elle relève de l'exploitation depuis le règlement ANC 2022-06.", effetResultat: 0, sort: "reclassement", pieces: ["Acte de cession", "Tableau des immobilisations"] },
];

const D = (compte: string, montant: number, aux?: string): LigneEcriture => ({ compte, aux, debit: montant, credit: 0 });
const C = (compte: string, montant: number, aux?: string): LigneEcriture => ({ compte, aux, debit: 0, credit: montant });

/** Journal d'ajustement : écritures acceptées, puis recalcul de la participation, du forfait et de l'impôt. */
export function journalAjustement(m: ModeleFilRouge): (Ecriture & { point: string })[] {
  const pre = m["2026_presente"].cr;
  const aud = m["2026_audite"].cr;
  const e = (point: string, piece: string, libelle: string, lignes: LigneEcriture[]) =>
    ({ point, journal: "OD" as const, date: "20261231", piece, libelle, lignes });
  return [
    e("A1", "AJ-A1-1", "Ventes facturées avant livraison", [D("701000", 612_000), C("487000", 612_000)]),
    e("A1", "AJ-A1-2", "Stock de produits finis réintégré", [D("355000", 398_000), C("713500", 398_000)]),
    e("A2", "AJ-A2", "Provision pour le litige de chantier", [D("681500", 480_000), C("151100", 480_000)]),
    e("A3", "AJ-A3-1", "Reclassement en clients douteux", [D("416000", 186_000, "C017"), C("411000", 186_000, "C017")]),
    e("A3", "AJ-A3-2", "Dépréciation de la créance douteuse", [D("681740", 155_000), C("491000", 155_000)]),
    e("A5", "AJ-A5", "Prime d'assurance constatée d'avance", [D("486000", 72_000), C("616000", 72_000)]),
    e("A6", "AJ-A6", "Amortissement ramené à six mois", [D("281540", 90_000), C("681120", 90_000)]),
    e("A7", "AJ-A7", "Factures d'énergie non parvenues", [D("606100", 140_000), D("445860", 28_000), C("408100", 168_000)]),
    e("A8", "AJ-A8", "Encaissement client du 30 décembre", [D("512000", 54_000), C("411000", 54_000, "C008")]),
    e("A17", "AJ-A17-1", "Prix de cession reclassé en exploitation", [D("775000", 520_000), C("757000", 520_000)]),
    e("A17", "AJ-A17-2", "Valeur nette cédée reclassée en exploitation", [D("657000", 320_000), C("675000", 320_000)]),
    e("RECALCUL", "AJ-R-1", "Participation recalculée", [D("428400", pre.participation - aud.participation), C("691000", pre.participation - aud.participation)]),
    e("RECALCUL", "AJ-R-2", "Forfait social recalculé", [D("438600", pre.forfait - aud.forfait), C("645800", pre.forfait - aud.forfait)]),
    e("RECALCUL", "AJ-R-3", "Impôt recalculé", [D("444000", pre.is_charge - aud.is_charge), C("695000", pre.is_charge - aud.is_charge)]),
  ];
}
