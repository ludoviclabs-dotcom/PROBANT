/**
 * Dossier fil rouge — pièces de rapprochement des huit cycles.
 *
 * Chaque cycle fournit l'état externe (document source) et l'extraction des
 * livres (document cible, lue dans les écritures générées). Le moteur de
 * rapprochement existant fait le reste : ce fichier n'en redéfinit aucun.
 */
import type { DocumentSource, RapprochementConfig } from "@/lib/rapprochement/types";
import { CONFIG_CLIENTS } from "@/lib/rapprochement/demo/clients";
import { CONFIG_FOURNISSEURS } from "@/lib/rapprochement/demo/fournisseurs";
import { CONFIG_STOCKS } from "@/lib/rapprochement/demo/stocks";
import { CONFIG_IMMOBILISATIONS } from "@/lib/rapprochement/demo/immobilisations";
import { CONFIG_TRESORERIE } from "@/lib/rapprochement/demo/tresorerie";
import { CONFIG_PAIE } from "@/lib/rapprochement/demo/paie";
import { CONFIG_CAPITAUX } from "@/lib/rapprochement/demo/capitaux";
import { CONFIG_FISCAL } from "@/lib/rapprochement/demo/fiscal";
import type { ModeleFilRouge } from "./model";
import { FAITS, balance, libelleTiers, type Livres } from "./ledger";

export interface CycleFilRouge {
  cycle: "clients" | "fournisseurs" | "stocks" | "immobilisations" | "tresorerie" | "paie" | "capitaux" | "fiscal";
  source: DocumentSource;
  cible: DocumentSource;
  config: RapprochementConfig;
  /** Écart global attendu (source − cible), en euros. */
  ecartAttendu: number;
  points: string[];
}

export const DATE_REFERENCE = "20261231";
const strict = (c: RapprochementConfig): RapprochementConfig => ({ ...c, toleranceEur: 0 });
const doc = (id: string, label: string, type: DocumentSource["type"], lignes: DocumentSource["lignes"]): DocumentSource =>
  ({ id: `altiverre-2026-${id}`, label, type, format: "demo", lignes });

/** Inventaire physique valorisé au 31/12/2026 ; `livres` est la valeur portée en comptabilité. */
export const INVENTAIRE = [
  { ref: "MP-01", compte: "310000", libelle: "Verre float clair 4 mm", physique: 1_600_000, livres: 1_600_000, dernierMouvement: "20261222" },
  { ref: "MP-02", compte: "310000", libelle: "Verre float clair 6 mm", physique: 1_250_000, livres: 1_250_000, dernierMouvement: "20261221" },
  { ref: "MP-03", compte: "310000", libelle: "Verre à couche faible émissivité", physique: 980_000, livres: 980_000, dernierMouvement: "20261218" },
  { ref: "MP-04", compte: "310000", libelle: "Intercalaires PVB", physique: 820_000, livres: 820_000, dernierMouvement: "20261216" },
  { ref: "MP-05", compte: "310000", libelle: "Profilés et espaceurs", physique: 640_000, livres: 640_000, dernierMouvement: "20261219" },
  { ref: "MP-06", compte: "310000", libelle: "Mastics et consommables", physique: 440_000, livres: 440_000, dernierMouvement: "20261223" },
  { ref: "MA-01", compte: "370000", libelle: "Quincaillerie de pose", physique: 280_000, livres: 280_000, dernierMouvement: "20261217" },
  { ref: "MA-02", compte: "370000", libelle: "Garde-corps négoce", physique: 210_000, livres: 210_000, dernierMouvement: "20261215" },
  { ref: "MA-03", compte: "370000", libelle: "Miroiterie négoce", physique: 140_000, livres: 140_000, dernierMouvement: "20261210" },
  { ref: "PF-01", compte: "355000", libelle: "Vitrages isolants standard", physique: 980_000, livres: 820_000, dernierMouvement: "20261230" },
  { ref: "PF-02", compte: "355000", libelle: "Verre feuilleté de sécurité", physique: 778_000, livres: 640_000, dernierMouvement: "20261230" },
  { ref: "PF-03", compte: "355000", libelle: "Verre trempé façade", physique: 660_000, livres: 560_000, dernierMouvement: "20261229" },
  { ref: "PF-04", compte: "355000", libelle: "Vitrages isolants acoustiques", physique: 498_000, livres: 498_000, dernierMouvement: "20261218" },
  { ref: "PF-05", compte: "355000", libelle: "Verre décoratif sérigraphié, série arrêtée", physique: 410_000, livres: 410_000, dernierMouvement: "20250314" },
  { ref: "PF-06", compte: "355000", libelle: "Cloisons vitrées", physique: 402_000, livres: 402_000, dernierMouvement: "20261211" },
  { ref: "PF-07", compte: "355000", libelle: "Vitrages feu", physique: 352_000, livres: 352_000, dernierMouvement: "20261204" },
  { ref: "PF-08", compte: "355000", libelle: "En-cours de production", physique: 300_000, livres: 300_000, dernierMouvement: "20261231" },
] as const;

