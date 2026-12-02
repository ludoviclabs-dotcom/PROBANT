/**
 * Dossier fil rouge — paquet de comptes audités.
 *
 * Fichier de données figé, seul lien entre PROBANT (qui audite le dossier) et
 * FinVal Studio (qui le valorise). Euros entiers partout. L'empreinte SHA-256
 * porte sur le contenu sérialisé sans le champ `empreinte`.
 */
import { createHash } from "node:crypto";
import { construireModele, verifierBouclages, type Exercice, type ModeleFilRouge } from "./model";
import { NOM_FEC, SIREN_FICTIF, genererLivres } from "./ledger";
import { versFec } from "./fec";
import { POINTS_AUDIT, journalAjustement } from "./adjustments";
import { executerMoteurs } from "./moteurs";

export const SCHEMA_PAQUET = "dossier-fil-rouge/1";

const sha256 = (s: string) => `sha256:${createHash("sha256").update(s, "utf8").digest("hex")}`;

/** Postes repris par FinVal Studio, en euros. EBIT pris après participation. */
export function postesValorisation(e: Exercice, immoNetPrecedent: number) {
  const ebit = e.cr.re - e.cr.participation;
  const p = {
    revenue: e.cr.ca, ebitda: ebit + e.cr.dap_amort, da: e.cr.dap_amort, ebit, netIncome: e.cr.rn,
    cash: e.tot.cash, receivables: e.tot.clients_net, inventory: e.tot.stocks_net, fixedAssets: e.tot.immo_net,
    payables: e.tot.fournisseurs, debt: e.tot.dette_fin, equity: e.tot.equity, capex: e.flux.capex, cfo: e.flux.cfo,
    shareCapital: e.bilan.capital, otherCurrentAssets: e.tot.autres_actifs, otherCurrentLiabilities: e.tot.autres_passifs,
    provisions: e.tot.provisions,
  };
  const vnc = e.cr.vnc_expl + e.cr.vnc_exc;
  if (p.fixedAssets + p.inventory + p.receivables + p.otherCurrentAssets + p.cash
    !== p.equity + p.provisions + p.debt + p.payables + p.otherCurrentLiabilities) throw new Error("Bilan de valorisation déséquilibré");
  if (p.fixedAssets !== immoNetPrecedent + p.capex - p.da - vnc) throw new Error("Variation des immobilisations non bouclée");
  return p;
}

const RETRAITEMENTS: Record<"2024" | "2025" | "2026", { libelle: string; montant: number; point?: string }[]> = {
  "2024": [
    { libelle: "Fermeture de l'atelier secondaire", montant: 310_000 },
    { libelle: "Loyer de la SCI ramené au prix de marché", montant: -110_000, point: "A16" },
    { libelle: "Rémunération du président ramenée au marché", montant: 80_000, point: "A16" },
  ],
  "2025": [
    { libelle: "Litige prud'homal", montant: 240_000 },
    { libelle: "Redevances de crédit-bail, retraitées en dette", montant: 420_000, point: "A10" },
    { libelle: "Loyer de la SCI ramené au prix de marché", montant: -110_000, point: "A16" },
    { libelle: "Rémunération du président ramenée au marché", montant: 90_000, point: "A16" },
  ],
  "2026": [
    { libelle: "Provision pour le litige de chantier", montant: 480_000, point: "A2" },
    { libelle: "Plus-value de cession de la plateforme", montant: -200_000, point: "A17" },
    { libelle: "Anomalies non corrigées", montant: -203_000, point: "A4, A14" },
    { libelle: "Redevances de crédit-bail, retraitées en dette", montant: 420_000, point: "A10" },
    { libelle: "Loyer de la SCI ramené au prix de marché", montant: -110_000, point: "A16" },
    { libelle: "Rémunération du président ramenée au marché", montant: 90_000, point: "A16" },
  ],
};

export const ENGAGEMENTS_HORS_BILAN = [
  { libelle: "Crédit-bail, cinq redevances annuelles de 420 000 € restantes", montant: 2_100_000, point: "A10" },
  { libelle: "Engagements de retraite non provisionnés", montant: 1_240_000, point: "A11" },
  { libelle: "Créances cédées sans recours au factor", montant: 980_000, point: "A12" },
];

