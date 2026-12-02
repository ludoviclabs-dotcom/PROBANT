/**
 * Dossier fil rouge « Altiverre SAS » — écritures de l'exercice 2026.
 *
 * Génère de façon déterministe les livres de la société (comptes présentés) :
 * à-nouveaux égaux au bilan 2025, douze mois de ventes, d'achats, de paie et
 * de banque, puis les écritures d'inventaire. Les totaux par compte retombent
 * à l'euro sur le modèle (`model.ts`), ce que les tests vérifient.
 *
 * Aucun aléa extérieur : le générateur pseudo-aléatoire est à graine fixe.
 */
import { construireModele, type ModeleFilRouge } from "./model";

export const EXERCICE = 2026;
export const SIREN_FICTIF = "000000000";
export const NOM_FEC = `${SIREN_FICTIF}FEC${EXERCICE}1231.txt`;

export interface LigneEcriture {
  compte: string;
  aux?: string;
  debit: number;
  credit: number;
  lettre?: string;
  dateLettrage?: string;
}
export interface Ecriture {
  journal: JournalCode;
  date: string; // AAAAMMJJ
  piece: string;
  libelle: string;
  lignes: LigneEcriture[];
}
export type JournalCode = "AN" | "VE" | "AC" | "BQ" | "PA" | "OD";
export const JOURNAUX: Record<JournalCode, string> = {
  AN: "A-nouveaux",
  VE: "Ventes",
  AC: "Achats",
  BQ: "Banque",
  PA: "Paie",
  OD: "Opérations diverses",
};

export const PLAN_COMPTES: Record<string, string> = {
  "101300": "Capital souscrit appelé versé",
  "106100": "Réserve légale",
  "106800": "Autres réserves",
  "120000": "Résultat de l'exercice précédent",
  "151100": "Provisions pour litiges",
  "164000": "Emprunts auprès des établissements de crédit",
  "213100": "Bâtiments",
  "215400": "Matériel industriel",
  "218300": "Matériel de bureau et informatique",
  "281300": "Amortissements des bâtiments",
  "281540": "Amortissements du matériel industriel",
  "281830": "Amortissements du matériel de bureau",
  "310000": "Matières premières",
  "355000": "Produits finis",
  "370000": "Stocks de marchandises",
  "391000": "Dépréciations des matières premières",
  "395500": "Dépréciations des produits finis",
  "401000": "Fournisseurs",
  "404000": "Fournisseurs d'immobilisations",
  "408100": "Fournisseurs, factures non parvenues",
  "411000": "Clients",
  "416000": "Clients douteux ou litigieux",
  "421000": "Personnel, rémunérations dues",
  "428200": "Dettes provisionnées pour congés à payer",
  "428400": "Dettes provisionnées pour participation des salariés",
  "431000": "Sécurité sociale et organismes sociaux",
  "438600": "Organismes sociaux, charges à payer",
  "444000": "Etat, impôts sur les bénéfices",
  "445510": "TVA à décaisser",
  "445620": "TVA déductible sur immobilisations",
  "445660": "TVA déductible sur autres biens et services",
  "445710": "TVA collectée",
  "445860": "TVA sur factures non parvenues",
  "447000": "Autres impôts, taxes et versements assimilés",
  "455000": "Associés, comptes courants",
  "457000": "Associés, dividendes à payer",
  "462000": "Créances sur cessions d'immobilisations",
  "467000": "Débiteurs divers",
  "467200": "Créditeurs divers",
  "486000": "Charges constatées d'avance",
  "487000": "Produits constatés d'avance",
  "491000": "Dépréciations des comptes de clients",
  "512000": "Banque",
  "601000": "Achats de matières premières",
  "603100": "Variation des stocks de matières premières",
  "603700": "Variation des stocks de marchandises",
  "606100": "Fournitures non stockables, énergie",
  "607000": "Achats de marchandises",
  "611000": "Sous-traitance générale",
  "612200": "Redevances de crédit-bail mobilier",
  "613200": "Locations immobilières",
  "613500": "Locations mobilières",
  "615000": "Entretien et réparations",
  "616000": "Primes d'assurance",
  "622600": "Honoraires",
  "623800": "Dons",
  "624000": "Transports de biens",
  "625000": "Déplacements, missions et réceptions",
  "626000": "Frais postaux et de télécommunications",
  "627000": "Services bancaires",
  "628000": "Charges externes diverses",
  "633300": "Participation des employeurs à la formation",
  "635110": "Contribution économique territoriale",
  "635140": "Taxe sur les véhicules",
  "641100": "Salaires et appointements",
  "641200": "Congés payés",
  "645100": "Cotisations aux organismes sociaux",
  "645800": "Forfait social",
  "651000": "Redevances pour concessions et licences",
  "657000": "Valeurs comptables des immobilisations cédées",
  "658100": "Pénalités et amendes",
  "661100": "Intérêts des emprunts",
  "675000": "Valeurs comptables des éléments d'actif cédés",
  "681120": "Dotations aux amortissements des immobilisations corporelles",
  "681500": "Dotations aux provisions d'exploitation",
  "681730": "Dotations aux dépréciations des stocks",
  "681740": "Dotations aux dépréciations des créances",
  "691000": "Participation des salariés aux résultats",
  "695000": "Impôts sur les bénéfices",
  "701000": "Ventes de produits finis",
  "706000": "Prestations de pose",
  "707000": "Ventes de marchandises",
  "713500": "Variation des stocks de produits",
  "740000": "Subventions d'exploitation",
  "757000": "Produits des cessions d'immobilisations",
  "758000": "Produits divers de gestion courante",
  "768000": "Autres produits financiers",
  "775000": "Produits des cessions d'éléments d'actif",
  "781500": "Reprises sur provisions d'exploitation",
  "781730": "Reprises sur dépréciations des stocks",
  "781740": "Reprises sur dépréciations des créances",
};