export function construireCycles(m: ModeleFilRouge, livres: Livres): CycleFilRouge[] {
  const soldes = balance(livres.ecritures);
  const solde = (compte: string) => soldes.get(compte) ?? 0;
  const pre = m["2026_presente"].bilan;

  // Soldes par tiers lus dans les livres.
  const parTiers = (compte: string, signe: 1 | -1) => {
    const t = new Map<string, number>();
    for (const e of livres.ecritures) for (const l of e.lignes) {
      if (l.compte === compte && l.aux) t.set(l.aux, (t.get(l.aux) ?? 0) + signe * (l.debit - l.credit));
    }
    return [...t].filter(([, v]) => v !== 0).sort(([a], [b]) => (a < b ? -1 : 1));
  };
  const agee = (postes: Livres["clientsOuverts"]) => {
    const t = new Map<string, { montant: number; plusAncienne: string }>();
    for (const p of postes) {
      const cur = t.get(p.tiers) ?? { montant: 0, plusAncienne: p.date };
      cur.montant += p.montant;
      if (p.date < cur.plusAncienne) cur.plusAncienne = p.date;
      t.set(p.tiers, cur);
    }
    return [...t].sort(([a], [b]) => (a < b ? -1 : 1));
  };

  const clients: CycleFilRouge = {
    cycle: "clients",
    source: doc("balance-agee-clients", "Balance âgée clients", "balance_agee",
      agee(livres.clientsOuverts).map(([tiers, v]) => ({ tiers, compte: "411", montant: v.montant, echeance: v.plusAncienne, libelle: libelleTiers(tiers) }))),
    cible: doc("grand-livre-411", "Grand-livre clients (411)", "grand_livre",
      parTiers("411000", 1).map(([tiers, montant]) => ({ tiers, compte: "411", montant, libelle: libelleTiers(tiers) }))),
    config: strict(CONFIG_CLIENTS), ecartAttendu: 0, points: ["A3", "A8", "A12"],
  };
  const fournisseurs: CycleFilRouge = {
    cycle: "fournisseurs",
    source: doc("balance-agee-fournisseurs", "Balance âgée fournisseurs", "balance_agee",
      agee(livres.fournisseursOuverts).map(([tiers, v]) => ({ tiers, compte: "401", montant: v.montant, echeance: v.plusAncienne, libelle: libelleTiers(tiers) }))),
    cible: doc("grand-livre-401", "Grand-livre fournisseurs (401)", "grand_livre",
      parTiers("401000", -1).map(([tiers, montant]) => ({ tiers, compte: "401", montant, libelle: libelleTiers(tiers) }))),
    config: strict(CONFIG_FOURNISSEURS), ecartAttendu: 0, points: [],
  };
  const stocks: CycleFilRouge = {
    cycle: "stocks",
    source: doc("inventaire-physique", "Inventaire physique valorisé", "inventaire",
      INVENTAIRE.map((r) => ({ piece: r.ref, compte: r.compte, montant: r.physique, date: r.dernierMouvement, libelle: r.libelle }))),
    cible: doc("comptabilite-stocks", "Comptabilité stocks (classe 3)", "balance_generale",
      INVENTAIRE.map((r) => ({ piece: r.ref, compte: r.compte, montant: r.livres, libelle: r.libelle }))),
    config: strict(CONFIG_STOCKS), ecartAttendu: 398_000, points: ["A1", "A4"],
  };
  const immoBrut = ["213100", "215400", "218300"];
  const immoAmort = ["281300", "281540", "281830"];
  const surdotation = FAITS.ligneDeTrempe.ht / FAITS.ligneDeTrempe.dureeAnnees / 2;
  const immobilisations: CycleFilRouge = {
    cycle: "immobilisations",
    source: doc("tableau-immobilisations", "Tableau des immobilisations et amortissements", "tableau_immobilisations", [
      ...immoBrut.map((c) => ({ piece: c, compte: c, montant: solde(c), libelle: `Valeur brute ${c}` })),
      ...immoAmort.map((c) => ({ piece: c, compte: c, montant: solde(c) + (c === "281540" ? surdotation : 0), libelle: `Amortissements recalculés ${c}` })),
    ]),
    cible: doc("balance-immobilisations", "Balance des comptes 21 et 28", "balance_generale",
      [...immoBrut, ...immoAmort].map((c) => ({ piece: c, compte: c, montant: solde(c), libelle: `Solde ${c}` }))),
    config: strict(CONFIG_IMMOBILISATIONS), ecartAttendu: 90_000, points: ["A6", "A17"],
  };
  let soldeNovembre = 0;
  const banqueDecembre: DocumentSource["lignes"] = [];
  for (const e of livres.ecritures) for (const l of e.lignes) {
    if (l.compte !== "512000") continue;
    if (e.date < "20261201") soldeNovembre += l.debit - l.credit;
    else banqueDecembre.push({ piece: e.piece, compte: "512", date: e.date, montant: l.debit - l.credit, libelle: e.libelle });
  }
  const ouvertureDecembre = { piece: "SOLDE-20261130", compte: "512", date: "20261130", montant: soldeNovembre, libelle: "Solde au 30 novembre" };
  const tresorerie: CycleFilRouge = {
    cycle: "tresorerie",
    source: doc("releve-bancaire-decembre", "Relevé bancaire de décembre", "rapprochement_bancaire", [
      ouvertureDecembre, ...banqueDecembre,
      { piece: FAITS.virementNonComptabilise.piece, compte: "512", date: FAITS.virementNonComptabilise.date, montant: FAITS.virementNonComptabilise.montant, libelle: `Virement reçu ${libelleTiers(FAITS.clientVirementNonComptabilise)}` },
    ]),
    cible: doc("grand-livre-512", "Grand-livre banque (512)", "grand_livre", [ouvertureDecembre, ...banqueDecembre]),
    config: strict(CONFIG_TRESORERIE), ecartAttendu: 54_000, points: ["A8"],
  };
  const mois = (i: number) => `2026-${String(i + 1).padStart(2, "0")}`;
  const paieLivres = (compte: string) => {
    const t = Array<number>(12).fill(0);
    for (const e of livres.ecritures) if (e.journal === "PA") for (const l of e.lignes) if (l.compte === compte) t[+e.date.slice(4, 6) - 1] += l.debit - l.credit;
    return t;
  };
  const paie: CycleFilRouge = {
    cycle: "paie",
    source: doc("livre-de-paie", "Livre de paie et déclarations sociales", "etat_paie", livres.paieParMois.flatMap((p, i) => [
      { tiers: `${mois(i)} brut`, compte: "6411", montant: p.brut, libelle: `Salaires bruts ${mois(i)}` },
      { tiers: `${mois(i)} cotisations patronales`, compte: "6451", montant: p.patronal, libelle: `Cotisations patronales ${mois(i)}` },
    ])),
    cible: doc("comptabilite-paie", "Comptabilité paie (641, 645)", "grand_livre", [
      ...paieLivres("641100").map((v, i) => ({ tiers: `${mois(i)} brut`, compte: "6411", montant: v, libelle: `Compte 6411 ${mois(i)}` })),
      ...paieLivres("645100").map((v, i) => ({ tiers: `${mois(i)} cotisations patronales`, compte: "6451", montant: v, libelle: `Compte 6451 ${mois(i)}` })),
    ]),
    config: strict(CONFIG_PAIE), ecartAttendu: 0, points: ["A14"],
  };
  const capitaux: CycleFilRouge = {
    cycle: "capitaux",
    source: doc("tableau-variation-capitaux-propres", "Tableau de variation des capitaux propres", "autre", [
      { tiers: "Capital", compte: "101", montant: pre.capital, libelle: "Capital" },
      { tiers: "Réserve légale", compte: "1061", montant: pre.reserve_legale, libelle: "Réserve légale" },
      { tiers: "Autres réserves", compte: "1068", montant: pre.reserves_ran, libelle: "Autres réserves après affectation du résultat 2025 et dividende" },
    ]),
    cible: doc("comptabilite-capitaux-propres", "Comptabilité capitaux propres (10)", "balance_generale", [
      { tiers: "Capital", compte: "101", montant: -solde("101300"), libelle: "Compte 1013" },
      { tiers: "Réserve légale", compte: "1061", montant: -solde("106100"), libelle: "Compte 1061" },
      { tiers: "Autres réserves", compte: "1068", montant: -solde("106800"), libelle: "Compte 1068" },
    ]),
    config: strict(CONFIG_CAPITAUX), ecartAttendu: 0, points: ["A13"],
  };
  const fiscal: CycleFilRouge = {
    cycle: "fiscal",
    source: doc("declarations-tva", "Déclarations de TVA (TVA collectée déclarée)", "liasse_fiscale",
      livres.tvaCollecteeParMois.map((v, i) => ({ tiers: mois(i), compte: "4457", montant: v - (i === 11 ? FAITS.tvaPoseNonEncaissee : 0), libelle: `TVA collectée déclarée ${mois(i)}` }))),
    cible: doc("comptabilite-tva-collectee", "Comptabilité TVA collectée (4457)", "grand_livre", (() => {
      const t = Array<number>(12).fill(0);
      for (const e of livres.ecritures) if (e.journal === "VE") for (const l of e.lignes) if (l.compte === "445710") t[+e.date.slice(4, 6) - 1] += l.credit - l.debit;
      return t.map((v, i) => ({ tiers: mois(i), compte: "4457", montant: v, libelle: `Compte 4457 ${mois(i)}` }));
    })()),
    config: strict(CONFIG_FISCAL), ecartAttendu: -FAITS.tvaPoseNonEncaissee, points: ["A9"],
  };
  return [clients, fournisseurs, stocks, immobilisations, tresorerie, paie, capitaux, fiscal];
}