export function construirePaquet(m: ModeleFilRouge = construireModele()) {
  const bouclagesVerifies = verifierBouclages(m);
  const livres = genererLivres(m);
  const fec = versFec(livres.ecritures);
  const aud = m["2026_audite"];
  const postes = {
    "2024": postesValorisation(m["2024"], m.ouverture.tot.immo_net),
    "2025": postesValorisation(m["2025"], m["2024"].tot.immo_net),
    "2026": postesValorisation(aud, m["2025"].tot.immo_net),
  };
  const ebitdaNormalise = (["2024", "2025", "2026"] as const).map((an) => {
    const total = RETRAITEMENTS[an].reduce((s, r) => s + r.montant, 0);
    return { exercice: an, ebitda: postes[an].ebitda, retraitements: RETRAITEMENTS[an], total, ebitdaNormalise: postes[an].ebitda + total };
  });
  // Valeur actuelle de cinq redevances de 420 000 € à 6 %, arrondie à l'euro.
  const creditBail = Math.round(420_000 * [1, 2, 3, 4, 5].reduce((s, i) => s + 1.06 ** -i, 0));
  const ajustementsDette = [
    { libelle: "Crédit-bail : cinq redevances de 420 000 € actualisées à 6 %", montant: creditBail, point: "A10" },
    { libelle: "Engagements de retraite", montant: 1_240_000, point: "A11" },
    { libelle: "Affacturage sans recours", montant: 980_000, point: "A12" },
    { libelle: "Provision pour le litige de chantier", montant: 480_000, point: "A2" },
  ];
  const detteNette = aud.tot.dette_fin - aud.tot.cash;
  const moteurs = executerMoteurs(m, livres);
  const { signification, planification, remontee, baseMontant } = moteurs.seuils;
  const contenu = {
    schema: SCHEMA_PAQUET,
    identifiant: "altiverre-2026",
    societe: { denomination: "Altiverre SAS", siren: SIREN_FICTIF, formeJuridique: "SAS", naf: "23.12Z", fictive: true },
    unite: "EUR",
    avertissement: "Société fictive. Données de démonstration, sans valeur de certification.",
    exercices: {
      "2023": { bilan: m.ouverture.bilan, totaux: m.ouverture.tot },
      "2024": { compteDeResultat: m["2024"].cr, bilan: m["2024"].bilan, totaux: m["2024"].tot, flux: m["2024"].flux, fiscal: m["2024"].fiscal },
      "2025": { compteDeResultat: m["2025"].cr, bilan: m["2025"].bilan, totaux: m["2025"].tot, flux: m["2025"].flux, fiscal: m["2025"].fiscal },
      "2026": {
        presente: { compteDeResultat: m["2026_presente"].cr, bilan: m["2026_presente"].bilan, totaux: m["2026_presente"].tot, flux: m["2026_presente"].flux, fiscal: m["2026_presente"].fiscal },
        audite: { compteDeResultat: aud.cr, bilan: aud.bilan, totaux: aud.tot, flux: aud.flux, fiscal: aud.fiscal },
      },
    },
    seuils: { base: "chiffre d'affaires présenté", baseMontant, signification, planification, remontee },
    pointsAudit: POINTS_AUDIT,
    journalAjustement: journalAjustement(m),
    anomaliesNonCorrigees: POINTS_AUDIT.filter((p) => p.sort === "non_corrige").map((p) => ({ id: p.id, montant: -p.effetResultat })),
    engagementsHorsBilan: ENGAGEMENTS_HORS_BILAN,
    passageValorisation: {
      convention: "ebit = résultat d'exploitation − participation ; ebitda = ebit + dotations aux amortissements",
      postesFinVal: postes,
      echeancesEmpruntsAMoinsDunAn: { "2024": 5_200_000, "2025": 5_400_000, "2026": 5_600_000 },
      ebitdaNormalise,
      detteNetteAjustee: { detteBrute: aud.tot.dette_fin, tresorerie: aud.tot.cash, detteNette, ajustements: ajustementsDette, detteNetteAjustee: detteNette + ajustementsDette.reduce((s, a) => s + a.montant, 0) },
    },
    fichierDesEcritures: { nom: NOM_FEC, etat: "comptes présentés", ecritures: livres.ecritures.length, lignes: livres.ecritures.reduce((s, e) => s + e.lignes.length, 0), empreinte: sha256(fec) },
    controlesProbant: moteurs,
    bouclages: { verifiesParLeModele: bouclagesVerifies },
  };
  const corps = JSON.stringify(contenu, null, 2);
  return { ...contenu, empreinte: sha256(corps) };
}

export type PaquetComptesAudites = ReturnType<typeof construirePaquet>;
export const serialiserPaquet = (p: PaquetComptesAudites) => `${JSON.stringify(p, null, 2)}\n`;

/** Recalcule l'empreinte d'un paquet lu sur disque. */
export function empreinteDe(paquet: Record<string, unknown>): string {
  const contenu = Object.fromEntries(Object.entries(paquet).filter(([cle]) => cle !== "empreinte"));
  return sha256(JSON.stringify(contenu, null, 2));
}