/** Faits voulus du dossier, portés par les pièces et repris par le plan d'anomalies. */
export const FAITS = {
  clientRedressement: "C017",
  facturesRedressement: [
    { date: "20260710", ht: 85_000 },
    { date: "20260821", ht: 70_000 },
  ],
  clientVirementNonComptabilise: "C008",
  factureVirement: { date: "20261106", ht: 45_000, piece: "FA-2026-A8" },
  virementNonComptabilise: { date: "20261230", montant: 54_000, piece: "VIR-20261230-C008" },
  clientCutOff: "C003",
  facturesCutOff: [
    { date: "20261229", ht: 250_000 },
    { date: "20261230", ht: 212_000 },
    { date: "20261230", ht: 150_000 },
  ],
  ligneDeTrempe: { date: "20260615", ht: 1_800_000, miseEnService: "20260701", dureeAnnees: 10 },
  primeAssurance: { date: "20261001", montant: 96_000 },
  tvaPoseNonEncaissee: 61_200,
} as const;

// --- Outils déterministes ---------------------------------------------------

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Répartit `total` selon `poids`, en multiples de `pas`, le reste sur le dernier terme. */
export function repartir(total: number, poids: number[], pas = 1): number[] {
  const somme = poids.reduce((s, p) => s + p, 0);
  const parts = poids.map((p) => Math.floor((total * p) / somme / pas) * pas);
  parts[parts.length - 1] += total - parts.reduce((s, p) => s + p, 0);
  return parts;
}

const JOURS_MOIS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const pad = (n: number, l = 2) => String(n).padStart(l, "0");
const dateDe = (mois: number, jour: number) => `${EXERCICE}${pad(mois)}${pad(jour)}`;
const finDeMois = (mois: number) => dateDe(mois, JOURS_MOIS[mois - 1]);

function ajouterJours(date: string, jours: number): string {
  const d = new Date(Date.UTC(+date.slice(0, 4), +date.slice(4, 6) - 1, +date.slice(6, 8)) + jours * 86_400_000);
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}`;
}

function codeLettrage(n: number): string {
  let s = "";
  let x = n;
  do {
    s = String.fromCharCode(65 + (x % 26)) + s;
    x = Math.floor(x / 26) - 1;
  } while (x >= 0);
  return s.padStart(3, "A");
}

export const CLIENTS = Array.from({ length: 40 }, (_, i) => ({
  code: `C${pad(i + 1, 3)}`,
  nom: `Client ${pad(i + 1, 3)}`,
}));
export const FOURNISSEURS = Array.from({ length: 30 }, (_, i) => ({
  code: `F${pad(i + 1, 3)}`,
  nom: `Fournisseur ${pad(i + 1, 3)}`,
}));
export const libelleTiers = (code: string) =>
  (code.startsWith("C") ? CLIENTS : FOURNISSEURS).find((t) => t.code === code)?.nom ?? code;

interface Facture {
  tiers: string;
  date: string;
  piece: string;
  ttc: number;
  /** Indice de l'écriture de facture, pour y poser le lettrage. */
  ecriture: Ecriture;
  forceeOuverte?: boolean;
}

/** Poids mensuels de janvier à novembre ; décembre est fixé à part. */
const SAISON = [7.4, 7.8, 8.8, 8.6, 8.5, 9.1, 8.3, 5.4, 9.2, 9.6, 9.3];

export interface PosteOuvert { tiers: string; piece: string; date: string; montant: number }
export interface Livres {
  ecritures: Ecriture[];
  /** Postes clients non soldés à la clôture (montants débiteurs). */
  clientsOuverts: PosteOuvert[];
  /** Postes fournisseurs d'exploitation non soldés à la clôture (montants créditeurs). */
  fournisseursOuverts: PosteOuvert[];
  tvaCollecteeParMois: number[];
  paieParMois: { brut: number; patronal: number }[];
}

export function genererLivres(modele: ModeleFilRouge = construireModele()): Livres {
  const b25 = modele["2025"].bilan;
  const pre = modele["2026_presente"];
  const rnd = mulberry32(20261231);
  const E: Ecriture[] = [];
  let lettre = 0;
  const ecr = (journal: JournalCode, date: string, piece: string, libelle: string, lignes: LigneEcriture[]) => {
    const e: Ecriture = { journal, date, piece, libelle, lignes: lignes.filter((l) => l.debit !== 0 || l.credit !== 0) };
    E.push(e);
    return e;
  };
  const D = (compte: string, montant: number, aux?: string): LigneEcriture => ({ compte, aux, debit: montant, credit: 0 });
  const C = (compte: string, montant: number, aux?: string): LigneEcriture => ({ compte, aux, debit: 0, credit: montant });

  // --- À-nouveaux : bilan au 31/12/2025 --------------------------------------
  const anClients = repartir(b25.clients_brut, CLIENTS.map(() => 0.5 + rnd()), 100);
  const anFournisseurs = repartir(7_500_000, FOURNISSEURS.map(() => 0.5 + rnd()), 100);
  const an: LigneEcriture[] = [
    D("213100", 22_000_000), D("215400", 62_650_000), D("218300", 3_500_000),
    C("281300", 11_000_000), C("281540", 36_950_000), C("281830", 2_200_000),
    D("310000", b25.stock_mp), D("355000", b25.stock_pf), D("370000", b25.stock_march),
    C("391000", 140_000), C("395500", 200_000),
    ...CLIENTS.map((c, i) => D("411000", anClients[i], c.code)),
    C("491000", b25.dep_clients),
    D("445660", 1_130_000), D("445860", 100_000), D("467000", b25.autres_creances), D("486000", b25.cca),
    D("512000", b25.cash),
    C("101300", b25.capital), C("106100", b25.reserve_legale), C("106800", b25.reserves_ran), C("120000", b25.resultat),
    C("151100", b25.provisions), C("164000", b25.emprunts), C("455000", b25.cc_associes),
    ...FOURNISSEURS.map((f, i) => C("401000", anFournisseurs[i], f.code)),
    C("408100", 600_000), C("404000", b25.frs_immos),
    C("421000", 900_000), C("428200", 720_000), C("431000", 1_500_000),
    C("428400", b25.participation_due), C("438600", b25.forfait_du),
    C("445710", b25.tva_a_payer), C("444000", b25.is_du), C("447000", b25.autres_impots),
    C("467200", b25.autres_dettes), C("487000", b25.pca),
  ];
  ecr("AN", dateDe(1, 1), "AN-2026", "Reprise des soldes au 31/12/2025", an);

  // --- Ventes -----------------------------------------------------------------
  const ventes = [
    { compte: "701000", total: 78_612_000, decembre: 9_640_000, n: 150 },
    // Facturé 4 010 000 € ; après l'extourne des produits constatés d'avance 2025
    // (EXT-PCA, + 170 000 €) et la constatation de ceux de 2026 (INV-PCA, − 180 000 €),
    // le compte 706 retombe sur les 4 000 000 € de prestations du modèle.
    { compte: "706000", total: 4_010_000, decembre: 500_000, n: 12 },
    { compte: "707000", total: 3_000_000, decembre: 360_000, n: 10 },
  ];
  const facturesClients: Facture[] = [];
  const tvaCollectee = Array<number>(12).fill(0);
  let numFa = 0;
  const factureVente = (compte: string, tiers: string, date: string, ht: number, piece?: string, forceeOuverte = false) => {
    const tva = ht / 5;
    const p = piece ?? `FA-2026-${pad(++numFa, 5)}`;
    const e = ecr("VE", date, p, `Facture ${libelleTiers(tiers)}`, [D("411000", ht + tva, tiers), C(compte, ht), C("445710", tva)]);
    tvaCollectee[+date.slice(4, 6) - 1] += tva;
    facturesClients.push({ tiers, date, piece: p, ttc: ht + tva, ecriture: e, forceeOuverte });
  };
  const speciales701 = Array<number>(12).fill(0);
  for (const f of FAITS.facturesRedressement) {
    factureVente("701000", FAITS.clientRedressement, f.date, f.ht, undefined, true);
    speciales701[+f.date.slice(4, 6) - 1] += f.ht;
  }
  factureVente("701000", FAITS.clientVirementNonComptabilise, FAITS.factureVirement.date, FAITS.factureVirement.ht, FAITS.factureVirement.piece, true);
  speciales701[10] += FAITS.factureVirement.ht;
  for (const f of FAITS.facturesCutOff) {
    factureVente("701000", FAITS.clientCutOff, f.date, f.ht);
    speciales701[11] += f.ht;
  }
  const clientsCourants = CLIENTS.filter((c) => c.code !== FAITS.clientRedressement);
  for (const v of ventes) {
    const mensuel = [...repartir(v.total - v.decembre, SAISON, 100), v.decembre];
    for (let m = 1; m <= 12; m++) {
      const aFacturer = mensuel[m - 1] - (v.compte === "701000" ? speciales701[m - 1] : 0);
      const parts = repartir(aFacturer, Array.from({ length: v.n }, () => 0.4 + 1.2 * rnd()), 100);
      for (const ht of parts) {
        const jour = 1 + Math.floor(rnd() * 28);
        const tiers = clientsCourants[Math.floor(rnd() * clientsCourants.length)].code;
        factureVente(v.compte, tiers, dateDe(m, jour), ht);
      }
    }
  }

  // --- Achats d'exploitation (401, TVA à 20 %) ---------------------------------
  const achats = [
    { compte: "601000", total: 29_770_000, n: 40 },
    { compte: "607000", total: 2_200_000, n: 6 },
    { compte: "606100", total: 3_880_000, n: 6 },
    { compte: "611000", total: 3_200_000, n: 8 },
    { compte: "613500", total: 610_000, n: 3 },
    { compte: "615000", total: 1_700_000, n: 8 },
    { compte: "622600", total: 700_000, n: 4 },
    { compte: "624000", total: 2_400_000, n: 10 },
    { compte: "625000", total: 500_000, n: 6 },
    { compte: "626000", total: 262_000, n: 2 },
    { compte: "628000", total: 500_000, n: 4 },
  ];
  const CREDIT_BAIL_MENSUEL = 35_000;
  const DECEMBRE_ACHATS = 5_430_000 - CREDIT_BAIL_MENSUEL;
  const totalAchats = achats.reduce((s, a) => s + a.total, 0);
  const decAchats = repartir(DECEMBRE_ACHATS, achats.map((a) => a.total / totalAchats), 100);
  const facturesFournisseurs: Facture[] = [];
  const tvaDeductible = Array<number>(12).fill(0);
  let numFf = 0;
  const factureAchat = (compte: string, tiers: string, date: string, ht: number) => {
    const tva = ht / 5;
    const p = `FF-2026-${pad(++numFf, 5)}`;
    const e = ecr("AC", date, p, `Facture ${libelleTiers(tiers)}`, [D(compte, ht), D("445660", tva), C("401000", ht + tva, tiers)]);
    tvaDeductible[+date.slice(4, 6) - 1] += tva;
    facturesFournisseurs.push({ tiers, date, piece: p, ttc: ht + tva, ecriture: e });
  };
  achats.forEach((a, i) => {
    const mensuel = [...repartir(a.total - decAchats[i], SAISON, 100), decAchats[i]];
    for (let m = 1; m <= 12; m++) {
      const parts = repartir(mensuel[m - 1], Array.from({ length: a.n }, () => 0.4 + 1.2 * rnd()), 100);
      for (const ht of parts) {
        const jour = 1 + Math.floor(rnd() * 28);
        const tiers = FOURNISSEURS[1 + Math.floor(rnd() * (FOURNISSEURS.length - 1))].code;
        factureAchat(a.compte, tiers, dateDe(m, jour), ht);
      }
    }
  });
  for (let m = 1; m <= 12; m++) factureAchat("612200", "F001", dateDe(m, 5), CREDIT_BAIL_MENSUEL);

  // --- Règlements clients et fournisseurs --------------------------------------
  const regler = (
    factures: Facture[], cibleOuverte: number, compte: "411000" | "401000", sens: "client" | "fournisseur",
    anParTiers: { code: string; montant: number }[],
  ): PosteOuvert[] => {
    const prefixe = sens === "client" ? "ENC" : "PAI";
    let numReg = 0;
    const paiement = (f: { tiers: string; piece: string }, date: string, montant: number): Ecriture => {
      const p = `${prefixe}-2026-${pad(++numReg, 5)}`;
      const tiersLigne = sens === "client" ? C(compte, montant, f.tiers) : D(compte, montant, f.tiers);
      const banque = sens === "client" ? D("512000", montant) : C("512000", montant);
      return ecr("BQ", date, p, `${sens === "client" ? "Encaissement" : "Paiement"} ${f.piece}`, [banque, tiersLigne]);
    };
    // Soldes repris : réglés en janvier et février.
    for (const t of anParTiers) {
      paiement({ tiers: t.code, piece: `solde 2025 ${t.code}` }, dateDe(rnd() < 0.6 ? 1 : 2, 3 + Math.floor(rnd() * 24)), t.montant);
    }
    const tri = [...factures].sort((x, y) => (x.date < y.date ? -1 : x.date > y.date ? 1 : x.piece < y.piece ? -1 : 1));
    const ouverts: PosteOuvert[] = [];
    let reste = cibleOuverte;
    for (const f of tri) if (f.forceeOuverte) reste -= f.ttc;
    // On remonte le temps : tout ce qui est récent reste ouvert, jusqu'à atteindre la cible.
    const ouverte = new Map<Facture, number>();
    for (let i = tri.length - 1; i >= 0 && reste > 0; i--) {
      const f = tri[i];
      if (f.forceeOuverte) continue;
      const part = Math.min(f.ttc, reste);
      ouverte.set(f, part);
      reste -= part;
    }
    if (reste !== 0) throw new Error(`Cible de postes ouverts inatteignable (${sens})`);
    for (const f of tri) {
      const resteDu = f.forceeOuverte ? f.ttc : ouverte.get(f) ?? 0;
      if (resteDu > 0) ouverts.push({ tiers: f.tiers, piece: f.piece, date: f.date, montant: resteDu });
      const paye = f.ttc - resteDu;
      if (paye === 0) continue;
      let date = ajouterJours(f.date, (sens === "client" ? 34 : 42) + Math.floor(rnd() * 19));
      if (date > dateDe(12, 30)) date = dateDe(12, 30);
      const reg = paiement(f, date, paye);
      if (resteDu === 0) {
        const code = codeLettrage(lettre++);
        for (const l of [...f.ecriture.lignes, ...reg.lignes]) {
          if (l.compte === compte) { l.lettre = code; l.dateLettrage = date; }
        }
      }
    }
    return ouverts;
  };
  const clientsOuverts = regler(facturesClients, pre.bilan.clients_brut, "411000", "client",
    CLIENTS.map((c, i) => ({ code: c.code, montant: anClients[i] })));
  const fournisseursOuverts = regler(facturesFournisseurs, 7_776_000, "401000", "fournisseur",
    FOURNISSEURS.map((f, i) => ({ code: f.code, montant: anFournisseurs[i] })));

  // --- Immobilisations ----------------------------------------------------------
  const capex: { m: number; j: number; compte: string; ht: number; lib: string }[] = [
    { m: 1, j: 20, compte: "215400", ht: 300_000, lib: "Table de découpe" },
    { m: 2, j: 12, compte: "218300", ht: 250_000, lib: "Serveurs et postes" },
    { m: 3, j: 18, compte: "215400", ht: 400_000, lib: "Pont roulant" },
    { m: 4, j: 22, compte: "215400", ht: 350_000, lib: "Ligne de lavage" },
    { m: 5, j: 14, compte: "215400", ht: 300_000, lib: "Chariots et manutention" },
    { m: 6, j: 15, compte: "215400", ht: FAITS.ligneDeTrempe.ht, lib: "Ligne de trempe" },
    { m: 7, j: 9, compte: "218300", ht: 250_000, lib: "Logiciel de production" },
    { m: 9, j: 17, compte: "215400", ht: 350_000, lib: "Assembleuse de vitrages" },
    { m: 10, j: 13, compte: "215400", ht: 300_000, lib: "Compresseurs" },
    { m: 11, j: 20, compte: "215400", ht: 400_000, lib: "Robot de palettisation" },
    { m: 12, j: 10, compte: "215400", ht: 400_000, lib: "Four de bombage" },
  ];
  const tvaImmo = Array<number>(12).fill(0);
  ecr("BQ", dateDe(1, 31), "PAI-IMMO-2025", "Paiement fournisseurs d'immobilisations 2025", [D("404000", b25.frs_immos, "F002"), C("512000", b25.frs_immos)]);
  capex.forEach((c, i) => {
    const tva = c.ht / 5;
    const piece = `FI-2026-${pad(i + 1, 3)}`;
    ecr("AC", dateDe(c.m, c.j), piece, c.lib, [D(c.compte, c.ht), D("445620", tva), C("404000", c.ht + tva, "F002")]);
    tvaImmo[c.m - 1] += tva;
    if (c.m <= 10) ecr("BQ", ajouterJours(dateDe(c.m, c.j), 45), `PAI-${piece}`, `Paiement ${piece}`, [D("404000", c.ht + tva, "F002"), C("512000", c.ht + tva)]);
    if (c.m === 11) ecr("BQ", dateDe(12, 20), `PAI-${piece}`, `Acompte ${piece}`, [D("404000", (c.ht + tva) / 2, "F002"), C("512000", (c.ht + tva) / 2)]);
  });
  const dotations = { "281300": repartir(700_000, Array(12).fill(1)), "281540": repartir(3_340_000, Array(12).fill(1)), "281830": repartir(350_000, Array(12).fill(1)) };
  for (let m = 1; m <= 12; m++) {
    const lignes = Object.entries(dotations).map(([compte, parts]) => C(compte, parts[m - 1]));
    ecr("OD", finDeMois(m), `DOT-${pad(m)}`, "Dotation mensuelle aux amortissements", [D("681120", lignes.reduce((s, l) => s + l.credit, 0)), ...lignes]);
  }
  ecr("OD", dateDe(6, 30), "REBUT-2026", "Mise au rebut de matériels amortis", [D("281540", 600_000), C("215400", 600_000)]);
  ecr("OD", dateDe(9, 30), "CESSION-PLATEFORME", "Cession de la plateforme logistique", [
    D("281300", 1_080_000), D("675000", 320_000), C("213100", 1_400_000), D("462000", 520_000), C("775000", 520_000),
  ]);
  ecr("BQ", dateDe(9, 30), "ENC-CESSION", "Encaissement du prix de cession", [D("512000", 520_000), C("462000", 520_000)]);

  // --- TVA : liquidation du mois précédent le 20 de chaque mois -------------------
  for (let m = 1; m <= 12; m++) {
    const coll = m === 1 ? b25.tva_a_payer : tvaCollectee[m - 2];
    const ded = m === 1 ? 1_130_000 : tvaDeductible[m - 2];
    const immo = m === 1 ? 0 : tvaImmo[m - 2];
    const net = coll - ded - immo;
    if (net <= 0) throw new Error("Crédit de TVA non prévu par le dossier");
    ecr("OD", dateDe(m, 20), `CA3-${pad(m)}`, "Liquidation de la TVA du mois précédent", [D("445710", coll), C("445660", ded), C("445620", immo), C("445510", net)]);
    ecr("BQ", dateDe(m, 21), `TVA-${pad(m)}`, "Paiement de la TVA", [D("445510", net), C("512000", net)]);
  }

  // --- Paie -------------------------------------------------------------------------
  const BRUT = 13_970_000, PATRONAL = 5_760_000;
  const bruts = [...repartir(BRUT - 1_200_000, Array(11).fill(1), 100), 1_200_000];
  const nets = [...repartir(Math.round(BRUT * 0.78) - 930_000, Array(11).fill(1), 100), 930_000];
  const patronaux = repartir(PATRONAL, Array(12).fill(1), 100);
  const paieParMois: Livres["paieParMois"] = [];
  ecr("BQ", dateDe(1, 5), "SAL-12-2025", "Paiement des salaires de décembre 2025", [D("421000", 900_000), C("512000", 900_000)]);
  ecr("BQ", dateDe(1, 15), "URSSAF-12-2025", "Paiement des cotisations de décembre 2025", [D("431000", 1_500_000), C("512000", 1_500_000)]);
  for (let m = 1; m <= 12; m++) {
    const salarial = bruts[m - 1] - nets[m - 1];
    ecr("PA", finDeMois(m), `PAIE-${pad(m)}`, "Journal de paie du mois", [
      D("641100", bruts[m - 1]), C("421000", nets[m - 1]), C("431000", salarial),
      D("645100", patronaux[m - 1]), C("431000", patronaux[m - 1]),
    ]);
    paieParMois.push({ brut: bruts[m - 1], patronal: patronaux[m - 1] });
    const cotisations = salarial + patronaux[m - 1];
    if (m <= 11) {
      ecr("BQ", dateDe(m + 1, 5), `SAL-${pad(m)}`, "Paiement des salaires", [D("421000", nets[m - 1]), C("512000", nets[m - 1])]);
      // Cotisations payées le 15 du mois suivant. Une part d'octobre et les mois de novembre et
      // décembre restent dus à la clôture (caisses à échéance trimestrielle).
      const aVenir = (bruts[10] - nets[10]) + patronaux[10] + (bruts[11] - nets[11]) + patronaux[11];
      const paye = m <= 9 ? cotisations : m === 10 ? cotisations - (1_550_000 - aVenir) : 0;
      if (paye < 0) throw new Error("Dette sociale de clôture inatteignable");
      if (paye > 0) ecr("BQ", dateDe(m + 1, 15), `URSSAF-${pad(m)}`, "Paiement des cotisations sociales", [D("431000", paye), C("512000", paye)]);
    }
  }
  ecr("OD", dateDe(12, 31), "CP-2026", "Variation de la provision pour congés payés", [D("641200", 30_000), C("428200", 30_000)]);

  // --- Impôts, taxes, participation ----------------------------------------------------
  ecr("OD", dateDe(1, 15), "TVS-2026", "Taxe sur les véhicules", [D("635140", 18_000), C("447000", 18_000)]);
  ecr("BQ", dateDe(1, 25), "IMP-2025", "Paiement des taxes dues au 31/12/2025", [D("447000", b25.autres_impots), C("512000", b25.autres_impots)]);
  ecr("BQ", dateDe(2, 15), "IMP-TVS", "Paiement de la taxe sur les véhicules", [D("447000", 18_000), C("512000", 18_000)]);
  for (const m of [3, 6, 9, 12]) {
    const cet = m === 6 || m === 12 ? 541_000 : 0;
    ecr("OD", finDeMois(m), `TAXES-${pad(m)}`, "Taxes assises sur les salaires et contribution territoriale", [D("633300", 75_000), D("635110", cet), C("447000", 75_000 + cet)]);
    if (m < 12) ecr("BQ", dateDe(m + 1, 15), `IMP-${pad(m)}`, "Paiement des taxes", [D("447000", 75_000 + cet), C("512000", 75_000 + cet)]);
  }
  ecr("BQ", dateDe(12, 15), "IMP-CET-ACOMPTE", "Acompte de contribution territoriale", [D("447000", 616_000 - pre.bilan.autres_impots), C("512000", 616_000 - pre.bilan.autres_impots)]);
  const acompte = pre.fiscal.acomptes / 4;
  if (!Number.isInteger(acompte)) throw new Error("Acomptes d'impôt non divisibles par quatre");
  for (const m of [3, 6, 9, 12]) ecr("BQ", dateDe(m, 15), `IS-ACOMPTE-${pad(m)}`, "Acompte d'impôt sur les sociétés", [D("444000", acompte), C("512000", acompte)]);
  ecr("BQ", dateDe(5, 15), "IS-SOLDE-2025", "Solde de l'impôt 2025", [D("444000", b25.is_du), C("512000", b25.is_du)]);
  ecr("BQ", dateDe(5, 31), "PARTICIPATION-2025", "Versement de la participation 2025 et du forfait social", [
    D("428400", b25.participation_due), D("438600", b25.forfait_du), C("512000", b25.participation_due + b25.forfait_du),
  ]);

  // --- Financement, capitaux propres ------------------------------------------------------
  ecr("OD", dateDe(6, 20), "AFFECTATION-2025", "Affectation du résultat 2025, décision de l'associé unique", [
    D("120000", b25.resultat), C("457000", 5_200_000), C("106800", b25.resultat - 5_200_000),
  ]);
  ecr("BQ", dateDe(9, 30), "DIVIDENDE-2025", "Paiement du dividende", [D("457000", 5_200_000), C("512000", 5_200_000)]);
  ecr("BQ", dateDe(3, 1), "EMPRUNT-2026", "Déblocage de l'emprunt d'équipement", [D("512000", 3_400_000), C("164000", 3_400_000)]);
  for (const m of [3, 6, 9, 12]) {
    ecr("BQ", finDeMois(m), `ECHEANCE-${pad(m)}`, "Échéance trimestrielle des emprunts", [D("164000", 1_350_000), D("661100", 322_500), C("512000", 1_672_500)]);
  }

  // --- Autres opérations de banque ----------------------------------------------------------
  for (const m of [1, 4, 7, 10]) {
    ecr("BQ", dateDe(m, 2), `LOYER-SCI-${pad(m)}`, "Loyer trimestriel du site principal, SCI familiale", [D("613200", 82_500), C("512000", 82_500)]);
    ecr("BQ", dateDe(m, 28), `REDEV-${pad(m)}`, "Redevances de licences", [D("651000", 50_000), C("512000", 50_000)]);
    ecr("BQ", dateDe(m + 1, 10), `PROD-DIV-${pad(m)}`, "Produits divers de gestion", [D("512000", 25_000), C("758000", 25_000)]);
  }
  ecr("BQ", dateDe(1, 8), "ASSUR-2026", "Primes d'assurance annuelles", [D("616000", 284_000), C("512000", 284_000)]);
  ecr("BQ", FAITS.primeAssurance.date, "ASSUR-RC-2026", "Prime responsabilité civile, douze mois à compter du 1er octobre", [D("616000", FAITS.primeAssurance.montant), C("512000", FAITS.primeAssurance.montant)]);
  const fraisBancaires = repartir(100_000, Array(12).fill(1));
  for (let m = 1; m <= 12; m++) ecr("BQ", finDeMois(m), `FRAIS-BQ-${pad(m)}`, "Frais et commissions bancaires", [D("627000", fraisBancaires[m - 1]), C("512000", fraisBancaires[m - 1])]);
  ecr("BQ", dateDe(6, 12), "DON-2026", "Don à une fondation reconnue d'utilité publique", [D("623800", 40_000), C("512000", 40_000)]);
  ecr("BQ", dateDe(4, 16), "AMENDE-2026", "Amende", [D("658100", 12_000), C("512000", 12_000)]);
  ecr("BQ", dateDe(9, 18), "SUBVENTION-2026", "Subvention d'exploitation", [D("512000", 200_000), C("740000", 200_000)]);
  ecr("BQ", dateDe(12, 31), "INTERETS-CREDITEURS", "Produits de placement", [D("512000", 50_000), C("768000", 50_000)]);
  ecr("BQ", dateDe(7, 7), "DEPOT-GARANTIE", "Dépôt versé", [D("467000", pre.bilan.autres_creances - b25.autres_creances), C("512000", pre.bilan.autres_creances - b25.autres_creances)]);
  ecr("BQ", dateDe(8, 25), "AVANCE-RECUE", "Avance reçue", [D("512000", pre.bilan.autres_dettes - b25.autres_dettes), C("467200", pre.bilan.autres_dettes - b25.autres_dettes)]);

  // --- Régularisations d'ouverture et inventaire --------------------------------------------
  ecr("OD", dateDe(1, 1), "EXT-CCA", "Extourne des charges constatées d'avance", [D("613500", b25.cca), C("486000", b25.cca)]);
  ecr("OD", dateDe(1, 1), "EXT-PCA", "Extourne des produits constatés d'avance", [D("487000", b25.pca), C("706000", b25.pca)]);
  ecr("OD", dateDe(1, 1), "EXT-FNP", "Extourne des factures non parvenues", [D("408100", 600_000), C("606100", 500_000), C("445860", 100_000)]);
  const fin = dateDe(12, 31);
  ecr("OD", fin, "INV-CCA", "Charges constatées d'avance", [D("486000", pre.bilan.cca), C("613500", pre.bilan.cca)]);
  ecr("OD", fin, "INV-PCA", "Produits constatés d'avance", [D("706000", pre.bilan.pca), C("487000", pre.bilan.pca)]);
  ecr("OD", fin, "INV-FNP", "Factures non parvenues", [D("606100", 520_000), D("445860", 104_000), C("408100", 624_000)]);
  ecr("OD", fin, "INV-STOCK-MP", "Stocks de matières premières", [D("603100", b25.stock_mp), C("310000", b25.stock_mp), D("310000", pre.bilan.stock_mp), C("603100", pre.bilan.stock_mp)]);
  ecr("OD", fin, "INV-STOCK-MARCH", "Stocks de marchandises", [D("603700", b25.stock_march), C("370000", b25.stock_march), D("370000", pre.bilan.stock_march), C("603700", pre.bilan.stock_march)]);
  ecr("OD", fin, "INV-STOCK-PF", "Stocks de produits finis", [D("713500", b25.stock_pf), C("355000", b25.stock_pf), D("355000", pre.bilan.stock_pf), C("713500", pre.bilan.stock_pf)]);
  ecr("OD", fin, "INV-PROV", "Provisions pour risques", [D("681500", 170_000), C("151100", 170_000), D("151100", 100_000), C("781500", 100_000)]);
  ecr("OD", fin, "INV-DEP-STOCKS", "Dépréciations des stocks", [
    D("681730", 135_000), C("391000", 55_000), C("395500", 80_000), D("391000", 45_000), D("395500", 70_000), C("781730", 115_000),
  ]);
  ecr("OD", fin, "INV-DEP-CLIENTS", "Dépréciations des créances", [D("681740", 105_000), C("491000", 105_000), D("491000", 85_000), C("781740", 85_000)]);
  ecr("OD", fin, "INV-PARTICIPATION", "Participation des salariés et forfait social", [
    D("691000", pre.cr.participation), C("428400", pre.cr.participation), D("645800", pre.cr.forfait), C("438600", pre.cr.forfait),
  ]);
  ecr("OD", fin, "INV-IS", "Impôt sur les sociétés de l'exercice", [D("695000", pre.cr.is_charge), C("444000", pre.cr.is_charge)]);

  // Tri chronologique stable, à-nouveaux en tête.
  const ordre = new Map(E.map((e, i) => [e, i]));
  E.sort((x, y) => (x.journal === "AN" ? -1 : y.journal === "AN" ? 1 : x.date < y.date ? -1 : x.date > y.date ? 1 : ordre.get(x)! - ordre.get(y)!));
  return { ecritures: E, clientsOuverts, fournisseursOuverts, tvaCollecteeParMois: tvaCollectee, paieParMois };
}

/** Soldes par compte général (débit − crédit), en euros. */
export function balance(ecritures: Ecriture[]): Map<string, number> {
  const soldes = new Map<string, number>();
  for (const e of ecritures) for (const l of e.lignes) soldes.set(l.compte, (soldes.get(l.compte) ?? 0) + l.debit - l.credit);
  return soldes;
}

/** Lecture des comptes d'un jeu de soldes dans les postes du modèle. */
export function lireComptes(soldes: Map<string, number>) {
  const s = (prefixe: string) => [...soldes].filter(([c]) => c.startsWith(prefixe)).reduce((t, [, v]) => t + v, 0);
  return {
    bilan: {
      immo_brut: s("21"), immo_amort: -s("28"),
      stock_mp: s("31"), stock_pf: s("355"), stock_march: s("37"), dep_stocks: -s("39"),
      clients_brut: s("411") + s("416"), dep_clients: -s("491"),
      tva_deductible: s("4456") + s("44586"), autres_creances: s("467000") + s("462"), cca: s("486"),
      cash: s("512"),
      provisions: -s("15"), emprunts: -s("164"), cc_associes: -s("455"),
      fournisseurs: -s("401") - s("408"), frs_immos: -s("404"),
      dettes_sociales: -s("421") - s("4282") - s("431"), participation_due: -s("4284"), forfait_du: -s("4386"),
      tva_a_payer: -s("44571") - s("44551"), is_du: -s("444"), autres_impots: -s("447"),
      autres_dettes: -s("467200") - s("457"), pca: -s("487"),
      capital: -s("101"), reserve_legale: -s("1061"), reserves_ran: -s("1068") - s("12"),
    },
    cr: {
      ventes_march: -s("707"), prod_vendue: -s("701") - s("706"), prod_stockee: -s("7135"),
      achats_march: s("607"), var_march: s("6037"), achats_mp: s("601"), var_mp: s("6031"),
      externes: s("606") + s("61") + s("62"),
      subventions: -s("74"), impots_taxes: s("63"), salaires: s("641"), charges_sociales: s("645"),
      reprises: -s("781"), autres_produits: -s("758"), dap_amort: s("6811"),
      dot_prov: s("6815") + s("6817"), autres_charges: s("651"),
      prix_expl: -s("757"), vnc_expl: s("657"), amendes_expl: s("6581"),
      produits_fin: -s("76"), interets: s("66"),
      prix_exc: -s("775"), vnc_exc: s("675"),
      participation: s("691"), is_charge: s("695"),
      rn: -[...soldes].filter(([c]) => /^[67]/u.test(c)).reduce((t, [, v]) => t + v, 0),
    },
  };
}
